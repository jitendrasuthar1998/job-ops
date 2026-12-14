"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  Layers,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { TailorResumeModal } from "@/components/resumes/TailorResumeModal";
import { createSeedData } from "@/lib/seedData";
import { cn, formatShortDate } from "@/lib/utils";
import { useJobOSStore } from "@/store/useJobOSStore";

function ResumesHubContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tailorJobIdParam = searchParams.get("tailorJobId");

  const jobs = useJobOSStore((s) => s.jobs);
  const jobOrder = useJobOSStore((s) => s.jobOrder);
  const baseResumes = useJobOSStore((s) => s.baseResumes);
  const baseResumeOrder = useJobOSStore((s) => s.baseResumeOrder);
  const tailoredResumes = useJobOSStore((s) => s.tailoredResumes);
  const tailoredResumeOrder = useJobOSStore((s) => s.tailoredResumeOrder);
  const user = useJobOSStore((s) => s.user);

  const addBaseResume = useJobOSStore((s) => s.addBaseResume);
  const deleteBaseResume = useJobOSStore((s) => s.deleteBaseResume);
  const deleteTailoredResume = useJobOSStore((s) => s.deleteTailoredResume);
  const cloneResumeForJob = useJobOSStore((s) => s.cloneResumeForJob);

  const [tab, setTab] = useState<"tailored" | "master">(
    tailorJobIdParam ? "tailored" : "master"
  );
  const [showTailorModal, setShowTailorModal] = useState(
    Boolean(tailorJobIdParam)
  );
  const [creatingBase, setCreatingBase] = useState(false);

  const jobList = useMemo(
    () => jobOrder.map((id) => jobs[id]).filter(Boolean),
    [jobOrder, jobs]
  );
  const baseList = useMemo(
    () => baseResumeOrder.map((id) => baseResumes[id]).filter(Boolean),
    [baseResumeOrder, baseResumes]
  );
  const tailoredList = useMemo(
    () => tailoredResumeOrder.map((id) => tailoredResumes[id]).filter(Boolean),
    [tailoredResumeOrder, tailoredResumes]
  );

  async function handleCreateMaster() {
    setCreatingBase(true);
    const seed = createSeedData();
    const template = seed.baseResumes[seed.baseResumeOrder[0]].content;
    const newId = await addBaseResume(
      `Master Resume (${baseList.length + 1})`,
      {
        ...template,
        header: {
          ...template.header,
          fullName: user?.name ?? template.header.fullName,
          email: user?.email ?? template.header.email,
        },
      }
    );
    setCreatingBase(false);
    if (newId) {
      router.push(`/resumes/${newId}`);
    }
  }

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Resume Hub
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Maintain Master Resumes and clone job-specific Tailored Resumes
            with live ATS keyword scoring.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={creatingBase}
            onClick={() => void handleCreateMaster()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Master Resume
          </button>
          <button
            type="button"
            onClick={() => setShowTailorModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            Tailor for a Job
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setTab("master")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors",
            tab === "master"
              ? "bg-indigo-600/15 text-indigo-300 border border-indigo-500/30"
              : "text-slate-400 hover:text-white"
          )}
        >
          <Layers className="h-4 w-4" />
          Master Resumes ({baseList.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("tailored")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors",
            tab === "tailored"
              ? "bg-indigo-600/15 text-indigo-300 border border-indigo-500/30"
              : "text-slate-400 hover:text-white"
          )}
        >
          <FileText className="h-4 w-4" />
          Tailored Resumes ({tailoredList.length})
        </button>
      </div>

      {/* Content */}
      {tab === "master" ? (
        baseList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-12 text-center text-sm text-slate-400">
            No Master Resumes yet. Click &ldquo;New Master Resume&rdquo; above
            to create one.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {baseList.map((resume) => (
              <div
                key={resume.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 flex flex-col justify-between gap-4 hover:border-indigo-500/40 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-white">
                      {resume.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => void deleteBaseResume(resume.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                      title="Delete master resume"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {resume.content.header.fullName} ·{" "}
                    {resume.content.experience.length} experience entries
                  </p>
                  <p className="text-[11px] text-slate-500 mt-2">
                    Updated {formatShortDate(resume.updatedAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                  <Link
                    href={`/resumes/${resume.id}`}
                    className="flex-1 text-center rounded-lg border border-slate-700 hover:border-indigo-500/50 bg-slate-950 py-2 text-xs font-semibold text-slate-200"
                  >
                    Open Editor
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowTailorModal(true)}
                    className="rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 px-3 py-2 text-xs font-semibold text-indigo-300"
                  >
                    Tailor
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : tailoredList.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-12 text-center text-sm text-slate-400">
          No Tailored Resumes yet. Click &ldquo;Tailor for a Job&rdquo; to
          clone a Master Resume for an application.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tailoredList.map((resume) => {
            const linkedJob = jobs[resume.jobId];
            return (
              <div
                key={resume.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 flex flex-col justify-between gap-4 hover:border-indigo-500/40 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-white line-clamp-2">
                      {resume.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => void deleteTailoredResume(resume.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 shrink-0"
                      title="Delete tailored resume"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {linkedJob && (
                    <p className="text-xs text-indigo-400 mt-1">
                      Linked: {linkedJob.company} ({linkedJob.status})
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-400">
                      <Target className="h-3.5 w-3.5" />
                      {resume.atsScore}% ATS
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {formatShortDate(resume.updatedAt)}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/resumes/${resume.id}`}
                  className="w-full text-center rounded-lg bg-indigo-600 hover:bg-indigo-500 py-2 text-xs font-semibold text-white transition-colors"
                >
                  Open Inline WYSIWYG Editor
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {showTailorModal && (
        <TailorResumeModal
          jobs={jobList}
          baseResumes={baseList}
          tailoredResumes={tailoredList}
          initialJobId={tailorJobIdParam}
          onClose={() => setShowTailorModal(false)}
          onClone={async (sourceId, jobId) => {
            const newId = await cloneResumeForJob(sourceId, jobId);
            setShowTailorModal(false);
            if (newId) {
              router.push(`/resumes/${newId}`);
            }
          }}
        />
      )}
    </div>
  );
}

export default function ResumesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-400">Loading Resume Hub...</div>
      }
    >
      <ResumesHubContent />
    </Suspense>
  );
}

