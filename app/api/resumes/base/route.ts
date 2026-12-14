import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { generateId } from "@/lib/utils";
import { BaseResume, ResumeContent } from "@/types/job-os";

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      title?: string;
      content?: ResumeContent;
    };

    const title = body.title?.trim() || "Untitled Master Resume";
    if (!body.content) {
      return NextResponse.json(
        { error: "Resume content is required." },
        { status: 400 }
      );
    }

    const id = generateId("base");
    const res = await query<{ updated_at: Date }>(
      `INSERT INTO base_resumes (id, user_id, title, content)
       VALUES ($1, $2, $3, $4::jsonb)
       RETURNING updated_at`,
      [id, user.id, title, JSON.stringify(body.content)]
    );

    const resume: BaseResume = {
      id,
      title,
      content: body.content,
      updatedAt: new Date(res.rows[0].updated_at).toISOString(),
    };

    return NextResponse.json({ resume }, { status: 201 });
  } catch (err) {
    console.error("POST /api/resumes/base error:", err);
    return NextResponse.json(
      { error: "Failed to create base resume." },
      { status: 500 }
    );
  }
}

