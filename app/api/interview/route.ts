import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { generateId } from "@/lib/utils";
import {
  AnswerEvaluation,
  InterviewScorecard,
  InterviewTurn,
  ResumeContent,
  SpeechMetrics,
} from "@/types/job-os";

function extractJsonObject<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  const slice = start !== -1 && end !== -1 ? cleaned.slice(start, end + 1) : cleaned;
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
          temperature: 0.4,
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

  // Default: Local Ollama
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

function summarizeResumeForPrompt(content: ResumeContent | null): string {
  if (!content) return "No resume attached.";
  const exp = content.experience
    .slice(0, 3)
    .map(
      (e) =>
        `${e.role} at ${e.company} (${e.startDate}-${e.endDate}): ${e.bullets
          .slice(0, 3)
          .map((b) => b.text)
          .join("; ")}`
    )
    .join("\n");
  const skills = content.skills
    .map((s) => `${s.category}: ${s.items.join(", ")}`)
    .join(" | ");
  return `Title: ${content.header.title}\nSummary: ${content.summary}\nExperience:\n${exp}\nSkills: ${skills}`;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      sessionId?: string;
      action?: "start" | "answer" | "finish";
      candidateAnswer?: string;
      speechMetrics?: SpeechMetrics;
    };

    const sessionId = body.sessionId ?? "";
    const action = body.action;

    if (!sessionId || !action) {
      return NextResponse.json(
        { error: "sessionId and action are required." },
        { status: 400 }
      );
    }

    const sessionRes = await query<{
      id: string;
      job_id: string;
      tailored_resume_id: string | null;
      mode: string;
      turns: InterviewTurn[];
    }>(
      `SELECT id, job_id, tailored_resume_id, mode, turns
       FROM interview_sessions
       WHERE id = $1 AND user_id = $2
       LIMIT 1`,
      [sessionId, user.id]
    );
    const session = sessionRes.rows[0];
    if (!session) {
      return NextResponse.json(
        { error: "Interview session not found." },
        { status: 404 }
      );
    }

    const jobRes = await query<{
      company: string;
      role: string;
      jd_text: string;
    }>(
      "SELECT company, role, jd_text FROM job_applications WHERE id = $1 AND user_id = $2 LIMIT 1",
      [session.job_id, user.id]
    );
    const job = jobRes.rows[0];
    if (!job) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }

    let resumeContent: ResumeContent | null = null;
    if (session.tailored_resume_id) {
      const trRes = await query<{ content: ResumeContent }>(
        "SELECT content FROM tailored_resumes WHERE id = $1 AND user_id = $2 LIMIT 1",
        [session.tailored_resume_id, user.id]
      );
      resumeContent = trRes.rows[0]?.content ?? null;
    } else {
      const baseRes = await query<{ content: ResumeContent }>(
        "SELECT content FROM base_resumes WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 1",
        [user.id]
      );
      resumeContent = baseRes.rows[0]?.content ?? null;
    }

    const resumeContext = summarizeResumeForPrompt(resumeContent);
    const turns: InterviewTurn[] = Array.isArray(session.turns)
      ? [...session.turns]
      : [];

    if (action === "start") {
      const systemPrompt = `You are a senior technical interviewer at ${job.company} interviewing a candidate for ${job.role}. Interview mode: ${session.mode}.
Return STRICT JSON ONLY with keys:
{
  "question": "string (specific, realistic opening question referencing the JD or candidate's resume)",
  "questionCategory": "string (e.g. Behavioral, Technical Deep-Dive, System Design, Architecture)"
}`;

      const userPrompt = `Job Description:\n${job.jd_text || "Not provided"}\n\nCandidate Resume:\n${resumeContext}\n\nGenerate the opening interview question.`;

      const raw = await callLLM(systemPrompt, userPrompt);
      const parsed = extractJsonObject<{
        question: string;
        questionCategory: string;
      }>(raw);

      const firstTurn: InterviewTurn = {
        id: generateId("turn"),
        question:
          parsed.question ||
          `Tell me about a project from your resume that best prepares you for ${job.role} at ${job.company}.`,
        questionCategory: parsed.questionCategory || session.mode,
        createdAt: new Date().toISOString(),
      };

      const updatedTurns = [firstTurn];
      await query(
        "UPDATE interview_sessions SET turns = $1::jsonb, updated_at = NOW() WHERE id = $2 AND user_id = $3",
        [JSON.stringify(updatedTurns), sessionId, user.id]
      );

      return NextResponse.json({ turn: firstTurn });
    }

    if (action === "answer") {
      const answer = body.candidateAnswer?.trim() ?? "";
      if (!answer) {
        return NextResponse.json(
          { error: "candidateAnswer is required." },
          { status: 400 }
        );
      }
      if (turns.length === 0) {
        return NextResponse.json(
          { error: "No active question to answer." },
          { status: 400 }
        );
      }

      const lastTurn = turns[turns.length - 1];
      const historySummary = turns
        .slice(0, -1)
        .map(
          (t, i) =>
            `Q${i + 1}: ${t.question}\nA${i + 1}: ${t.candidateAnswer ?? ""}`
        )
        .join("\n\n");

      const speechNote = body.speechMetrics
        ? `\nSpeech Delivery Metrics (measured from audio): \n - Speaking Pace: ${ body.speechMetrics.wpm } WPM\n - Long Pauses(>= 1.2s): ${ body.speechMetrics.pauseCount } (longest: ${ body.speechMetrics.longestPauseSec }s) \n - Filler Words(${ body.speechMetrics.fillerCount }): ${ JSON.stringify(body.speechMetrics.fillerWords) } `
        : "";

      const systemPrompt = `You are a senior interviewer & communication coach at ${ job.company } for ${ job.role }(mode: ${ session.mode }).
Evaluate the candidate's latest answer on BOTH content and English grammar/clarity, provide an ideal rewritten version of their answer ("idealAnswer"), and ask the next contextual follow-up question.
Return STRICT JSON ONLY:
      {
        "evaluation": {
          "score": number(integer 1 to 10),
            "strengths": ["string", ...],
              "gaps": ["string", ...],
          "grammarIssues": ["string (specific grammar/phrasing fix, or empty array if clean)"],
            "improvementHint": "string (concrete tip to make this answer stronger)",
              "idealAnswer": "string (a concise, polished STAR/structured version of how the candidate should deliver this answer)"
        },
        "nextQuestion": "string",
          "questionCategory": "string"
      } `;

      const userPrompt = `Job Description: \n${ job.jd_text || "Not provided" } \n\nCandidate Resume: \n${ resumeContext } \n\nPrevious Turns: \n${ historySummary || "None" } \n\nCurrent Question: \n${ lastTurn.question } \n\nCandidate Answer: \n${ answer }${ speechNote } `;

      const raw = await callLLM(systemPrompt, userPrompt);
      const parsed = extractJsonObject<{
        evaluation: AnswerEvaluation;
        nextQuestion: string;
        questionCategory: string;
      }>(raw);

      const evaluation: AnswerEvaluation = {
        score: Math.max(1, Math.min(10, Math.round(parsed.evaluation?.score ?? 7))),
        strengths: Array.isArray(parsed.evaluation?.strengths)
          ? parsed.evaluation.strengths
          : ["Clear communication"],
        gaps: Array.isArray(parsed.evaluation?.gaps)
          ? parsed.evaluation.gaps
          : [],
        grammarIssues: Array.isArray(parsed.evaluation?.grammarIssues)
          ? parsed.evaluation.grammarIssues
          : [],
        improvementHint:
          parsed.evaluation?.improvementHint ||
          "Include concrete metrics and trade-offs.",
        idealAnswer: parsed.evaluation?.idealAnswer || undefined,
        speechMetrics: body.speechMetrics,
      };

      turns[turns.length - 1] = {
        ...lastTurn,
        candidateAnswer: answer,
        evaluation,
      };

      const nextTurn: InterviewTurn = {
        id: generateId("turn"),
        question:
          parsed.nextQuestion ||
          "Can you walk through a challenging technical trade-off you made recently?",
        questionCategory: parsed.questionCategory || session.mode,
        createdAt: new Date().toISOString(),
      };

      const updatedTurns = [...turns, nextTurn];
      await query(
        "UPDATE interview_sessions SET turns = $1::jsonb, updated_at = NOW() WHERE id = $2 AND user_id = $3",
        [JSON.stringify(updatedTurns), sessionId, user.id]
      );

      return NextResponse.json({ evaluation, nextTurn });
    }

    if (action === "finish") {
      const transcript = turns
        .filter((t) => t.candidateAnswer)
        .map(
          (t, i) =>
            `Q${ i + 1 } (${ t.questionCategory }): ${ t.question } \nAnswer: ${ t.candidateAnswer } \nScore: ${ t.evaluation?.score ?? "N/A" }/10`
        )
        .join("\n\n");

      const systemPrompt = `You are a hiring committee bar-raiser at ${job.company} reviewing a mock interview for ${job.role}.
Return STRICT JSON ONLY:
{
  "overallScore": number (integer 1 to 100),
  "readinessVerdict": "string (e.g. Strong Hire, Hire, Leaning Hire, Needs More Practice)",
  "topStrengths": ["string", ...],
  "priorityImprovements": ["string", ...],
  "recommendedTopics": ["string", ...]
}`;

      const userPrompt = `Interview Transcript:\n${transcript || "Candidate ended early."}\n\nJob Description:\n${job.jd_text || "Not provided"}`;

      const raw = await callLLM(systemPrompt, userPrompt);
      const parsed = extractJsonObject<InterviewScorecard>(raw);

      const scorecard: InterviewScorecard = {
        overallScore: Math.max(
          1,
          Math.min(100, Math.round(parsed.overallScore ?? 72))
        ),
        readinessVerdict: parsed.readinessVerdict || "Leaning Hire",
        topStrengths: Array.isArray(parsed.topStrengths)
          ? parsed.topStrengths
          : ["Structured problem-solving"],
        priorityImprovements: Array.isArray(parsed.priorityImprovements)
          ? parsed.priorityImprovements
          : ["Quantify impact more explicitly"],
        recommendedTopics: Array.isArray(parsed.recommendedTopics)
          ? parsed.recommendedTopics
          : ["System design trade-offs"],
      };

      await query(
        "UPDATE interview_sessions SET scorecard = $1::jsonb, updated_at = NOW() WHERE id = $2 AND user_id = $3",
        [JSON.stringify(scorecard), sessionId, user.id]
      );

      return NextResponse.json({ scorecard });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    console.error("POST /api/interview error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to process interview turn.";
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
          ? "Could not connect to local Ollama (http://localhost:11434). Start Ollama or set LLM_PROVIDER=gemini in .env."
          : message,
      },
      { status: isConnection ? 503 : 500 }
    );
  }
}

