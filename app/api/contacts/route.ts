import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ensureSchema, pool, query } from "@/lib/db";
import { generateId } from "@/lib/utils";
import {
  Contact,
  ContactRelationship,
  OutreachStatus,
} from "@/types/job-os";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [contactsRes, linksRes] = await Promise.all([
      query<{
        id: string;
        name: string;
        role: string;
        company: string;
        email: string;
        linkedin_url: string;
        relationship: string;
        outreach_status: string;
        follow_up_date: Date | null;
        notes: string;
        updated_at: Date;
      }>(
        `SELECT id, name, role, company, email, linkedin_url, relationship, outreach_status, follow_up_date, notes, updated_at
         FROM contacts WHERE user_id = $1 ORDER BY updated_at DESC`,
        [user.id]
      ),
      query<{ contact_id: string; job_id: string }>(
        `SELECT cj.contact_id, cj.job_id
         FROM contact_jobs cj
         JOIN contacts c ON c.id = cj.contact_id
         WHERE c.user_id = $1`,
        [user.id]
      ),
    ]);

    const jobIdsMap: Record<string, string[]> = {};
    for (const link of linksRes.rows) {
      if (!jobIdsMap[link.contact_id]) jobIdsMap[link.contact_id] = [];
      jobIdsMap[link.contact_id].push(link.job_id);
    }

    const contacts: Contact[] = contactsRes.rows.map((row) => ({
      id: row.id,
      name: row.name,
      role: row.role,
      company: row.company,
      email: row.email,
      linkedinUrl: row.linkedin_url,
      relationship: row.relationship as ContactRelationship,
      outreachStatus: row.outreach_status as OutreachStatus,
      followUpDate: row.follow_up_date
        ? new Date(row.follow_up_date).toISOString().slice(0, 10)
        : null,
      jobIds: jobIdsMap[row.id] ?? [],
      notes: row.notes,
      updatedAt: new Date(row.updated_at).toISOString(),
    }));

    return NextResponse.json({ contacts });
  } catch (err) {
    console.error("GET /api/contacts error:", err);
    return NextResponse.json(
      { error: "Failed to load contacts." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as Partial<Contact>;
    const name = body.name?.trim() ?? "";
    if (!name) {
      return NextResponse.json(
        { error: "Contact name is required." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const id = generateId("cnt");
    const relationship: ContactRelationship = body.relationship ?? "recruiter";
    const outreachStatus: OutreachStatus = body.outreachStatus ?? "to_reach";
    const jobIds = Array.isArray(body.jobIds) ? body.jobIds : [];

    const client = await pool.connect();
    let updatedAt = new Date().toISOString();

    try {
      await client.query("BEGIN");
      const res = await client.query<{ updated_at: Date }>(
        `INSERT INTO contacts
         (id, user_id, name, role, company, email, linkedin_url, relationship, outreach_status, follow_up_date, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING updated_at`,
        [
          id,
          user.id,
          name,
          body.role ?? "",
          body.company ?? "",
          body.email ?? "",
          body.linkedinUrl ?? "",
          relationship,
          outreachStatus,
          body.followUpDate ? new Date(body.followUpDate) : null,
          body.notes ?? "",
        ]
      );
      updatedAt = new Date(res.rows[0].updated_at).toISOString();

      for (const jobId of jobIds) {
        await client.query(
          `INSERT INTO contact_jobs (contact_id, job_id)
           SELECT $1, id FROM job_applications WHERE id = $2 AND user_id = $3
           ON CONFLICT DO NOTHING`,
          [id, jobId, user.id]
        );
      }

      await client.query("COMMIT");
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }

    const contact: Contact = {
      id,
      name,
      role: body.role ?? "",
      company: body.company ?? "",
      email: body.email ?? "",
      linkedinUrl: body.linkedinUrl ?? "",
      relationship,
      outreachStatus,
      followUpDate: body.followUpDate ?? null,
      jobIds,
      notes: body.notes ?? "",
      updatedAt,
    };

    return NextResponse.json({ contact }, { status: 201 });
  } catch (err) {
    console.error("POST /api/contacts error:", err);
    return NextResponse.json(
      { error: "Failed to create contact." },
      { status: 500 }
    );
  }
}

