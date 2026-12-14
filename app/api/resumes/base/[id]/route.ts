import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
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
    };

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

    if (fields.length === 0) {
      return NextResponse.json({ ok: true });
    }

    fields.push("updated_at = NOW()");
    values.push(id, user.id);

    const res = await query(
      `UPDATE base_resumes SET ${fields.join(", ")} WHERE id = $${idx++} AND user_id = $${idx}`,
      values
    );

    if ((res.rowCount ?? 0) === 0) {
      return NextResponse.json(
        { error: "Base resume not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/resumes/base/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update base resume." },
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
      "DELETE FROM base_resumes WHERE id = $1 AND user_id = $2",
      [id, user.id]
    );

    if ((res.rowCount ?? 0) === 0) {
      return NextResponse.json(
        { error: "Base resume not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/resumes/base/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete base resume." },
      { status: 500 }
    );
  }
}

