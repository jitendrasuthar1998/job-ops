"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { ResumeContent } from "@/types/job-os";

interface TailorPreviewResult {
  tailoredContent: ResumeContent;
  beforeScore: number;
  afterScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  changesSummary: string[];
}

interface AiTailorModalProps {
  currentContent: ResumeContent;
  initialJdText?: string;
  jobLabel?: string;
  onClose: () => void;
  onApplyTailored: (nextContent: ResumeContent) => Promise<void>;
}

export function AiTailorModal({
  currentContent,
  initialJdText = "",
  jobLabel,
  onClose,
  onApplyTailored,
}: AiTailorModalProps) {
  const [jdText, setJdText] = useState(initialJdText);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TailorPreviewResult | null>(null);

  async function handleRunTailor(e: React.FormEvent) {
    e.preventDefault();
    if (jdText.trim().length < 20) {
      setError("Please provide a Job Description (at least 20 characters).");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/resumes/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: currentContent, jdText }),
      });

      const data = (await res.json()) as TailorPreviewResult & {
        error?: string;
      };
      if (!res.ok || !data.tailoredContent) {
        setError(data.error || "Failed to tailor resume.");
        setLoading(false);
        return;
      }

      setResult(data);
    } catch {
      setError("Network error while tailoring resume.");
    } finally {
      setLoading(false);
    }
  }

  async function handleApply() {
    if (!result) return;
    setApplying(true);
    await onApplyTailored(result.tailoredContent);
    setApplying(false);
    onClose();
  }

  const delta = result ? result.afterScore - result.beforeScore : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-indigo-400" />
            <div>
              <h2 className="text-base font-semibold text-white">
                AI Surgical Resume Tailor
              </h2>
              <p className="text-[11px] text-slate-400">
                {jobLabel
                  ? `Tailoring for ${jobLabel} — edits only what's needed`
                  : "Updates only relevant summary, bullets & skills; keeps your core data intact"}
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

        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          {!result ? (
            <form onSubmit={handleRunTailor} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Target Job Description *
                </label>
                <textarea
                  rows={8}
                  required
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder="Paste the Job Description here..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || jdText.trim().length < 20}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Analyzing &amp; Tailoring...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Generate Tailored Edits
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Before -> After ATS Score */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    ATS Match Score
                  </p>
                  <div className="mt-1 flex items-center gap-3 font-mono">
                    <span className="text-lg text-slate-400">
                      {result.beforeScore}%
                    </span>
                    <ArrowRight className="h-4 w-4 text-indigo-400" />
                    <span className="text-2xl font-bold text-emerald-400">
                      {result.afterScore}%
                    </span>
                    {delta > 0 && (
                      <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                        +{delta}%
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right text-xs text-slate-400">
                  <p>{result.matchedKeywords.length} matched keywords</p>
                  <p>{result.missingKeywords.length} remaining</p>
                </div>
              </div>

              {/* Surgical Changes Summary */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
                <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Targeted Changes Made ({result.changesSummary.length})
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
                  {result.changesSummary.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={applying}
                  onClick={() => void handleApply()}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
                >
                  {applying ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Apply Changes &amp; Save
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

