import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { indexKnowledgeDocChunks } from "@/lib/embeddings";
import { KnowledgeDoc } from "@/types/job-os";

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
    const body = (await req.json()) as Partial<KnowledgeDoc>;

    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (typeof body.title === "string") {
      fields.push(`title = $${idx++}`);
      values.push(body.title.trim());
    }
    if (typeof body.docType === "string") {
      fields.push(`doc_type = $${idx++}`);
      values.push(body.docType);
    }
    if (typeof body.company === "string") {
      fields.push(`company = $${idx++}`);
      values.push(body.company.trim());
    }
    if (Array.isArray(body.tags)) {
      fields.push(`tags = $${idx++}::jsonb`);
      values.push(
        JSON.stringify(body.tags.map((t) => t.trim()).filter(Boolean))
      );
    }
    if (typeof body.content === "string") {
      fields.push(`content = $${idx++}`);
      values.push(body.content);
    }

    if (fields.length === 0) {
      return NextResponse.json({ ok: true });
    }

    fields.push("updated_at = NOW()");
    values.push(id, user.id);

    const res = await query<{
      title: string;
      company: string;
      tags: string[];
      content: string;
    }>(
      `UPDATE knowledge_docs SET ${fields.join(", ")} WHERE id = $${idx++} AND user_id = $${idx}
       RETURNING title, company, tags, content`,
      values
    );

    if ((res.rowCount ?? 0) === 0) {
      return NextResponse.json(
        { error: "Knowledge doc not found." },
        { status: 404 }
      );
    }

    const updated = res.rows[0];
    await indexKnowledgeDocChunks({
      docId: id,
      userId: user.id,
      title: updated.title,
      company: updated.company,
      tags: Array.isArray(updated.tags) ? updated.tags : [],
      content: updated.content,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/knowledge/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update knowledge doc." },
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
      "DELETE FROM knowledge_docs WHERE id = $1 AND user_id = $2",
      [id, user.id]
    );

    if ((res.rowCount ?? 0) === 0) {
      return NextResponse.json(
        { error: "Knowledge doc not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/knowledge/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete knowledge doc." },
      { status: 500 }
    );
  }
}

