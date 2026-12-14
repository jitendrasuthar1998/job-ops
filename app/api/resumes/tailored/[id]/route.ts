import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { pool, query } from "@/lib/db";
import { ResumeContent } from "@/types/job-os";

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
    const body = (await req.json()) as {
      title?: string;
      content?: ResumeContent;
      atsScore?: number;
    };

    const existing = await query<{ id: string; job_id: string }>(
      "SELECT id, job_id FROM tailored_resumes WHERE id = $1 AND user_id = $2 LIMIT 1",
      [id, user.id]
    );
    const row = existing.rows[0];
    if (!row) {
      return NextResponse.json(
        { error: "Tailored resume not found." },
        { status: 404 }
      );
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const fields: string[] = [];
      const values: unknown[] = [];
      let idx = 1;

      if (typeof body.title === "string") {
        fields.push(`title = $${idx++}`);
        values.push(body.title.trim());
      }
      if (body.content) {
        fields.push(`content = $${idx++}::jsonb`);
        values.push(JSON.stringify(body.content));
      }
      if (typeof body.atsScore === "number") {
        fields.push(`ats_score = $${idx++}`);
        values.push(Math.max(0, Math.min(100, Math.round(body.atsScore))));
      }

      if (fields.length > 0) {
        fields.push("updated_at = NOW()");
        values.push(id, user.id);
        await client.query(
          `UPDATE tailored_resumes SET ${fields.join(", ")} WHERE id = $${idx++} AND user_id = $${idx}`,
          values
        );
      }

      if (typeof body.atsScore === "number") {
        await client.query(
          "UPDATE job_applications SET ats_score = $1, updated_at = NOW() WHERE id = $2 AND user_id = $3",
          [Math.max(0, Math.min(100, Math.round(body.atsScore))), row.job_id, user.id]
        );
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
    console.error("PATCH /api/resumes/tailored/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update tailored resume." },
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
      "DELETE FROM tailored_resumes WHERE id = $1 AND user_id = $2",
      [id, user.id]
    );

    if ((res.rowCount ?? 0) === 0) {
      return NextResponse.json(
        { error: "Tailored resume not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/resumes/tailored/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete tailored resume." },
      { status: 500 }
    );
  }
}

