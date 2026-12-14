"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useReactToPrint } from "react-to-print";
import {
  ArrowLeft,
  Check,
  Loader2,
  PanelRightClose,
  PanelRightOpen,
  Printer,
} from "lucide-react";
import { AtsSidebar } from "@/components/resumes/AtsSidebar";
import { ResumeA4Canvas } from "@/components/resumes/ResumeA4Canvas";
import { analyzeResumeAgainstJD } from "@/lib/atsAnalyzer";
import { useJobOSStore } from "@/store/useJobOSStore";
import { ResumeContent } from "@/types/job-os";

export default function ResumeEditorPage() {
  const params = useParams<{ id: string }>();
  const resumeId = params.id;

  const tailoredResumes = useJobOSStore((s) => s.tailoredResumes);
  const baseResumes = useJobOSStore((s) => s.baseResumes);
  const jobs = useJobOSStore((s) => s.jobs);
  const jobOrder = useJobOSStore((s) => s.jobOrder);

  const updateTailoredResumeContent = useJobOSStore(
    (s) => s.updateTailoredResumeContent
  );
  const updateBaseResume = useJobOSStore((s) => s.updateBaseResume);
  const syncAtsScore = useJobOSStore((s) => s.syncAtsScore);

  const tailored = tailoredResumes[resumeId] ?? null;
  const base = !tailored ? baseResumes[resumeId] ?? null : null;
  const activeResume = tailored ?? base;

  const [previewJobId, setPreviewJobId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");

  const canvasRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePrint = useReactToPrint({
    contentRef: canvasRef,
    documentTitle: activeResume?.title ?? "Resume",
  });

  const linkedJob = useMemo(() => {
    if (tailored) return jobs[tailored.jobId] ?? null;
    if (previewJobId) return jobs[previewJobId] ?? null;
    return null;
  }, [tailored, jobs, previewJobId]);

  const allJobs = useMemo(
    () => jobOrder.map((id) => jobs[id]).filter(Boolean),
    [jobOrder, jobs]
  );

  const atsAnalysis = useMemo(() => {
    if (!activeResume) {
      return {
        score: 0,
        matchedKeywords: [],
        missingKeywords: [],
        totalKeywords: 0,
      };
    }
    return analyzeResumeAgainstJD(
      activeResume.content,
      linkedJob?.jdText ?? ""
    );
  }, [activeResume, linkedJob]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  if (!activeResume) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center space-y-4">
        <p className="text-slate-300 text-sm">Resume not found.</p>
        <Link
          href="/resumes"
          className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Resume Hub
        </Link>
      </div>
    );
  }

  function handleContentChange(nextContent: ResumeContent) {
    setSaveState("saving");
    const nextScore = tailored
      ? analyzeResumeAgainstJD(nextContent, linkedJob?.jdText ?? "").score
      : 0;

    if (tailored) {
      syncAtsScore(tailored.id, nextScore);
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      if (tailored) {
        await updateTailoredResumeContent(tailored.id, nextContent, nextScore);
      } else if (base) {
        await updateBaseResume(base.id, { content: nextContent });
      }
      setSaveState("saved");
    }, 650);
  }

  return (
    <div className="h-[calc(100vh-3.5rem)] lg:h-screen flex flex-col bg-slate-950">
      {/* Top Toolbar */}
      <header className="h-14 shrink-0 border-b border-slate-800 bg-slate-900/95 px-4 flex items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/resumes"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            title="Back to Resume Hub"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-white truncate">
              {activeResume.title}
            </h1>
            <p className="text-[11px] text-slate-400">
              {tailored ? "Tailored Resume" : "Master Template"} · Direct A4
              Inline Editor
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-400 mr-1">
            {saveState === "saving" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                Saving...
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Saved
              </>
            )}
          </span>

          <button
            type="button"
            onClick={() => handlePrint()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            <Printer className="h-3.5 w-3.5" />
            Export PDF
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="p-2 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800"
            title={sidebarOpen ? "Hide ATS Sidebar" : "Show ATS Sidebar"}
          >
            {sidebarOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Editor Workspace + Collapsible ATS Sidebar */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto bg-slate-900/50 p-6 lg:p-10 print:p-0 print:bg-white">
          <ResumeA4Canvas
            ref={canvasRef}
            content={activeResume.content}
            onChange={handleContentChange}
          />
        </div>

        {sidebarOpen && (
          <AtsSidebar
            analysis={atsAnalysis}
            linkedJob={linkedJob}
            availableJobs={allJobs}
            onSelectPreviewJob={(id) => setPreviewJobId(id)}
          />
        )}
      </div>
    </div>
  );
}

