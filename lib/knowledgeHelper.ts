import { query } from "@/lib/db";
import {
  cosineSimilarity,
  generateEmbedding,
  indexKnowledgeDocChunks,
} from "@/lib/embeddings";

interface ChunkRow {
  id: string;
  doc_id: string;
  chunk_text: string;
  embedding: number[];
}

interface UnindexedDocRow {
  id: string;
  title: string;
  company: string;
  tags: string[];
  content: string;
}

/**
 * Semantic Vector RAG Retrieval:
 * Embeds the target Job/Role query, compares against all stored `knowledge_chunks`
 * via cosine similarity (+ light keyword boost), and returns the top matching chunks.
 */
export async function getRelevantKnowledgeContext(
  userId: string,
  jdOrRoleText: string,
  maxChunks = 6
): Promise<string> {
  // Lazily index any docs that don't have chunks yet
  const unindexed = await query<UnindexedDocRow>(
    `SELECT d.id, d.title, d.company, d.tags, d.content
     FROM knowledge_docs d
     LEFT JOIN knowledge_chunks c ON c.doc_id = d.id
     WHERE d.user_id = $1 AND c.id IS NULL`,
    [userId]
  );

  for (const doc of unindexed.rows) {
    await indexKnowledgeDocChunks({
      docId: doc.id,
      userId,
      title: doc.title,
      company: doc.company,
      tags: Array.isArray(doc.tags) ? doc.tags : [],
      content: doc.content,
    });
  }

  const chunksRes = await query<ChunkRow>(
    `SELECT id, doc_id, chunk_text, embedding
     FROM knowledge_chunks
     WHERE user_id = $1`,
    [userId]
  );

  if (chunksRes.rows.length === 0) {
    return "";
  }

  const queryEmbedding = await generateEmbedding(jdOrRoleText);

  const jdTokens = new Set(
    jdOrRoleText
      .toLowerCase()
      .replace(/[^a-z0-9.+#/\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 2)
  );

  const scored = chunksRes.rows.map((row) => {
    const emb = Array.isArray(row.embedding) ? row.embedding : [];
    const vecSim = cosineSimilarity(queryEmbedding, emb);

    const lower = row.chunk_text.toLowerCase();
    let kwHits = 0;
    for (const tok of jdTokens) {
      if (lower.includes(tok)) kwHits += 1;
    }
    const kwScore = jdTokens.size > 0 ? Math.min(1, kwHits / 6) : 0;

    return {
      row,
      score: vecSim * 0.8 + kwScore * 0.2,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  return scored
    .slice(0, maxChunks)
    .map(({ row }, i) => `[Match #${i + 1}]\n${row.chunk_text}`)
    .join("\n\n");
}
