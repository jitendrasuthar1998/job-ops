import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { analyzeResumeAgainstJD } from "@/lib/atsAnalyzer";
import { pool, query } from "@/lib/db";
import { deepClone, generateId } from "@/lib/utils";
import { ResumeContent, TailoredResume } from "@/types/job-os";

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      sourceResumeId?: string;
      jobId?: string;
    };

    const sourceResumeId = body.sourceResumeId ?? "";
    const jobId = body.jobId ?? "";

    if (!sourceResumeId || !jobId) {
      return NextResponse.json(
        { error: "sourceResumeId and jobId are required." },
        { status: 400 }
      );
    }

    const jobRes = await query<{
      id: string;
      company: string;
      role: string;
      jd_text: string;
    }>(
      "SELECT id, company, role, jd_text FROM job_applications WHERE id = $1 AND user_id = $2 LIMIT 1",
      [jobId, user.id]
    );
    const job = jobRes.rows[0];
    if (!job) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }

    let sourceContent: ResumeContent | null = null;
    let baseResumeId: string | null = null;

    const baseRes = await query<{ id: string; content: ResumeContent }>(
      "SELECT id, content FROM base_resumes WHERE id = $1 AND user_id = $2 LIMIT 1",
      [sourceResumeId, user.id]
    );
    if (baseRes.rows[0]) {
      sourceContent = deepClone(baseRes.rows[0].content);
      baseResumeId = baseRes.rows[0].id;
    } else {
      const tailoredRes = await query<{
        base_resume_id: string | null;
        content: ResumeContent;
      }>(
        "SELECT base_resume_id, content FROM tailored_resumes WHERE id = $1 AND user_id = $2 LIMIT 1",
        [sourceResumeId, user.id]
      );
      if (tailoredRes.rows[0]) {
        sourceContent = deepClone(tailoredRes.rows[0].content);
        baseResumeId = tailoredRes.rows[0].base_resume_id;
      }
    }

    if (!sourceContent) {
      return NextResponse.json(
        { error: "Source resume not found." },
        { status: 404 }
      );
    }

    const atsResult = analyzeResumeAgainstJD(sourceContent, job.jd_text);
    const id = generateId("tailored");
    const title = `${job.company} — ${job.role}`;

    const client = await pool.connect();
    let updatedAt = new Date().toISOString();

    try {
      await client.query("BEGIN");
      const insertRes = await client.query<{ updated_at: Date }>(
        `INSERT INTO tailored_resumes
         (id, user_id, base_resume_id, job_id, title, ats_score, content)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
         RETURNING updated_at`,
        [
          id,
          user.id,
          baseResumeId,
          job.id,
          title,
          atsResult.score,
          JSON.stringify(sourceContent),
        ]
      );
      updatedAt = new Date(insertRes.rows[0].updated_at).toISOString();

      await client.query(
        "UPDATE job_applications SET ats_score = $1, updated_at = NOW() WHERE id = $2 AND user_id = $3",
        [atsResult.score, job.id, user.id]
      );

      await client.query("COMMIT");
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }

    const tailoredResume: TailoredResume = {
      id,
      title,
      baseResumeId: baseResumeId ?? "",
      jobId: job.id,
      atsScore: atsResult.score,
      content: sourceContent,
      updatedAt,
    };

    return NextResponse.json({ tailoredResume }, { status: 201 });
  } catch (err) {
    console.error("POST /api/resumes/clone error:", err);
    return NextResponse.json(
      { error: "Failed to clone resume." },
      { status: 500 }
    );
  }
}

