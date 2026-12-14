"use client";

import { useState } from "react";
import { Loader2, Sparkles, X } from "lucide-react";
import { BaseResume, JobApplication, TailoredResume } from "@/types/job-os";

interface TailorResumeModalProps {
  jobs: JobApplication[];
  baseResumes: BaseResume[];
  tailoredResumes: TailoredResume[];
  initialJobId?: string | null;
  onClose: () => void;
  onClone: (sourceResumeId: string, jobId: string) => Promise<void>;
}

export function TailorResumeModal({
  jobs,
  baseResumes,
  tailoredResumes,
  initialJobId,
  onClose,
  onClone,
}: TailorResumeModalProps) {
  const [selectedJobId, setSelectedJobId] = useState(
    initialJobId && jobs.some((j) => j.id === initialJobId)
      ? initialJobId
      : jobs[0]?.id ?? ""
  );

  const defaultSource =
    baseResumes[0]?.id ?? tailoredResumes[0]?.id ?? "";
  const [selectedSourceId, setSelectedSourceId] = useState(defaultSource);
  const [cloning, setCloning] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedJobId || !selectedSourceId) return;
    setCloning(true);
    await onClone(selectedSourceId, selectedJobId);
    setCloning(false);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <h2 className="text-base font-semibold text-white">
              Tailor Resume for Job
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-slate-400">
            This deep-clones your chosen resume into a new job-specific copy in
            PostgreSQL and opens the live A4 WYSIWYG + ATS editor.
          </p>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Target Job Application *
            </label>
            {jobs.length === 0 ? (
              <p className="text-xs text-amber-300">
                Add a job in Job Search CRM first before tailoring a resume.
              </p>
            ) : (
              <select
                required
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.company} — {job.role}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Source Resume to Clone *
            </label>
            <select
              required
              value={selectedSourceId}
              onChange={(e) => setSelectedSourceId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {baseResumes.length > 0 && (
                <optgroup label="Master Resumes">
                  {baseResumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </optgroup>
              )}
              {tailoredResumes.length > 0 && (
                <optgroup label="Existing Tailored Resumes">
                  {tailoredResumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={cloning || !selectedJobId || !selectedSourceId}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-4 py-2 text-sm font-semibold text-white"
            >
              {cloning && <Loader2 className="h-4 w-4 animate-spin" />}
              Clone &amp; Open Editor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

