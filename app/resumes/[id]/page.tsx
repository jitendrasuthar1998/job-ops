"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useReactToPrint } from "react-to-print";
import { ArrowLeft } from "lucide-react";
import { AiImportModal } from "@/components/resumes/AiImportModal";
import { AiTailorModal } from "@/components/resumes/AiTailorModal";
import { AtsSidebar } from "@/components/resumes/AtsSidebar";
import { EditorToolbar } from "@/components/resumes/EditorToolbar";
import { ResumeA4Canvas } from "@/components/resumes/ResumeA4Canvas";
import { analyzeResumeAgainstJD } from "@/lib/atsAnalyzer";
import { downloadResumePdf } from "@/lib/pdfExport";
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

  const [draftState, setDraftState] = useState<{
    id: string;
    content: ResumeContent;
  } | null>(null);
  const [previewJobId, setPreviewJobId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [aiImportOpen, setAiImportOpen] = useState(false);
  const [aiTailorOpen, setAiTailorOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "unsaved" | "saving">(
    "saved"
  );
  const [zoom, setZoom] = useState(100);

  const canvasRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const draftContent =
    draftState && draftState.id === resumeId
      ? draftState.content
      : activeResume?.content ?? null;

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
    if (!draftContent) {
      return {
        score: 0,
        matchedKeywords: [],
        missingKeywords: [],
        totalKeywords: 0,
        keywordDetails: [],
      };
    }
    return analyzeResumeAgainstJD(draftContent, linkedJob?.jdText ?? "");
  }, [draftContent, linkedJob]);

  const persistToDatabase = useCallback(
    async (contentToSave: ResumeContent) => {
      if (!activeResume) return;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      setSaveState("saving");
      const score = tailored
        ? analyzeResumeAgainstJD(contentToSave, linkedJob?.jdText ?? "").score
        : 0;

      if (tailored) {
        syncAtsScore(tailored.id, score);
        await updateTailoredResumeContent(tailored.id, contentToSave, score);
      } else if (base) {
        await updateBaseResume(base.id, { content: contentToSave });
      }
      setSaveState("saved");
    },
    [
      activeResume,
      tailored,
      base,
      linkedJob,
      syncAtsScore,
      updateTailoredResumeContent,
      updateBaseResume,
    ]
  );

  // Ctrl+S / Cmd+S shortcut to save immediately
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (draftContent) {
          void persistToDatabase(draftContent);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [draftContent, persistToDatabase]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const defaultExportName = useMemo(() => {
    const person = (draftContent?.header.fullName || "Resume").trim();
    const company = linkedJob?.company?.trim();
    return [person, company, "Resume"]
      .filter(Boolean)
      .join("_")
      .replace(/\s+/g, "_");
  }, [draftContent?.header.fullName, linkedJob?.company]);

  const handlePrint = useReactToPrint({
    contentRef: canvasRef,
    documentTitle: defaultExportName,
  });

  if (!activeResume || !draftContent) {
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
    // 1. Update local React state synchronously so typing is 100% instant & never drops keys
    setDraftState({ id: resumeId, content: nextContent });
    setSaveState("unsaved");

    // 2. Only persist to PostgreSQL after 2.5s of idle time (or on Ctrl+S / Save click)
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      void persistToDatabase(nextContent);
    }, 2500);
  }

  return (
    <div className="h-[calc(100vh-3.5rem)] lg:h-screen flex flex-col bg-slate-950">
      <EditorToolbar
        title={activeResume.title}
        isTailored={Boolean(tailored)}
        saveState={saveState}
        onSaveNow={() => {
          if (draftContent) void persistToDatabase(draftContent);
        }}
        content={draftContent}
        onChangeContent={handleContentChange}
        zoom={zoom}
        onZoomChange={setZoom}
        onDownloadPdf={async () => {
          if (!draftContent) return;
          setDownloadingPdf(true);
          try {
            await downloadResumePdf(draftContent, defaultExportName);
          } finally {
            setDownloadingPdf(false);
          }
        }}
        downloadingPdf={downloadingPdf}
        onExportPdf={() => handlePrint()}
        onOpenAiImport={() => setAiImportOpen(true)}
        isSidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
      />

      {/* Editor Workspace + Collapsible ATS Sidebar */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="flex-1 overflow-auto bg-slate-900/50 p-6 lg:p-10 print:p-0 print:bg-white">
          <div
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: "top center",
            }}
            className="print:transform-none transition-transform duration-150"
          >
            <ResumeA4Canvas
              ref={canvasRef}
              content={draftContent}
              onChange={handleContentChange}
            />
          </div>
        </div>

        {sidebarOpen && (
          <AtsSidebar
            analysis={atsAnalysis}
            linkedJob={linkedJob}
            availableJobs={allJobs}
            onSelectPreviewJob={(id) => setPreviewJobId(id)}
            onOpenAiTailor={() => setAiTailorOpen(true)}
          />
        )}
      </div>

      {aiTailorOpen && (
        <AiTailorModal
          currentContent={draftContent}
          initialJdText={linkedJob?.jdText ?? ""}
          jobLabel={
            linkedJob ? `${linkedJob.company} — ${linkedJob.role}` : undefined
          }
          onClose={() => setAiTailorOpen(false)}
          onApplyTailored={async (nextContent) => {
            setDraftState({ id: resumeId, content: nextContent });
            await persistToDatabase(nextContent);
          }}
        />
      )}

      {aiImportOpen && (
        <AiImportModal
          linkedJobJd={linkedJob?.jdText}
          onClose={() => setAiImportOpen(false)}
          onApplyParsedContent={async (parsed) => {
            const merged: ResumeContent = {
              ...parsed,
              style: draftContent.style,
              sectionOrder: draftContent.sectionOrder,
              sectionTitles: draftContent.sectionTitles,
              hiddenSections: draftContent.hiddenSections,
            };
            setDraftState({ id: resumeId, content: merged });
            await persistToDatabase(merged);
          }}
        />
      )}
    </div>
  );
}
