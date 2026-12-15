import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { indexKnowledgeDocChunks } from "@/lib/embeddings";
import { extractTextFromPdfBuffer } from "@/lib/pdfTextExtractor";
import { generateId } from "@/lib/utils";
import { KnowledgeDoc, KnowledgeDocType } from "@/types/job-os";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const res = await query<{
      id: string;
      title: string;
      doc_type: string;
      company: string;
      tags: string[];
      content: string;
      updated_at: Date;
    }>(
      `SELECT id, title, doc_type, company, tags, content, updated_at
       FROM knowledge_docs
       WHERE user_id = $1
       ORDER BY updated_at DESC`,
      [user.id]
    );

    const docs: KnowledgeDoc[] = res.rows.map((row) => ({
      id: row.id,
      title: row.title,
      docType: row.doc_type as KnowledgeDocType,
      company: row.company,
      tags: Array.isArray(row.tags) ? row.tags : [],
      content: row.content,
      updatedAt: new Date(row.updated_at).toISOString(),
    }));

    return NextResponse.json({ docs });
  } catch (err) {
    console.error("GET /api/knowledge error:", err);
    return NextResponse.json(
      { error: "Failed to load knowledge docs." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let title = "";
    let docType: KnowledgeDocType = "car_statement";
    let company = "";
    let tags: string[] = [];
    let content = "";

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      title = String(formData.get("title") ?? "").trim();
      docType = (String(formData.get("docType") ?? "car_statement") ||
        "car_statement") as KnowledgeDocType;
      company = String(formData.get("company") ?? "").trim();
      const tagsRaw = String(formData.get("tags") ?? "");
      tags = tagsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const textField = String(formData.get("content") ?? "").trim();
      const file = formData.get("file");

      if (file && file instanceof Blob) {
        const buf = Buffer.from(await file.arrayBuffer());
        const fileName =
          file instanceof File ? file.name : "uploaded-document";
        if (!title) {
          title = fileName.replace(/\.(pdf|txt|md)$/i, "");
        }
        if (fileName.toLowerCase().endsWith(".pdf")) {
          content = await extractTextFromPdfBuffer(buf);
        } else {
          content = buf.toString("utf-8").trim();
        }
      } else {
        content = textField;
      }
    } else {
      const body = (await req.json()) as Partial<KnowledgeDoc>;
      title = body.title?.trim() ?? "";
      docType = body.docType ?? "car_statement";
      company = body.company?.trim() ?? "";
      tags = Array.isArray(body.tags)
        ? body.tags.map((t) => t.trim()).filter(Boolean)
        : [];
      content = body.content?.trim() ?? "";
    }

    if (!title || content.length < 10) {
      return NextResponse.json(
        {
          error:
            "Title and readable content (min 10 chars) are required. Could not read text from the uploaded file.",
        },
        { status: 400 }
      );
    }

    // If GEMINI_API_KEY is configured, structure raw doc into clean factual CAR statements before chunking/embedding
    if (process.env.GEMINI_API_KEY && content.length >= 40) {
      try {
        const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
        const aiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      text: `Organize the following document into clear, factual CAR (Challenge, Action, Result) statements grouped by company/project. Preserve EVERY real metric, technology, and company name exactly—never invent anything.\n\nDocument:\n${content.slice(
                        0,
                        18000
                      )}`,
                    },
                  ],
                },
              ],
              generationConfig: { temperature: 0.1 },
            }),
          }
        );
        if (aiRes.ok) {
          const aiData = (await aiRes.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
            }>;
          };
          const structured =
            aiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (structured && structured.length >= 20) {
            content = structured;
          }
        }
      } catch {
        // Keep raw extracted content if AI structuring fails
      }
    }

    const id = generateId("kb");
    const res = await query<{ updated_at: Date }>(
      `INSERT INTO knowledge_docs (id, user_id, title, doc_type, company, tags, content)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
       RETURNING updated_at`,
      [id, user.id, title, docType, company, JSON.stringify(tags), content]
    );

    const doc: KnowledgeDoc = {
      id,
      title,
      docType,
      company,
      tags,
      content,
      updatedAt: new Date(res.rows[0].updated_at).toISOString(),
    };

    // Parse -> Chunk -> Generate Vector Embeddings -> Store in knowledge_chunks
    const chunkCount = await indexKnowledgeDocChunks({
      docId: id,
      userId: user.id,
      title,
      company,
      tags,
      content,
    });

    return NextResponse.json({ doc, chunkCount }, { status: 201 });
  } catch (err) {
    console.error("POST /api/knowledge error:", err);
    return NextResponse.json(
      { error: "Failed to upload & embed knowledge doc." },
      { status: 500 }
    );
  }
}
