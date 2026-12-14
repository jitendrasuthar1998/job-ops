import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ensureSchema, pool, query } from "@/lib/db";
import { Contact } from "@/types/job-os";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = (await req.json()) as Partial<Contact>;

    await ensureSchema();
    const existing = await query<{ id: string }>(
      "SELECT id FROM contacts WHERE id = $1 AND user_id = $2 LIMIT 1",
      [id, user.id]
    );
    if (existing.rows.length === 0) {
      return NextResponse.json({ error: "Contact not found." }, { status: 404 });
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const fields: string[] = [];
      const values: unknown[] = [];
      let idx = 1;
      const pushField = (column: string, value: unknown) => {
        fields.push(`${column} = $${idx++}`);
        values.push(value);
      };

      if (typeof body.name === "string") pushField("name", body.name.trim());
      if (typeof body.role === "string") pushField("role", body.role);
      if (typeof body.company === "string") pushField("company", body.company);
      if (typeof body.email === "string") pushField("email", body.email);
      if (typeof body.linkedinUrl === "string")
        pushField("linkedin_url", body.linkedinUrl);
      if (typeof body.relationship === "string")
        pushField("relationship", body.relationship);
      if (typeof body.outreachStatus === "string")
        pushField("outreach_status", body.outreachStatus);
      if (body.followUpDate !== undefined) {
        pushField(
          "follow_up_date",
          body.followUpDate ? new Date(body.followUpDate) : null
        );
      }
      if (typeof body.notes === "string") pushField("notes", body.notes);

      if (fields.length > 0) {
        fields.push("updated_at = NOW()");
        values.push(id, user.id);
        await client.query(
          `UPDATE contacts SET ${fields.join(", ")} WHERE id = $${idx++} AND user_id = $${idx}`,
          values
        );
      }

      if (Array.isArray(body.jobIds)) {
        await client.query("DELETE FROM contact_jobs WHERE contact_id = $1", [
          id,
        ]);
        for (const jobId of body.jobIds) {
          await client.query(
            `INSERT INTO contact_jobs (contact_id, job_id)
             SELECT $1, id FROM job_applications WHERE id = $2 AND user_id = $3
             ON CONFLICT DO NOTHING`,
            [id, jobId, user.id]
          );
        }
      }

      await client.query("COMMIT");
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/contacts/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update contact." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const res = await query(
      "DELETE FROM contacts WHERE id = $1 AND user_id = $2",
      [id, user.id]
    );

    if ((res.rowCount ?? 0) === 0) {
      return NextResponse.json({ error: "Contact not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/contacts/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete contact." },
      { status: 500 }
    );
  }
}

