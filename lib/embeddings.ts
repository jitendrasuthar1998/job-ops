import { ensureSchema, pool } from "@/lib/db";
import { generateId } from "@/lib/utils";

/**
 * Splits a document into overlapping semantic chunks for vector indexing.
 */
export function chunkText(
  text: string,
  maxChars = 900,
  overlapChars = 150
): string[] {
  const cleaned = text.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxChars) return [cleaned];

  const paragraphs = cleaned.split(/\n{2,}/);
  const chunks: string[] = [];
  let current = "";

  for (const para of paragraphs) {
    if (!current) {
      current = para;
    } else if (current.length + 2 + para.length <= maxChars) {
      current += `\n\n${para}`;
    } else {
      chunks.push(current.trim());
      const tail = current.slice(Math.max(0, current.length - overlapChars));
      current = `${tail}\n\n${para}`;
    }
  }
  if (current.trim()) chunks.push(current.trim());

  // Safety split if a single paragraph exceeded maxChars
  const finalChunks: string[] = [];
  for (const ch of chunks) {
    if (ch.length <= maxChars * 1.2) {
      finalChunks.push(ch);
    } else {
      for (let i = 0; i < ch.length; i += maxChars - overlapChars) {
        finalChunks.push(ch.slice(i, i + maxChars).trim());
      }
    }
  }
  return finalChunks.filter(Boolean);
}

/**
 * Deterministic lightweight 256-dim hashed trigram fallback vector
 * so vector similarity still works even if external embedding APIs are offline.
 */
function localHashEmbedding(text: string, dims = 256): number[] {
  const vec = new Array<number>(dims).fill(0);
  const normalized = text.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
  const words = normalized.split(/\s+/).filter(Boolean);

  for (const w of words) {
    let h = 2166136261;
    for (let i = 0; i < w.length; i++) {
      h ^= w.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    vec[Math.abs(h) % dims] += 1;

    for (let i = 0; i <= w.length - 3; i++) {
      const tri = w.slice(i, i + 3);
      let th = 2166136261;
      for (let j = 0; j < tri.length; j++) {
        th ^= tri.charCodeAt(j);
        th = Math.imul(th, 16777619);
      }
      vec[Math.abs(th) % dims] += 0.5;
    }
  }

  let norm = 0;
  for (const v of vec) norm += v * v;
  norm = Math.sqrt(norm) || 1;
  return vec.map((v) => v / norm);
}

/**
 * Generates a vector embedding using Gemini (`GEMINI_EMBEDDING_MODEL`),
 * Ollama (`/api/embeddings`), or local hashed fallback.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const input = text.trim().slice(0, 8000);
  if (!input) return localHashEmbedding("");

  const provider = (
    process.env.LLM_PROVIDER ||
    process.env.AI_PROVIDER ||
    "ollama"
  ).toLowerCase();

  try {
    if (provider === "gemini" && process.env.GEMINI_API_KEY) {
      const model =
        process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${process.env.GEMINI_API_KEY}`;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: { parts: [{ text: input }] },
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          embedding?: { values?: number[] };
        };
        if (
          Array.isArray(data.embedding?.values) &&
          data.embedding.values.length > 0
        ) {
          return data.embedding.values;
        }
      }
    } else if (provider === "ollama") {
      const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
      const embedModel =
        process.env.OLLAMA_EMBEDDING_MODEL || "nomic-embed-text";
      const res = await fetch(`${baseUrl}/api/embeddings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: embedModel, prompt: input }),
      });

      if (res.ok) {
        const data = (await res.json()) as { embedding?: number[] };
        if (Array.isArray(data.embedding) && data.embedding.length > 0) {
          return data.embedding;
        }
      }
    }
  } catch {
    // Fall back silently to local hashed embedding
  }

  return localHashEmbedding(input);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

/**
 * Chunks a KnowledgeDoc, computes vector embeddings for each chunk,
 * and replaces its rows in `knowledge_chunks`.
 */
export async function indexKnowledgeDocChunks(params: {
  docId: string;
  userId: string;
  title: string;
  company: string;
  tags: string[];
  content: string;
}): Promise<number> {
  await ensureSchema();
  const { docId, userId, title, company, tags, content } = params;
  const headerPrefix = [
    title,
    company ? `Company/Role: ${company}` : "",
    tags.length > 0 ? `Tags: ${tags.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  const rawChunks = chunkText(content);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM knowledge_chunks WHERE doc_id = $1", [
      docId,
    ]);

    for (let i = 0; i < rawChunks.length; i++) {
      const enrichedChunk = `${headerPrefix}\n${rawChunks[i]}`.trim();
      const embedding = await generateEmbedding(enrichedChunk);
      await client.query(
        `INSERT INTO knowledge_chunks (id, doc_id, user_id, chunk_index, chunk_text, embedding)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
        [
          generateId("chk"),
          docId,
          userId,
          i,
          enrichedChunk,
          JSON.stringify(embedding),
        ]
      );
    }

    await client.query("COMMIT");
    return rawChunks.length;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

