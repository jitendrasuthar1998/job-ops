"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Target,
} from "lucide-react";
import { AtsAnalysisResult } from "@/lib/atsAnalyzer";
import { JobApplication } from "@/types/job-os";

interface AtsSidebarProps {
  analysis: AtsAnalysisResult;
  linkedJob: JobApplication | null;
  availableJobs?: JobApplication[];
  onSelectPreviewJob?: (jobId: string) => void;
}

export function AtsSidebar({
  analysis,
  linkedJob,
  availableJobs = [],
  onSelectPreviewJob,
}: AtsSidebarProps) {
  const [showJd, setShowJd] = useState(false);

  const scoreColor =
    analysis.score >= 75
      ? "text-emerald-400"
      : analysis.score >= 50
      ? "text-amber-400"
      : "text-rose-400";

  const barColor =
    analysis.score >= 75
      ? "bg-emerald-500"
      : analysis.score >= 50
      ? "bg-amber-500"
      : "bg-rose-500";

  return (
    <aside className="w-80 shrink-0 border-l border-slate-800 bg-slate-900 p-5 overflow-y-auto space-y-5 print:hidden">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-indigo-400" />
          <h2 className="text-sm font-semibold text-white">
            Live ATS Analyzer
          </h2>
        </div>
        <span className="text-[10px] uppercase tracking-wider text-slate-400">
          Zero-API
        </span>
      </div>

      {/* Job Context */}
      {linkedJob ? (
        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
          <p className="text-[11px] text-indigo-400 font-medium">
            {linkedJob.company}
          </p>
          <p className="text-xs font-semibold text-slate-100 mt-0.5">
            {linkedJob.role}
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <label className="block text-[11px] text-slate-400">
            Preview ATS against a Job:
          </label>
          <select
            value=""
            onChange={(e) => onSelectPreviewJob?.(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="" disabled>
              Select a job to test keywords...
            </option>
            {availableJobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.company} — {j.role}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Score Card */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-slate-400">Keyword Match Score</span>
          <span className={`text-2xl font-bold font-mono ${scoreColor}`}>
            {analysis.score}%
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${barColor}`}
            style={{ width: `${analysis.score}%` }}
          />
        </div>
        <p className="text-[11px] text-slate-400">
          Matched {analysis.matchedKeywords.length} of{" "}
          {analysis.totalKeywords} extracted JD keywords.
        </p>
      </div>

      {/* Missing Keywords */}
      <div>
        <h3 className="text-xs font-semibold text-amber-300 flex items-center gap-1.5 mb-2">
          <AlertTriangle className="h-3.5 w-3.5" />
          Missing Keywords ({analysis.missingKeywords.length})
        </h3>
        {analysis.missingKeywords.length === 0 ? (
          <p className="text-xs text-slate-500">
            {analysis.totalKeywords === 0
              ? "Add a Job Description to extract keywords."
              : "All top JD keywords matched!"}
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {analysis.missingKeywords.map((kw) => (
              <span
                key={kw}
                className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-200"
              >
                {kw}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Matched Keywords */}
      <div>
        <h3 className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5 mb-2">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Matched Keywords ({analysis.matchedKeywords.length})
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {analysis.matchedKeywords.map((kw) => (
            <span
              key={kw}
              className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-200"
            >
              {kw}
            </span>
          ))}
        </div>
      </div>

      {/* Collapsible JD */}
      {linkedJob?.jdText && (
        <div className="border-t border-slate-800 pt-3">
          <button
            type="button"
            onClick={() => setShowJd((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-medium text-slate-300 hover:text-white"
          >
            <span>Job Description Reference</span>
            {showJd ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
          {showJd && (
            <div className="mt-2 rounded-lg border border-slate-800 bg-slate-950 p-3 text-[11px] leading-relaxed text-slate-400 max-h-60 overflow-y-auto whitespace-pre-wrap">
              {linkedJob.jdText}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}

