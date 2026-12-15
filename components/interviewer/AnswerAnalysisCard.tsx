"use client";

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Gauge,
  Lightbulb,
  MessageSquareQuote,
  Sparkles,
  SpellCheck,
} from "lucide-react";
import { AnswerEvaluation } from "@/types/job-os";

export function AnswerAnalysisCard({
  evaluation,
}: {
  evaluation: AnswerEvaluation;
}) {
  const scoreColor =
    evaluation.score >= 8
      ? "text-emerald-300 border-emerald-500/40 bg-emerald-500/10"
      : evaluation.score >= 6
        ? "text-amber-300 border-amber-500/40 bg-amber-500/10"
        : "text-rose-300 border-rose-500/40 bg-rose-500/10";

  const metrics = evaluation.speechMetrics;
  const fillerEntries = metrics
    ? Object.entries(metrics.fillerWords).filter(([, count]) => count > 0)
    : [];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-200 uppercase tracking-wider text-[11px]">
          AI Answer &amp; Delivery Evaluation
        </span>
        <span
          className={`rounded-full border px-2.5 py-0.5 font-mono font-bold ${scoreColor}`}
        >
          {evaluation.score} / 10
        </span>
      </div>

      {/* Speech Delivery Metrics (when recorded via Voice Analyzer) */}
      {metrics && (
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-2">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-slate-950 p-2">
              <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                <Gauge className="h-3 w-3 text-indigo-400" />
                Pace
              </p>
              <p className="font-mono font-bold text-slate-100 mt-0.5">
                {metrics.wpm} WPM
              </p>
            </div>
            <div className="rounded-md bg-slate-950 p-2">
              <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                <Clock className="h-3 w-3 text-amber-400" />
                Pauses (&ge;1.2s)
              </p>
              <p className="font-mono font-bold text-slate-100 mt-0.5">
                {metrics.pauseCount}{" "}
                <span className="text-[10px] font-normal text-slate-400">
                  (max {metrics.longestPauseSec}s)
                </span>
              </p>
            </div>
            <div className="rounded-md bg-slate-950 p-2">
              <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                <MessageSquareQuote className="h-3 w-3 text-rose-400" />
                Fillers
              </p>
              <p className="font-mono font-bold text-slate-100 mt-0.5">
                {metrics.fillerCount}
              </p>
            </div>
          </div>

          {fillerEntries.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-slate-400">Detected:</span>
              {fillerEntries.map(([word, count]) => (
                <span
                  key={word}
                  className="rounded border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[10px] text-rose-200"
                >
                  &ldquo;{word}&rdquo; ×{count}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {evaluation.strengths.length > 0 && (
        <div>
          <p className="font-medium text-emerald-300 flex items-center gap-1.5 mb-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Strengths
          </p>
          <ul className="list-disc pl-5 space-y-0.5 text-slate-300">
            {evaluation.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      {evaluation.gaps.length > 0 && (
        <div>
          <p className="font-medium text-amber-300 flex items-center gap-1.5 mb-1">
            <AlertCircle className="h-3.5 w-3.5" />
            Gaps to Address
          </p>
          <ul className="list-disc pl-5 space-y-0.5 text-slate-300">
            {evaluation.gaps.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </div>
      )}

      {evaluation.grammarIssues && evaluation.grammarIssues.length > 0 && (
        <div>
          <p className="font-medium text-sky-300 flex items-center gap-1.5 mb-1">
            <SpellCheck className="h-3.5 w-3.5" />
            Grammar &amp; Phrasing Fixes
          </p>
          <ul className="list-disc pl-5 space-y-0.5 text-slate-300">
            {evaluation.grammarIssues.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </div>
      )}

      {evaluation.improvementHint && (
        <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-2.5 text-indigo-200 flex items-start gap-2">
          <Lightbulb className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
          <span>{evaluation.improvementHint}</span>
        </div>
      )}

      {evaluation.idealAnswer && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-1">
          <p className="font-semibold text-emerald-300 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            Ideal Answer (How You Should Say It)
          </p>
          <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">
            {evaluation.idealAnswer}
          </p>
        </div>
      )}
    </div>
  );
}
