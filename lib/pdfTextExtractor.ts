import { execFileSync } from "child_process";
import zlib from "zlib";

function decodePdfLiteralString(raw: string): string {
  return raw
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "")
    .replace(/\\t/g, " ")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\");
}

function extractTextOperators(streamStr: string): string {
  const parts: string[] = [];
  const tjArrayRegex = /\[((?:[^[\]]|\([^)]*\))*)\]\s*TJ/g;
  let m: RegExpExecArray | null;
  while ((m = tjArrayRegex.exec(streamStr)) !== null) {
    const inner = m[1];
    const strRegex = /\(([^)\\]*(?:\\.[^)\\]*)*)\)/g;
    let sm: RegExpExecArray | null;
    let line = "";
    while ((sm = strRegex.exec(inner)) !== null) {
      line += decodePdfLiteralString(sm[1]);
    }
    if (line.trim()) parts.push(line);
  }

  const tjSimpleRegex = /\(([^)\\]*(?:\\.[^)\\]*)*)\)\s*Tj/g;
  while ((m = tjSimpleRegex.exec(streamStr)) !== null) {
    const decoded = decodePdfLiteralString(m[1]);
    if (decoded.trim()) parts.push(decoded);
  }

  return parts.join(" ");
}

function extractWithZlibFallback(buffer: Buffer): string {
  const rawLatin1 = buffer.toString("latin1");
  const extractedChunks: string[] = [];
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;

  while ((match = streamRegex.exec(rawLatin1)) !== null) {
    const streamRaw = match[1];
    const streamBuf = Buffer.from(streamRaw, "latin1");
    let decodedText = "";
    try {
      decodedText = zlib.inflateSync(streamBuf).toString("latin1");
    } catch {
      decodedText = streamRaw;
    }
    if (decodedText.includes("Tj") || decodedText.includes("TJ")) {
      const txt = extractTextOperators(decodedText);
      if (txt.trim()) extractedChunks.push(txt);
    }
  }

  return extractedChunks
    .join("\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractWithGeminiPdf(buffer: Buffer): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return "";

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: "application/pdf",
                data: buffer.toString("base64"),
              },
            },
            {
              text: "Extract ALL text from this PDF accurately and structure it into clean, factual CAR (Challenge, Action, Result) statements or project/experience sections. Preserve every company name, technology, and metric exactly as written. Do not invent anything.",
            },
          ],
        },
      ],
      generationConfig: { temperature: 0.1 },
    }),
  });

  if (!res.ok) return "";
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";
}

/**
 * Reliable multi-strategy PDF text extractor:
 * 1. `pdftotext` (poppler-utils) for instant, accurate extraction of modern PDFs.
 * 2. Gemini native PDF reader (`inlineData`) if `pdftotext` yields empty (e.g. scanned PDFs) or isn't installed.
 * 3. `zlib` stream fallback.
 */
export async function extractTextFromPdfBuffer(buffer: Buffer): Promise<string> {
  // 1. Try system pdftotext (fast, handles CID fonts & compressed streams)
  try {
    const out = execFileSync("pdftotext", ["-", "-"], {
      input: buffer,
      maxBuffer: 15 * 1024 * 1024,
      encoding: "utf-8",
    });
    if (out && out.trim().length >= 10) {
      return out.trim();
    }
  } catch {
    // pdftotext unavailable or failed; continue to next strategy
  }

  // 2. Try Gemini native PDF reading (handles scanned PDFs too)
  try {
    const geminiText = await extractWithGeminiPdf(buffer);
    if (geminiText.length >= 10) {
      return geminiText;
    }
  } catch {
    // ignore and fall back
  }

  // 3. Zlib stream fallback
  return extractWithZlibFallback(buffer);
}
