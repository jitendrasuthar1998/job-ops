"use client";

import { useState } from "react";
import { Loader2, Sparkles, X } from "lucide-react";
import { ResumeContent } from "@/types/job-os";

interface AiImportModalProps {
  linkedJobJd?: string;
  onClose: () => void;
  onApplyParsedContent: (parsed: ResumeContent) => Promise<void>;
}

export function AiImportModal({
  linkedJobJd,
  onClose,
  onApplyParsedContent,
}: AiImportModalProps) {
  const [rawText, setRawText] = useState("");
  const [tailorToJd, setTailorToJd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (rawText.trim().length < 30) {
      setError("Please paste at least 30 characters of resume text.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/resumes/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText,
          targetJobJd: tailorToJd ? linkedJobJd : undefined,
        }),
      });

      const data = (await res.json()) as {
        content?: ResumeContent;
        error?: string;
      };
      if (!res.ok || !data.content) {
        setError(data.error || "Failed to parse resume.");
        setLoading(false);
        return;
      }

      await onApplyParsedContent(data.content);
      onClose();
    } catch {
      setError("Network error while parsing resume.");
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <div>
              <h2 className="text-base font-semibold text-white">
                AI Resume Import &amp; Auto-Fill
              </h2>
              <p className="text-[11px] text-slate-400">
                Paste any resume text — AI fills your current template without
                changing your selected design.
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

        <form
          onSubmit={handleImport}
          className="p-6 space-y-4 overflow-y-auto flex-1"
        >
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Paste Resume Content (from PDF, LinkedIn, Word, or plain text) *
            </label>
            <textarea
              rows={12}
              required
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste your entire resume text here..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {linkedJobJd && (
            <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={tailorToJd}
                onChange={(e) => setTailorToJd(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-indigo-600"
              />
              <span>
                Also lightly tailor wording &amp; keywords for the linked Job
                Description
              </span>
            </label>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || rawText.trim().length < 30}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Parsing &amp; Filling...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Auto-Fill Current Template
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

