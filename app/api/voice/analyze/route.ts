import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const audio = formData.get("audio");
    if (!audio || !(audio instanceof Blob)) {
      return NextResponse.json(
        { error: "Audio file is required." },
        { status: 400 }
      );
    }

    const analyzerUrl =
      process.env.VOICE_ANALYZER_URL || "http://localhost:8000";

    const forwardForm = new FormData();
    forwardForm.append("audio", audio, "answer.webm");

    const res = await fetch(`${analyzerUrl}/analyze`, {
      method: "POST",
      body: forwardForm,
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json(
        { error: `Voice analyzer error (${res.status}): ${text}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    const causeCode =
      err instanceof Error &&
      typeof (err as { cause?: { code?: string } }).cause?.code === "string"
        ? (err as { cause?: { code?: string } }).cause?.code
        : "";
    const isConnRefused =
      causeCode === "ECONNREFUSED" ||
      (err instanceof Error && err.message.includes("fetch failed"));

    return NextResponse.json(
      {
        error: isConnRefused
          ? "Local Python Voice Analyzer is not running on port 8000. Start it from services/voice_analyzer."
          : "Failed to analyze voice recording.",
      },
      { status: isConnRefused ? 503 : 500 }
    );
  }
}

