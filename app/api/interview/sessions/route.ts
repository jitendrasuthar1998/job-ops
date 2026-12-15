import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { generateId } from "@/lib/utils";
import { InterviewMode, InterviewSession } from "@/types/job-os";

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      jobId?: string;
      tailoredResumeId?: string | null;
      mode?: InterviewMode;
    };

    const jobId = body.jobId ?? "";
    const mode: InterviewMode = body.mode ?? "mixed";
    const tailoredResumeId = body.tailoredResumeId || null;

    if (!jobId) {
      return NextResponse.json(
        { error: "jobId is required." },
        { status: 400 }
      );
    }

    const jobCheck = await query<{ id: string }>(
      "SELECT id FROM job_applications WHERE id = $1 AND user_id = $2 LIMIT 1",
      [jobId, user.id]
    );
    if (jobCheck.rows.length === 0) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }

    const id = generateId("int");
    const res = await query<{ created_at: Date; updated_at: Date }>(
      `INSERT INTO interview_sessions (id, user_id, job_id, tailored_resume_id, mode, turns)
       VALUES ($1, $2, $3, $4, $5, '[]'::jsonb)
       RETURNING created_at, updated_at`,
      [id, user.id, jobId, tailoredResumeId, mode]
    );

    const session: InterviewSession = {
      id,
      jobId,
      tailoredResumeId,
      mode,
      turns: [],
      scorecard: null,
      createdAt: new Date(res.rows[0].created_at).toISOString(),
      updatedAt: new Date(res.rows[0].updated_at).toISOString(),
    };

    return NextResponse.json({ session }, { status: 201 });
  } catch (err) {
    console.error("POST /api/interview/sessions error:", err);
    return NextResponse.json(
      { error: "Failed to create interview session." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = req.nextUrl.searchParams.get("id") ?? "";
    if (!id) {
      return NextResponse.json(
        { error: "Session id is required." },
        { status: 400 }
      );
    }

    const res = await query(
      "DELETE FROM interview_sessions WHERE id = $1 AND user_id = $2",
      [id, user.id]
    );
    if ((res.rowCount ?? 0) === 0) {
      return NextResponse.json(
        { error: "Session not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/interview/sessions error:", err);
    return NextResponse.json(
      { error: "Failed to delete interview session." },
      { status: 500 }
    );
  }
}

