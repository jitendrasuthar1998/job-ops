"use client";

import { Award, BookOpen, CheckCircle2, TrendingUp, X } from "lucide-react";
import { InterviewScorecard } from "@/types/job-os";

export function ScorecardModal({
  scorecard,
  company,
  role,
  onClose,
}: {
  scorecard: InterviewScorecard;
  company: string;
  role: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-base font-semibold text-white">
                Interview Scorecard
              </h2>
              <p className="text-xs text-slate-400">
                {company} — {role}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto text-sm">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">Readiness Verdict</p>
              <p className="text-lg font-bold text-white mt-0.5">
                {scorecard.readinessVerdict}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Overall Score</p>
              <p className="text-3xl font-bold font-mono text-indigo-400">
                {scorecard.overallScore}%
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5 mb-2">
              <CheckCircle2 className="h-4 w-4" />
              Top Strengths
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
              {scorecard.topStrengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5 mb-2">
              <TrendingUp className="h-4 w-4" />
              Priority Improvements
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
              {scorecard.priorityImprovements.map((imp, i) => (
                <li key={i}>{imp}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5 mb-2">
              <BookOpen className="h-4 w-4" />
              Recommended Topics to Review
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {scorecard.recommendedTopics.map((topic, i) => (
                <span
                  key={i}
                  className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs text-indigo-200"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

