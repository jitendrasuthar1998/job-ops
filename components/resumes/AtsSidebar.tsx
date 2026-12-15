"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Target,
  Wand2,
} from "lucide-react";
import { AtsAnalysisResult } from "@/lib/atsAnalyzer";
import { JobApplication } from "@/types/job-os";

interface AtsSidebarProps {
  analysis: AtsAnalysisResult;
  linkedJob: JobApplication | null;
  availableJobs?: JobApplication[];
  onSelectPreviewJob?: (jobId: string) => void;
  onOpenAiTailor?: () => void;
}

export function AtsSidebar({
  analysis,
  linkedJob,
  availableJobs = [],
  onSelectPreviewJob,
  onOpenAiTailor,
}: AtsSidebarProps) {
  const [showJd, setShowJd] = useState(false);
  const [filter, setFilter] = useState<"all" | "required" | "helper">("all");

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

  const details = analysis.keywordDetails ?? [];
  const filteredDetails = details.filter((item) =>
    filter === "all" ? true : item.priority === filter
  );
  const requiredCount = details.filter((d) => d.priority === "required").length;
  const helperCount = details.filter((d) => d.priority === "helper").length;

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
          Weighted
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
          <span className="text-xs text-slate-400">ATS Match Score</span>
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
          {analysis.totalKeywords} skills ({requiredCount} required ·{" "}
          {helperCount} helper).
        </p>

        {onOpenAiTailor && (
          <button
            type="button"
            onClick={onOpenAiTailor}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-2 text-xs font-semibold text-white transition-colors"
          >
            <Wand2 className="h-3.5 w-3.5" />
            AI Tailor to JD
          </button>
        )}
      </div>

      {/* Missing Keywords */}
      <div>
        <h3 className="text-xs font-semibold text-amber-300 flex items-center gap-1.5 mb-2">
          <AlertTriangle className="h-3.5 w-3.5" />
          Missing Skills ({analysis.missingKeywords.length})
        </h3>
        {analysis.missingKeywords.length === 0 ? (
          <p className="text-xs text-slate-500">
            {analysis.totalKeywords === 0
              ? "Add a Job Description to extract skills."
              : "All detected JD skills matched!"}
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
          Matched Skills ({analysis.matchedKeywords.length})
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

      {/* Exact JD vs Resume Keyword Count Breakdown */}
      {details.length > 0 && (
        <div className="border-t border-slate-800 pt-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-200">
              Keyword Count (JD vs Resume)
            </h3>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-[11px]">
            {(
              [
                { id: "all", label: `All (${details.length})` },
                { id: "required", label: `Required (${requiredCount})` },
                { id: "helper", label: `Helper (${helperCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`flex-1 rounded-md py-1 text-center transition ${
                  filter === tab.id
                    ? "bg-indigo-600 font-medium text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 divide-y divide-slate-800/80 max-h-72 overflow-y-auto">
            {filteredDetails.map((item) => (
              <div
                key={item.keyword}
                className="px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
              >
                <div className="min-w-0 flex items-center gap-1.5">
                  <span
                    className={`shrink-0 rounded px-1 py-0.5 text-[9px] font-bold uppercase ${
                      item.priority === "required"
                        ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                        : "bg-slate-800 text-slate-400 border border-slate-700"
                    }`}
                  >
                    {item.priority === "required" ? "REQ" : "HELP"}
                  </span>
                  <span className="truncate text-slate-200 font-medium">
                    {item.keyword}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0 font-mono text-[10px]">
                  <span className="text-slate-400">JD:{item.jdCount}</span>
                  <span
                    className={
                      item.resumeCount > 0
                        ? "text-emerald-400 font-semibold"
                        : "text-rose-400 font-semibold"
                    }
                  >
                    Res:{item.resumeCount}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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
