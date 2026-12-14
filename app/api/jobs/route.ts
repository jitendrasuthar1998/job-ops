import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { generateId } from "@/lib/utils";
import { JobApplication, JobStatus } from "@/types/job-os";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const res = await query<{
      id: string;
      company: string;
      role: string;
      status: string;
      jd_text: string;
      url: string;
      salary_range: string;
      location: string;
      ats_score: number | null;
      applied_at: Date | null;
      updated_at: Date;
    }>(
      `SELECT id, company, role, status, jd_text, url, salary_range, location, ats_score, applied_at, updated_at
       FROM job_applications
       WHERE user_id = $1
       ORDER BY updated_at DESC`,
      [user.id]
    );

    const jobs: JobApplication[] = res.rows.map((row) => ({
      id: row.id,
      company: row.company,
      role: row.role,
      status: row.status as JobStatus,
      jdText: row.jd_text,
      url: row.url,
      salaryRange: row.salary_range,
      location: row.location,
      atsScore: row.ats_score,
      appliedAt: row.applied_at ? new Date(row.applied_at).toISOString() : null,
      updatedAt: new Date(row.updated_at).toISOString(),
    }));

    return NextResponse.json({ jobs });
  } catch (err) {
    console.error("GET /api/jobs error:", err);
    return NextResponse.json({ error: "Failed to load jobs." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as Partial<JobApplication>;
    const company = body.company?.trim() ?? "";
    const role = body.role?.trim() ?? "";
    const status: JobStatus = body.status ?? "wishlist";

    if (!company || !role) {
      return NextResponse.json(
        { error: "Company and role are required." },
        { status: 400 }
      );
    }

    const id = generateId("job");
    const appliedAt =
      body.appliedAt ??
      (status === "applied" ? new Date().toISOString() : null);

    const res = await query<{ updated_at: Date }>(
      `INSERT INTO job_applications
       (id, user_id, company, role, status, jd_text, url, salary_range, location, applied_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING updated_at`,
      [
        id,
        user.id,
        company,
        role,
        status,
        body.jdText ?? "",
        body.url ?? "",
        body.salaryRange ?? "",
        body.location ?? "",
        appliedAt ? new Date(appliedAt) : null,
      ]
    );

    const job: JobApplication = {
      id,
      company,
      role,
      status,
      jdText: body.jdText ?? "",
      url: body.url ?? "",
      salaryRange: body.salaryRange ?? "",
      location: body.location ?? "",
      atsScore: null,
      appliedAt,
      updatedAt: new Date(res.rows[0].updated_at).toISOString(),
    };

    return NextResponse.json({ job }, { status: 201 });
  } catch (err) {
    console.error("POST /api/jobs error:", err);
    return NextResponse.json(
      { error: "Failed to create job." },
      { status: 500 }
    );
  }
}

