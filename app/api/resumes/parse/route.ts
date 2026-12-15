import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { generateId, sanitizeResumeText } from "@/lib/utils";
import { ResumeContent } from "@/types/job-os";

interface ParsedResumeShape {
  header?: {
    fullName?: string;
    title?: string;
    email?: string;
    phone?: string;
    location?: string;
    linkedin?: string;
    github?: string;
    website?: string;
  };
  summary?: string;
  experience?: Array<{
    company?: string;
    role?: string;
    location?: string;
    startDate?: string;
    endDate?: string;
    bullets?: string[];
  }>;
  projects?: Array<{
    name?: string;
    techStack?: string;
    url?: string;
    bullets?: string[];
  }>;
  skills?: Array<{
    category?: string;
    items?: string[];
  }>;
  education?: Array<{
    institution?: string;
    degree?: string;
    graduationDate?: string;
    details?: string;
  }>;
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
          temperature: 0.2,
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
      rawText?: string;
      targetJobJd?: string;
    };

    const rawText = body.rawText?.trim() ?? "";
    if (rawText.length < 30) {
      return NextResponse.json(
        { error: "Please paste a complete resume text (at least 30 characters)." },
        { status: 400 }
      );
    }

    const tailorNote = body.targetJobJd?.trim()
      ? `\nAlso lightly align phrasing and highlight relevant keywords for this target Job Description (without inventing fake experience):\n${body.targetJobJd.slice(0, 2500)}`
      : "\nPreserve the candidate's actual wording, metrics, dates, links, and facts faithfully.";

    const systemPrompt = `You are a precision resume parser. Extract the pasted resume text into STRICT JSON matching this exact schema:
{
  "header": {
    "fullName": "string",
    "title": "string (role/tagline)",
    "email": "string",
    "phone": "string",
    "location": "string",
    "linkedin": "string",
    "github": "string",
    "website": "string"
  },
  "summary": "string",
  "experience": [
    {
      "company": "string",
      "role": "string",
      "location": "string",
      "startDate": "string (prefer 'MMM YYYY' e.g. 'Mar 2025' or keep original)",
      "endDate": "string (e.g. 'Present' or 'Oct 2024')",
      "bullets": ["string (can wrap key metrics/tech in **bold** if appropriate)"]
    }
  ],
  "projects": [
    {
      "name": "string",
      "techStack": "string",
      "url": "string",
      "bullets": ["string"]
    }
  ],
  "skills": [
    {
      "category": "string",
      "items": ["string"]
    }
  ],
  "education": [
    {
      "institution": "string",
      "degree": "string",
      "graduationDate": "string",
      "details": "string"
    }
  ]
}
Rules:
- Use empty string "" or empty array [] for missing fields.
- Never escape $, %, &, or # with backslashes.${tailorNote}`;

    const raw = await callLLM(systemPrompt, rawText.slice(0, 15000));
    const parsed = extractJsonObject<ParsedResumeShape>(raw);

    const clean = (s: string | undefined) => sanitizeResumeText(s ?? "").trim();

    const content: ResumeContent = {
      header: {
        fullName: clean(parsed.header?.fullName),
        title: clean(parsed.header?.title),
        email: clean(parsed.header?.email),
        phone: clean(parsed.header?.phone),
        location: clean(parsed.header?.location),
        linkedin: clean(parsed.header?.linkedin),
        github: clean(parsed.header?.github),
        website: clean(parsed.header?.website),
      },
      summary: clean(parsed.summary),
      experience: Array.isArray(parsed.experience)
        ? parsed.experience.map((exp) => ({
            id: generateId("exp"),
            company: clean(exp.company),
            role: clean(exp.role),
            location: clean(exp.location),
            startDate: clean(exp.startDate),
            endDate: clean(exp.endDate),
            bullets: Array.isArray(exp.bullets)
              ? exp.bullets
                  .map((b) => clean(b))
                  .filter(Boolean)
                  .map((text) => ({ id: generateId("b"), text }))
              : [],
          }))
        : [],
      projects: Array.isArray(parsed.projects)
        ? parsed.projects.map((proj) => ({
            id: generateId("proj"),
            name: clean(proj.name),
            techStack: clean(proj.techStack),
            url: clean(proj.url),
            bullets: Array.isArray(proj.bullets)
              ? proj.bullets
                  .map((b) => clean(b))
                  .filter(Boolean)
                  .map((text) => ({ id: generateId("pb"), text }))
              : [],
          }))
        : [],
      skills: Array.isArray(parsed.skills)
        ? parsed.skills.map((sk) => ({
            id: generateId("sk"),
            category: clean(sk.category) || "Skills",
            items: Array.isArray(sk.items)
              ? sk.items.map((i) => clean(i)).filter(Boolean)
              : [],
          }))
        : [],
      education: Array.isArray(parsed.education)
        ? parsed.education.map((edu) => ({
            id: generateId("edu"),
            institution: clean(edu.institution),
            degree: clean(edu.degree),
            graduationDate: clean(edu.graduationDate),
            details: clean(edu.details),
          }))
        : [],
    };

    return NextResponse.json({ content });
  } catch (err) {
    console.error("POST /api/resumes/parse error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to parse resume.";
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

