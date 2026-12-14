import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ensureSchema, pool, query } from "@/lib/db";
import { createSeedData } from "@/lib/seedData";
import { generateId } from "@/lib/utils";

export async function POST() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureSchema();

    const existingJobs = await query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM job_applications WHERE user_id = $1",
      [user.id]
    );
    if (Number(existingJobs.rows[0]?.count ?? 0) > 0) {
      return NextResponse.json(
        { message: "Workspace already has jobs." },
        { status: 200 }
      );
    }

    const seed = createSeedData();
    const jobIdMap: Record<string, string> = {};
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      for (const oldJobId of seed.jobOrder) {
        const j = seed.jobs[oldJobId];
        const newJobId = generateId("job");
        await client.query(
          `INSERT INTO job_applications
           (id, user_id, company, role, status, jd_text, url, salary_range, location, ats_score, applied_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            newJobId,
            user.id,
            j.company,
            j.role,
            j.status,
            j.jdText,
            j.url,
            j.salaryRange,
            j.location,
            j.atsScore,
            j.appliedAt ? new Date(j.appliedAt) : null,
          ]
        );
        jobIdMap[oldJobId] = newJobId;
      }

      const baseRes = await client.query<{ id: string }>(
        "SELECT id FROM base_resumes WHERE user_id = $1 LIMIT 1",
        [user.id]
      );
      let baseResumeId = baseRes.rows[0]?.id;
      if (!baseResumeId) {
        const seedBase = seed.baseResumes[seed.baseResumeOrder[0]];
        baseResumeId = generateId("base");
        await client.query(
          `INSERT INTO base_resumes (id, user_id, title, content)
           VALUES ($1, $2, $3, $4::jsonb)`,
          [baseResumeId, user.id, seedBase.title, JSON.stringify(seedBase.content)]
        );
      }

      for (const oldTailoredId of seed.tailoredResumeOrder) {
        const t = seed.tailoredResumes[oldTailoredId];
        const mappedJobId = jobIdMap[t.jobId];
        if (!mappedJobId) continue;
        await client.query(
          `INSERT INTO tailored_resumes (id, user_id, base_resume_id, job_id, title, ats_score, content)
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
          [
            generateId("tailored"),
            user.id,
            baseResumeId,
            mappedJobId,
            t.title,
            t.atsScore,
            JSON.stringify(t.content),
          ]
        );
      }

      for (const oldContactId of seed.contactOrder) {
        const c = seed.contacts[oldContactId];
        const newContactId = generateId("cnt");
        await client.query(
          `INSERT INTO contacts
           (id, user_id, name, role, company, email, linkedin_url, relationship, outreach_status, follow_up_date, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            newContactId,
            user.id,
            c.name,
            c.role,
            c.company,
            c.email,
            c.linkedinUrl,
            c.relationship,
            c.outreachStatus,
            c.followUpDate ? new Date(c.followUpDate) : null,
            c.notes,
          ]
        );

        for (const oldJobId of c.jobIds) {
          const mappedJobId = jobIdMap[oldJobId];
          if (mappedJobId) {
            await client.query(
              `INSERT INTO contact_jobs (contact_id, job_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
              [newContactId, mappedJobId]
            );
          }
        }
      }

      await client.query("COMMIT");
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("Demo seed error:", err);
    return NextResponse.json(
      { error: "Failed to seed sample workspace." },
      { status: 500 }
    );
  }
}
