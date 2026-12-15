"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Award,
  Loader2,
  MessageSquareCode,
  Mic,
  MicOff,
  Play,
  Send,
  Trash2,
} from "lucide-react";
import { AnswerAnalysisCard } from "@/components/interviewer/AnswerAnalysisCard";
import { ScorecardModal } from "@/components/interviewer/ScorecardModal";
import { cn, formatShortDate } from "@/lib/utils";
import { useJobOSStore } from "@/store/useJobOSStore";
import {
  AnswerEvaluation,
  InterviewMode,
  InterviewScorecard,
  InterviewTurn,
  SpeechMetrics,
} from "@/types/job-os";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const MODES: Array<{ value: InterviewMode; label: string }> = [
  { value: "mixed", label: "Mixed (Behavioral + Tech)" },
  { value: "behavioral", label: "Behavioral (STAR)" },
  { value: "technical", label: "Technical Deep-Dive" },
  { value: "system_design", label: "System Design" },
];

const FILLER_PATTERNS = [
  "um",
  "uh",
  "ah",
  "er",
  "like",
  "basically",
  "actually",
  "literally",
  "you know",
  "kind of",
  "sort of",
];

function computeFillers(text: string): {
  fillerCount: number;
  fillerWords: Record<string, number>;
} {
  const lower = text.toLowerCase();
  const fillerWords: Record<string, number> = {};
  let fillerCount = 0;

  for (const phrase of FILLER_PATTERNS) {
    const regex = new RegExp(`\\b${phrase}\\b`, "g");
    const matches = lower.match(regex);
    if (matches && matches.length > 0) {
      fillerWords[phrase] = matches.length;
      fillerCount += matches.length;
    }
  }
  return { fillerCount, fillerWords };
}

