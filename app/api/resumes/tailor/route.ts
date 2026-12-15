import { NextRequest, NextResponse } from "next/server";
import { analyzeResumeAgainstJD } from "@/lib/atsAnalyzer";
import { getSessionUser } from "@/lib/auth";
import { getRelevantKnowledgeContext } from "@/lib/knowledgeHelper";
import { deepClone, sanitizeResumeText } from "@/lib/utils";
import { ResumeContent } from "@/types/job-os";

interface SurgicalTailorResponse {
  titlePatch?: string;
  summaryPatch?: string;
  experienceBulletPatches?: Array<{
    expId: string;
    bulletId: string;
    newText: string;
  }>;
  projectBulletPatches?: Array<{
    projId: string;
    bulletId: string;
    newText: string;
  }>;
  skillsToAdd?: Array<{
    categoryId: string;
    addItems: string[];
  }>;
  changesSummary?: string[];
}

function extractJsonObject<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  const slice =
    start !== -1 && end !== -1 ? cleaned.slice(start, end + 1) : cleaned;
  return JSON.parse(slice) as T;
}

async function callLLM(systemPrompt: string, userPrompt: string): Promise<string> {
  const provider = (
    process.env.LLM_PROVIDER ||
    process.env.AI_PROVIDER ||
    "ollama"
  ).toLowerCase();

  if (provider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY is missing in .env while LLM_PROVIDER=gemini."
      );
    }
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.3,
        },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${text}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Empty response from Gemini.");
    return text;
  }

  const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL || "llama3.1";

  const res = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      format: "json",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ollama error (${res.status}): ${text}`);
  }

  const data = (await res.json()) as {
    message?: { content?: string };
  };
  const content = data.message?.content;
  if (!content) throw new Error("Empty response from Ollama.");
  return content;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      content?: ResumeContent;
      jdText?: string;
    };

    if (!body.content) {
      return NextResponse.json(
        { error: "Resume content is required." },
        { status: 400 }
      );
    }

    const jdText = body.jdText?.trim() ?? "";
    if (jdText.length < 20) {
      return NextResponse.json(
        { error: "Please provide a Job Description (at least 20 characters)." },
        { status: 400 }
      );
    }

    const beforeAnalysis = analyzeResumeAgainstJD(body.content, jdText);
    const knowledgeContext = await getRelevantKnowledgeContext(
      user.id,
      jdText
    );

    const compactResume = {
      title: body.content.header.title,
      summary: body.content.summary,
      experience: body.content.experience.map((e) => ({
        expId: e.id,
        company: e.company,
        role: e.role,
        bullets: e.bullets.map((b) => ({ bulletId: b.id, text: b.text })),
      })),
      projects: body.content.projects.map((p) => ({
        projId: p.id,
        name: p.name,
        techStack: p.techStack,
        bullets: p.bullets.map((b) => ({ bulletId: b.id, text: b.text })),
      })),
      skills: body.content.skills.map((s) => ({
        categoryId: s.id,
        category: s.category,
        items: s.items,
      })),
    };

    const systemPrompt = `You are an expert ATS resume editor. Your job is to make SURGICAL, MINIMAL edits to tailor the candidate's resume to the target Job Description.
CRITICAL RULES:
1. DO NOT rewrite the whole resume. Only return patches for specific items that actually need improvement or missing JD keywords.
2. NEVER invent fake companies, roles, dates, or fake metrics. Keep the candidate's real achievements intact. If a Verified Career Knowledge Base (CAR Statements) is provided, draw ONLY from those verified facts and the existing Resume—never invent anything outside them.
3. Only patch bullets where integrating a relevant JD keyword or sharpening wording clearly improves ATS match. Leave already-strong bullets untouched (omit them from patches).
4. Never escape $, %, &, or # with backslashes.

