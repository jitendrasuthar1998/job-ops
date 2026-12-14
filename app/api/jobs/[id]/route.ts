import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { JobApplication } from "@/types/job-os";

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
    const body = (await req.json()) as Partial<JobApplication>;

    const existing = await query<{ id: string }>(
      "SELECT id FROM job_applications WHERE id = $1 AND user_id = $2 LIMIT 1",
      [id, user.id]
    );
    if (existing.rows.length === 0) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }

    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    const pushField = (column: string, value: unknown) => {
      fields.push(`${column} = $${idx++}`);
      values.push(value);
    };

    if (typeof body.company === "string") pushField("company", body.company.trim());
    if (typeof body.role === "string") pushField("role", body.role.trim());
    if (typeof body.status === "string") pushField("status", body.status);
    if (typeof body.jdText === "string") pushField("jd_text", body.jdText);
    if (typeof body.url === "string") pushField("url", body.url);
    if (typeof body.salaryRange === "string")
      pushField("salary_range", body.salaryRange);
    if (typeof body.location === "string") pushField("location", body.location);
    if (body.atsScore !== undefined) pushField("ats_score", body.atsScore);
    if (body.appliedAt !== undefined) {
      pushField(
        "applied_at",
        body.appliedAt ? new Date(body.appliedAt) : null
      );
    }

    if (fields.length === 0) {
      return NextResponse.json({ ok: true });
    }

    fields.push(`updated_at = NOW()`);
    values.push(id, user.id);

    await query(
      `UPDATE job_applications SET ${fields.join(", ")} WHERE id = $${idx++} AND user_id = $${idx}`,
      values
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/jobs/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update job." },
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
      "DELETE FROM job_applications WHERE id = $1 AND user_id = $2",
      [id, user.id]
    );

    if ((res.rowCount ?? 0) === 0) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/jobs/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete job." },
      { status: 500 }
    );
  }
}