function InterviewerContent() {
  const searchParams = useSearchParams();
  const initialJobIdParam = searchParams.get("jobId");

  const jobs = useJobOSStore((s) => s.jobs);
  const jobOrder = useJobOSStore((s) => s.jobOrder);
  const tailoredResumes = useJobOSStore((s) => s.tailoredResumes);
  const tailoredResumeOrder = useJobOSStore((s) => s.tailoredResumeOrder);
  const interviewSessions = useJobOSStore((s) => s.interviewSessions);
  const interviewSessionOrder = useJobOSStore((s) => s.interviewSessionOrder);

  const createInterviewSession = useJobOSStore(
    (s) => s.createInterviewSession
  );
  const appendInterviewTurn = useJobOSStore((s) => s.appendInterviewTurn);
  const updateLastInterviewTurn = useJobOSStore(
    (s) => s.updateLastInterviewTurn
  );
  const setInterviewScorecard = useJobOSStore((s) => s.setInterviewScorecard);
  const deleteInterviewSession = useJobOSStore(
    (s) => s.deleteInterviewSession
  );

  const jobList = useMemo(
    () => jobOrder.map((id) => jobs[id]).filter(Boolean),
    [jobOrder, jobs]
  );

  const [selectedJobId, setSelectedJobId] = useState(
    initialJobIdParam && jobs[initialJobIdParam]
      ? initialJobIdParam
      : jobList[0]?.id ?? ""
  );
  const [mode, setMode] = useState<InterviewMode>("mixed");
  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    interviewSessionOrder[0] ?? null
  );
  const [answerText, setAnswerText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [pendingSpeechMetrics, setPendingSpeechMetrics] =
    useState<SpeechMetrics | null>(null);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showScorecardModal, setShowScorecardModal] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const isRecordingRef = useRef(false);
  const baseTextBeforeMicRef = useRef("");
  const finalTranscriptRef = useRef("");
  const startTimeRef = useRef<number>(0);

  // Web Audio API real-time pause tracking
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSoundTimeRef = useRef<number>(0);
  const inSilenceRef = useRef(false);
  const pauseCountRef = useRef(0);
  const longestPauseRef = useRef(0);

  const matchingTailoredResumes = useMemo(
    () =>
      tailoredResumeOrder
        .map((id) => tailoredResumes[id])
        .filter((r) => r && r.jobId === selectedJobId),
    [tailoredResumeOrder, tailoredResumes, selectedJobId]
  );

  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const effectiveResumeId =
    selectedResumeId || matchingTailoredResumes[0]?.id || null;

  const activeSession = activeSessionId
    ? interviewSessions[activeSessionId] ?? null
    : null;
  const activeJob = activeSession ? jobs[activeSession.jobId] ?? null : null;

  const speechSupported =
    typeof window !== "undefined" &&
    Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    );

  function cleanupAudioMonitor() {
    if (silenceTimerRef.current) {
      clearInterval(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      isRecordingRef.current = false;
      recognitionRef.current?.stop();
      cleanupAudioMonitor();
    };
  }, []);

  function finalizeMetrics(fullText: string) {
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000)
    );
    const words = fullText.trim().split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const wpm =
      durationSeconds >= 2 && wordCount > 0
        ? Math.round((wordCount / durationSeconds) * 60)
        : 0;
    const { fillerCount, fillerWords } = computeFillers(fullText);

    setPendingSpeechMetrics({
      durationSeconds,
      wordCount,
      wpm,
      pauseCount: pauseCountRef.current,
      longestPauseSec: Number(longestPauseRef.current.toFixed(1)),
      fillerCount,
      fillerWords,
    });
  }

  function stopLiveVoice() {
    isRecordingRef.current = false;
    setRecording(false);
    setInterimText("");
    recognitionRef.current?.stop();
    cleanupAudioMonitor();
    const combined = [
      baseTextBeforeMicRef.current,
      finalTranscriptRef.current,
    ]
      .filter(Boolean)
      .join(" ")
      .trim();
    setAnswerText(combined);
    finalizeMetrics(combined);
  }

  async function toggleRecording() {
    if (recording) {
      stopLiveVoice();
      return;
    }

    setErrorMsg(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg(
        "Live speech recognition is not supported in this browser. Please use Chrome or Edge."
      );
      return;
    }

    baseTextBeforeMicRef.current = answerText.trim();
    finalTranscriptRef.current = "";
    startTimeRef.current = Date.now();
    lastSoundTimeRef.current = Date.now();
    inSilenceRef.current = false;
    pauseCountRef.current = 0;
    longestPauseRef.current = 0;

    // 1. Start instant Web Speech API live transcription
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onresult = (event) => {
      let finals = "";
      let interim = "";
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res[0]?.transcript ?? "";
        if (res.isFinal) {
          finals += txt + " ";
        } else {
          interim += txt;
        }
      }
      finalTranscriptRef.current = finals.trim();
      setInterimText(interim.trim());

      const liveFull = [baseTextBeforeMicRef.current, finals.trim()]
        .filter(Boolean)
        .join(" ")
        .trim();
      setAnswerText(liveFull);
      finalizeMetrics(
        [liveFull, interim.trim()].filter(Boolean).join(" ").trim()
      );
    };

    rec.onerror = (ev) => {
      if (ev.error === "not-allowed") {
        setErrorMsg("Microphone permission denied.");
        stopLiveVoice();
      }
    };

    rec.onend = () => {
      // Chrome stops continuous recognition after short silence; auto-restart while user is recording
      if (isRecordingRef.current) {
        baseTextBeforeMicRef.current = [
          baseTextBeforeMicRef.current,
          finalTranscriptRef.current,
        ]
          .filter(Boolean)
          .join(" ")
          .trim();
        finalTranscriptRef.current = "";
        try {
          rec.start();
        } catch {
          // ignore if already started
        }
      }
    };

    recognitionRef.current = rec;
    isRecordingRef.current = true;
    setRecording(true);
    rec.start();

    // 2. Start lightweight Web Audio API silence/pause detector (zero server lag)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      silenceTimerRef.current = setInterval(() => {
        analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / data.length);
        const now = Date.now();

        if (rms > 0.02) {
          if (inSilenceRef.current) {
            const gapSec = (now - lastSoundTimeRef.current) / 1000;
            if (gapSec >= 1.2) {
              pauseCountRef.current += 1;
              if (gapSec > longestPauseRef.current) {
                longestPauseRef.current = gapSec;
              }
            }
            inSilenceRef.current = false;
          }
          lastSoundTimeRef.current = now;
        } else {
          const gapSec = (now - lastSoundTimeRef.current) / 1000;
          if (gapSec >= 1.2) {
            inSilenceRef.current = true;
            if (gapSec > longestPauseRef.current) {
              longestPauseRef.current = gapSec;
            }
          }
        }
      }, 150);
    } catch {
      // If AudioContext fails, speech recognition still works
    }
  }

  async function handleStartSession() {
    if (!selectedJobId) return;
    setErrorMsg(null);
    setBusy(true);

    try {
      const sessionId = await createInterviewSession(
        selectedJobId,
        effectiveResumeId,
        mode
      );
      if (!sessionId) {
        setErrorMsg("Failed to create interview session.");
        setBusy(false);
        return;
      }

      setActiveSessionId(sessionId);
      setPendingSpeechMetrics(null);

      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, action: "start" }),
      });

      const data = (await res.json()) as {
        turn?: InterviewTurn;
        error?: string;
      };
      if (!res.ok || !data.turn) {
        setErrorMsg(data.error || "Failed to generate opening question.");
        setBusy(false);
        return;
      }

      appendInterviewTurn(sessionId, data.turn);
    } catch {
      setErrorMsg("Network error starting interview.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitAnswer(e: React.FormEvent) {
    e.preventDefault();
    const combinedLive = [answerText, interimText]
      .filter(Boolean)
      .join(" ")
      .trim();
    if (!activeSession || !combinedLive || busy) return;

    if (recording) {
      stopLiveVoice();
    }

    setErrorMsg(null);
    setBusy(true);
    const metricsToSend = pendingSpeechMetrics ?? undefined;

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSession.id,
          action: "answer",
          candidateAnswer: combinedLive,
          speechMetrics: metricsToSend,
        }),
      });

      const data = (await res.json()) as {
        evaluation?: AnswerEvaluation;
        nextTurn?: InterviewTurn;
        error?: string;
      };
      if (!res.ok || !data.evaluation || !data.nextTurn) {
        setErrorMsg(data.error || "Failed to evaluate answer.");
        setBusy(false);
        return;
      }

      updateLastInterviewTurn(activeSession.id, {
        candidateAnswer: combinedLive,
        evaluation: data.evaluation,
      });
      appendInterviewTurn(activeSession.id, data.nextTurn);
      setAnswerText("");
      setInterimText("");
      setPendingSpeechMetrics(null);
    } catch {
      setErrorMsg("Network error submitting answer.");
    } finally {
      setBusy(false);
    }
  }

  async function handleFinishInterview() {
    if (!activeSession || busy) return;
    setErrorMsg(null);
    setBusy(true);

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSession.id,
          action: "finish",
        }),
      });

      const data = (await res.json()) as {
        scorecard?: InterviewScorecard;
        error?: string;
      };
      if (!res.ok || !data.scorecard) {
        setErrorMsg(data.error || "Failed to generate scorecard.");
        setBusy(false);
        return;
      }

      setInterviewScorecard(activeSession.id, data.scorecard);
      setShowScorecardModal(true);
    } catch {
      setErrorMsg("Network error generating scorecard.");
    } finally {
      setBusy(false);
    }
  }

  const displayAnswer = interimText
    ? `${answerText}${answerText ? " " : ""}${interimText}`
    : answerText;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          AI Mock Interviewer
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Instant live speech-to-text, real-time pause &amp; filler tracking,
          grammar fixes, and ideal-answer coaching.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Config & History Panel */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-white">
              New Interview Session
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Target Job
              </label>
              <select
                value={selectedJobId}
                onChange={(e) => {
                  setSelectedJobId(e.target.value);
                  setSelectedResumeId("");
                }}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {jobList.length === 0 ? (
                  <option value="">No jobs yet — add one in CRM</option>
                ) : (
                  jobList.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.company} — {j.role}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Tailored Resume Context
              </label>
              <select
                value={effectiveResumeId ?? ""}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {matchingTailoredResumes.length === 0 ? (
                  <option value="">Latest Master Resume (fallback)</option>
                ) : (
                  matchingTailoredResumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.atsScore}% ATS)
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Interview Mode
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as InterviewMode)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={busy || !selectedJobId}
              onClick={() => void handleStartSession()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-4 py-2.5 text-xs font-semibold text-white transition-colors"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Start New Interview
            </button>
          </div>

          {/* Past Sessions */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">
              Past Sessions ({interviewSessionOrder.length})
            </h2>
            {interviewSessionOrder.length === 0 ? (
              <p className="text-xs text-slate-500">
                No sessions yet. Start your first mock interview above.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {interviewSessionOrder.map((sid) => {
                  const s = interviewSessions[sid];
                  if (!s) return null;
                  const j = jobs[s.jobId];
                  const isActive = sid === activeSessionId;

                  return (
                    <div
                      key={sid}
                      onClick={() => setActiveSessionId(sid)}
                      className={cn(
                        "rounded-lg border p-3 cursor-pointer flex items-center justify-between gap-2 transition-colors",
                        isActive
                          ? "border-indigo-500/60 bg-indigo-500/10"
                          : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-100 truncate">
                          {j ? `${j.company} — ${j.role}` : "Interview Session"}
                        </p>
                        <p className="text-[11px] text-slate-400 capitalize">
                          {s.mode.replace("_", " ")} ·{" "}
                          {formatShortDate(s.createdAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (activeSessionId === sid) setActiveSessionId(null);
                          void deleteInterviewSession(sid);
                        }}
                        className="p-1 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Main Interview Chat Panel */}
        <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-slate-900/60 flex flex-col min-h-[560px]">
          {!activeSession ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-2">
              <MessageSquareCode className="h-10 w-10 text-indigo-400/70" />
              <p className="text-sm font-medium text-slate-200">
                Select a job and click &ldquo;Start New Interview&rdquo;
              </p>
              <p className="text-xs max-w-md">
                Click the mic and start speaking — your exact words appear
                instantly in real time, with zero waiting.
              </p>
            </div>
          ) : (
            <>
              {/* Session Header */}
              <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {activeJob
                      ? `${activeJob.company} — ${activeJob.role}`
                      : "Mock Interview"}
                  </p>
                  <p className="text-xs text-slate-400 capitalize">
                    Mode: {activeSession.mode.replace("_", " ")} ·{" "}
                    {activeSession.turns.length} question
                    {activeSession.turns.length === 1 ? "" : "s"}
                  </p>
                </div>

                {activeSession.scorecard ? (
                  <button
                    type="button"
                    onClick={() => setShowScorecardModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Award className="h-3.5 w-3.5" />
                    View Scorecard ({activeSession.scorecard.overallScore}%)
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={
                      busy ||
                      !activeSession.turns.some((t) => Boolean(t.candidateAnswer))
                    }
                    onClick={() => void handleFinishInterview()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-amber-300"
                  >
                    <Award className="h-3.5 w-3.5" />
                    Finish &amp; Scorecard
                  </button>
                )}
              </div>

              {errorMsg && (
                <div className="mx-5 mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  {errorMsg}
                </div>
              )}

              {/* Turns Feed */}
              <div className="flex-1 p-5 space-y-5 overflow-y-auto">
                {activeSession.turns.map((turn, idx) => (
                  <div key={turn.id} className="space-y-3">
                    <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                        Question {idx + 1} · {turn.questionCategory}
                      </span>
                      <p className="text-sm text-slate-100 mt-1 leading-relaxed">
                        {turn.question}
                      </p>
                    </div>

                    {turn.candidateAnswer && (
                      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 ml-6">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Your Answer
                        </span>
                        <p className="text-xs text-slate-200 mt-1 leading-relaxed whitespace-pre-wrap">
                          {turn.candidateAnswer}
                        </p>
                      </div>
                    )}

                    {turn.evaluation && (
                      <div className="ml-6">
                        <AnswerAnalysisCard evaluation={turn.evaluation} />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Answer Input */}
              {!activeSession.scorecard && activeSession.turns.length > 0 && (
                <div className="border-t border-slate-800 bg-slate-950/60">
                  {(recording || pendingSpeechMetrics) && (
                    <div className="px-4 pt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-emerald-300">
                      {recording && (
                        <span className="inline-flex items-center gap-1.5 text-rose-300 font-medium">
                          <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
                          Listening live...
                        </span>
                      )}
                      {pendingSpeechMetrics && (
                        <>
                          <span>
                            Pace: <strong>{pendingSpeechMetrics.wpm} WPM</strong>
                          </span>
                          <span>
                            Pauses (&ge;1.2s):{" "}
                            <strong>{pendingSpeechMetrics.pauseCount}</strong>
                          </span>
                          <span>
                            Fillers:{" "}
                            <strong>{pendingSpeechMetrics.fillerCount}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  )}

                  <form
                    onSubmit={handleSubmitAnswer}
                    className="p-4 flex items-end gap-3"
                  >
                    <textarea
                      rows={3}
                      value={displayAnswer}
                      onChange={(e) => {
                        setInterimText("");
                        setAnswerText(e.target.value);
                      }}
                      placeholder={
                        recording
                          ? "Speak now — your words will appear here live..."
                          : "Type your answer or click the mic to speak live..."
                      }
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none resize-none"
                    />

                    <div className="flex flex-col gap-2">
                      {speechSupported && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void toggleRecording()}
                          title={
                            recording
                              ? "Stop listening"
                              : "Start live voice capture"
                          }
                          className={cn(
                            "p-2.5 rounded-lg border transition-colors",
                            recording
                              ? "border-rose-500 bg-rose-500/20 text-rose-300 animate-pulse"
                              : "border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
                          )}
                        >
                          {recording ? (
                            <MicOff className="h-4 w-4" />
                          ) : (
                            <Mic className="h-4 w-4" />
                          )}
                        </button>
                      )}

                      <button
                        type="submit"
                        disabled={busy || !displayAnswer.trim()}
                        className="p-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition-colors"
                        title="Submit Answer"
                      >
                        {busy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {showScorecardModal && activeSession?.scorecard && (
        <ScorecardModal
          scorecard={activeSession.scorecard}
          company={activeJob?.company ?? "Company"}
          role={activeJob?.role ?? "Role"}
          onClose={() => setShowScorecardModal(false)}
        />
      )}
    </div>
  );
}

export default function InterviewerPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-400">
          Loading AI Mock Interviewer...
        </div>
      }
    >
      <InterviewerContent />
    </Suspense>
  );
}