Return STRICT JSON ONLY:
{
  "titlePatch": "optional string (only if header title should be slightly aligned, else omit)",
  "summaryPatch": "optional string (updated summary weaving in relevant JD keywords, else omit)",
  "experienceBulletPatches": [
    { "expId": "string", "bulletId": "string", "newText": "string" }
  ],
  "projectBulletPatches": [
    { "projId": "string", "bulletId": "string", "newText": "string" }
  ],
  "skillsToAdd": [
    { "categoryId": "string", "addItems": ["string"] }
  ],
  "changesSummary": [
    "Short human-readable bullet explaining each change made"
  ]
}`;

    const userPrompt = `Missing JD Keywords detected by ATS: ${beforeAnalysis.missingKeywords.join(", ") || "None"
      }\n\nTarget Job Description:\n${jdText.slice(
        0,
        4000
    )
  } \n\nCandidate Resume(with IDs): \n${ JSON.stringify(compactResume) }${
    knowledgeContext
      ? `\n\nVerified Career Knowledge Base (CAR Statements — use ONLY verified details from here & the resume):\n${knowledgeContext}`
      : ""
  } `;

    const raw = await callLLM(systemPrompt, userPrompt);
    const patch = extractJsonObject<SurgicalTailorResponse>(raw);

    // Apply surgical patches onto a deep clone — preserving all untouched fields, IDs, dates, header contacts, education, and styles
    const tailoredContent = deepClone(body.content);

    if (patch.titlePatch?.trim()) {
      tailoredContent.header.title = sanitizeResumeText(
        patch.titlePatch
      ).trim();
    }

    if (patch.summaryPatch?.trim()) {
      tailoredContent.summary = sanitizeResumeText(patch.summaryPatch).trim();
    }

    if (Array.isArray(patch.experienceBulletPatches)) {
      for (const bp of patch.experienceBulletPatches) {
        const exp = tailoredContent.experience.find((e) => e.id === bp.expId);
        if (!exp) continue;
        const bullet = exp.bullets.find((b) => b.id === bp.bulletId);
        if (bullet && bp.newText?.trim()) {
          bullet.text = sanitizeResumeText(bp.newText).trim();
        }
      }
    }

    if (Array.isArray(patch.projectBulletPatches)) {
      for (const pp of patch.projectBulletPatches) {
        const proj = tailoredContent.projects.find((p) => p.id === pp.projId);
        if (!proj) continue;
        const bullet = proj.bullets.find((b) => b.id === pp.bulletId);
        if (bullet && pp.newText?.trim()) {
          bullet.text = sanitizeResumeText(pp.newText).trim();
        }
      }
    }

    if (Array.isArray(patch.skillsToAdd)) {
      for (const sa of patch.skillsToAdd) {
        const cat = tailoredContent.skills.find((s) => s.id === sa.categoryId);
        if (!cat || !Array.isArray(sa.addItems)) continue;
        const existingLower = new Set(
          cat.items.map((item) => item.toLowerCase())
        );
        for (const newSkill of sa.addItems) {
          const cleaned = sanitizeResumeText(newSkill).trim();
          if (cleaned && !existingLower.has(cleaned.toLowerCase())) {
            cat.items.push(cleaned);
            existingLower.add(cleaned.toLowerCase());
          }
        }
      }
    }

    const afterAnalysis = analyzeResumeAgainstJD(tailoredContent, jdText);

    return NextResponse.json({
      tailoredContent,
      beforeScore: beforeAnalysis.score,
      afterScore: afterAnalysis.score,
      matchedKeywords: afterAnalysis.matchedKeywords,
      missingKeywords: afterAnalysis.missingKeywords,
      changesSummary: Array.isArray(patch.changesSummary)
        ? patch.changesSummary
        : ["Tailored summary, key bullets, and skills for the Job Description."],
    });
  } catch (err) {
    console.error("POST /api/resumes/tailor error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to tailor resume.";
    const causeCode =
      err instanceof Error &&
      typeof (err as { cause?: { code?: string } }).cause?.code === "string"
        ? (err as { cause?: { code?: string } }).cause?.code
        : "";
    const isConnection =
      message.includes("ECONNREFUSED") ||
      causeCode === "ECONNREFUSED" ||
      message.includes("fetch failed");

    return NextResponse.json(
      {
        error: isConnection
          ? "Could not connect to AI provider. Check Ollama or GEMINI_API_KEY in .env."
          : message,
      },
      { status: isConnection ? 503 : 500 }
    );
  }
}

