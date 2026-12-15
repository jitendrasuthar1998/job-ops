import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { getRelevantKnowledgeContext } from "@/lib/knowledgeHelper";
import { ResumeContent } from "@/types/job-os";

type EmailType =
  | "recruiter_outreach"
  | "referral_request"
  | "cold_application"
  | "follow_up"
  | "thank_you";

type EmailTone = "concise_direct" | "warm_professional" | "enthusiastic";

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
          temperature: 0.5,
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

function summarizeResume(content: ResumeContent | null, fallbackName: string): string {
  if (!content) return `Candidate Name: ${fallbackName}`;
  const exp = content.experience
    .map(
      (e) =>
        `${e.role} at ${e.company} (${e.startDate}${e.endDate ? ` - ${e.endDate}` : ""
        }):\n` + e.bullets.map((b) => `- ${b.text}`).join("\n")
    )
    .join("\n\n");
  const projects = content.projects
    .map(
      (p) =>
        `Project: ${p.name} (${p.techStack})\n` +
        p.bullets.map((b) => `- ${b.text}`).join("\n")
    )
    .join("\n\n");
  const skills = content.skills
    .map((s) => `${s.category}: ${s.items.join(", ")}`)
    .join("\n");
  return `Candidate Name: ${content.header.fullName || fallbackName}
Title: ${content.header.title}
Summary: ${content.summary}

Experience:
${exp}

${projects ? `Projects:\n${projects}\n` : ""}Skills:
${skills}`;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      jobId?: string;
      contactId?: string | null;
      emailType?: EmailType;
      tone?: EmailTone;
      customNotes?: string;
    };

    const jobId = body.jobId ?? "";
    if (!jobId) {
      return NextResponse.json(
        { error: "Please select a target job." },
        { status: 400 }
      );
    }

    const jobRes = await query<{
      company: string;
      role: string;
      jd_text: string;
      status: string;
    }>(
      "SELECT company, role, jd_text, status FROM job_applications WHERE id = $1 AND user_id = $2 LIMIT 1",
      [jobId, user.id]
    );
    const job = jobRes.rows[0];
    if (!job) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }

    // Load tailored resume for this job or latest base resume
    let resumeContent: ResumeContent | null = null;
    const tailoredRes = await query<{ content: ResumeContent }>(
      "SELECT content FROM tailored_resumes WHERE job_id = $1 AND user_id = $2 ORDER BY updated_at DESC LIMIT 1",
      [jobId, user.id]
    );
    if (tailoredRes.rows[0]) {
      resumeContent = tailoredRes.rows[0].content;
    } else {
      const baseRes = await query<{ content: ResumeContent }>(
        "SELECT content FROM base_resumes WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 1",
        [user.id]
      );
      resumeContent = baseRes.rows[0]?.content ?? null;
    }

    let recruiterName = "Hiring Team";
    let contactMeta = "";
    if (body.contactId) {
      const contactRes = await query<{
        name: string;
        role: string;
        company: string;
        relationship: string;
      }>(
        "SELECT name, role, company, relationship FROM contacts WHERE id = $1 AND user_id = $2 LIMIT 1",
        [body.contactId, user.id]
      );
      const c = contactRes.rows[0];
      if (c) {
        recruiterName = c.name;
        contactMeta = ` (${c.role || "Team Member"} at ${c.company || job.company
          }, relationship: ${c.relationship})`;
      }
    }

    const knowledgeContext = await getRelevantKnowledgeContext(
      user.id,
      `${job.role} ${job.company} ${job.jd_text || ""}`
    );

    const emailType = body.emailType ?? "recruiter_outreach";
    const tone = body.tone ?? "concise_direct";

    const systemPrompt = `# Role
You are a practical, no-nonsense career assistant writing a short, direct email for a job application or outreach.

# Strict Rules (DO NOT VIOLATE)
1. 100% Factual Grounding: ONLY use technologies, projects, and experiences explicitly present in the provided Resume OR Verified Career Knowledge Base (CAR Statements). NEVER mix technologies from one company into another. NEVER invent metrics, dashboards, or frameworks not listed for that specific role.
2. No Buzzwords or AI Clichés: Strictly BANNED phrases:
    - "throw my hat in the ring"
      - "passionate", "thrilled", "excited to apply"
      - "high-performance", "scalable architecture", "cutting-edge", "synergy"
      - "directly matching your tech stack"
      - "I specialize in..."
    3. No Pushy CTAs: NEVER ask for a "quick chat this week", "15-minute call", or "coffee chat".Keep the closing low - friction and respectful of their time(e.g., asking them to review the attached resume or letting them know you're happy to share more details if relevant).
4. No Unsolicited Links: Do not include portfolio, GitHub, or LinkedIn URLs unless explicitly requested in Extra Context / Note.
5. Tone & Length:
      - Write like a real human developer—plain, polite, and grounded.
   - Maximum 90–110 words total(excluding greeting and sign - off).
   - 2 to 3 short paragraphs max.

# Structure
    - Greeting: Hi ${recruiterName},
      - Line 1(Context): Mention the exact role at ${job.company} and years of relevant experience.
- Body(Proof): 2–3 crisp sentences connecting 1–2 real projects / experiences from the resume to the key requirements in the Job Description.Keep it concrete(what was built + tools used).
- Closing(Low - friction CTA): Mention the attached resume and leave the ball in their court.
- Sign - off: Best regards, \\n[Candidate Name]

      Return STRICT JSON ONLY(no markdown, no explanations):
      {
  "subject": "string (clean, specific subject line)",
        "body": "string (complete email body following the exact structure above)"
      }`;

    const userPrompt = `# Inputs Provided
- Recruiter Name: ${recruiterName}${contactMeta}
- Company Name: ${job.company}
- Target Role: ${job.role}
- Email Purpose: ${emailType}
- Tone: ${tone}
${body.customNotes?.trim() ? `- Extra Context/Note: ${body.customNotes.trim()}\n` : ""}- Job Description:
${(job.jd_text || "Not provided").slice(0, 3500)}

- Candidate Resume:
${summarizeResume(resumeContent, user.name)}${knowledgeContext
        ? `\n\n- Verified Career Knowledge Base (CAR Statements — use matching details from here, never invent facts):\n${knowledgeContext}`
        : ""
      } `;

    const raw = await callLLM(systemPrompt, userPrompt);
    const parsed = extractJsonObject<{ subject: string; body: string }>(raw);

    return NextResponse.json({
      subject: parsed.subject?.trim() || `${job.role} Application — ${user.name} `,
      body: parsed.body?.trim() || "",
    });
  } catch (err) {
    console.error("POST /api/email/generate error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to generate email.";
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

