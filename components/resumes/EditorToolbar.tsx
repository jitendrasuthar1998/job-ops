"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  Check,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  Italic,
  LayoutTemplate,
  Layers,
  Loader2,
  PanelRightClose,
  PanelRightOpen,
  Printer,
  Save,
  Sparkles,
  Underline,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { InlineFormatType } from "@/components/resumes/EditableText";
import type {
  ResumeContent,
  ResumeFontSize,
  ResumeLineSpacing,
  ResumeSectionId,
  ResumeStyle,
  ResumeTemplate,
} from "@/types/job-os";

const ACCENT_PRESETS = [
  { label: "Cobalt Blue", value: "#2563eb" },
  { label: "Slate Ink", value: "#0f172a" },
  { label: "Emerald", value: "#059669" },
  { label: "Violet", value: "#7c3aed" },
  { label: "Crimson", value: "#dc2626" },
  { label: "Amber", value: "#d97706" },
];

export const TEMPLATE_OPTIONS: Array<{
  id: ResumeTemplate;
  name: string;
  subtitle: string;
}> = [
    {
      id: "tech_pro",
      name: "Developer Pro",
      subtitle: "Clean PDF style: blue title, company & rules",
    },
    {
      id: "modern",
      name: "Modern Clean",
      subtitle: "Crisp sans-serif with accent dividers",
    },
    {
      id: "classic",
      name: "Harvard Classic",
      subtitle: "Centered serif, traditional ATS standard",
    },
    {
      id: "executive",
      name: "Executive Accent",
      subtitle: "Left accent bar & bold hierarchy",
    },
    {
      id: "minimal",
      name: "Minimalist ATS",
      subtitle: "High-density monochrome (Jake's style)",
    },
  ];

function TemplateMiniPreview({
  id,
  accentColor,
}: {
  id: ResumeTemplate;
  accentColor: string;
}) {
  if (id === "tech_pro") {
    return (
      <div className="h-24 w-full rounded bg-white p-2.5 text-zinc-800 border border-zinc-200 flex flex-col gap-1.5">
        <div className="space-y-0.5">
          <div className="h-2 w-16 rounded-xs bg-zinc-900" />
          <div
            className="h-1 w-24 rounded-xs"
            style={{ backgroundColor: accentColor }}
          />
          <div className="h-1 w-28 rounded-xs bg-zinc-300" />
        </div>
        <div className="space-y-1">
          <div
            className="h-1 w-10 rounded-xs"
            style={{ backgroundColor: accentColor }}
          />
          <div
            className="h-[1.5px] w-full"
            style={{ backgroundColor: accentColor }}
          />
          <div className="flex justify-between">
            <div className="h-1 w-12 rounded-xs bg-zinc-900" />
            <div className="h-1 w-8 rounded-xs bg-zinc-400" />
          </div>
          <div
            className="h-1 w-10 rounded-xs"
            style={{ backgroundColor: accentColor }}
          />
          <div className="h-1 w-full rounded-xs bg-zinc-300" />
        </div>
      </div>
    );
  }

  if (id === "classic") {
    return (
      <div className="h-24 w-full rounded bg-white p-2.5 text-zinc-800 border border-zinc-200 flex flex-col gap-1.5 font-serif">
        <div className="flex flex-col items-center gap-0.5 border-b border-zinc-800 pb-1">
          <div className="h-2 w-16 rounded-xs bg-zinc-900" />
          <div className="h-1 w-24 rounded-xs bg-zinc-400" />
        </div>
        <div className="space-y-1">
          <div className="h-1 w-10 rounded-xs bg-zinc-800" />
          <div className="h-px w-full bg-zinc-800" />
          <div className="h-1 w-full rounded-xs bg-zinc-300" />
          <div className="h-1 w-5/6 rounded-xs bg-zinc-300" />
        </div>
        <div className="space-y-1">
          <div className="h-1 w-12 rounded-xs bg-zinc-800" />
          <div className="h-px w-full bg-zinc-800" />
          <div className="h-1 w-11/12 rounded-xs bg-zinc-300" />
        </div>
      </div>
    );
  }

  if (id === "executive") {
    return (
      <div className="h-24 w-full rounded bg-white p-2.5 text-zinc-800 border border-zinc-200 flex flex-col gap-1.5">
        <div
          className="border-l-4 pl-2 py-0.5"
          style={{ borderColor: accentColor }}
        >
          <div className="h-2 w-16 rounded-xs bg-zinc-900" />
          <div
            className="mt-0.5 h-1.5 w-12 rounded-xs opacity-80"
            style={{ backgroundColor: accentColor }}
          />
        </div>
        <div className="space-y-1">
          <div
            className="h-1 w-12 rounded-xs"
            style={{ backgroundColor: accentColor }}
          />
          <div className="h-1 w-full rounded-xs bg-zinc-300" />
          <div className="h-1 w-4/5 rounded-xs bg-zinc-300" />
        </div>
        <div className="space-y-1">
          <div
            className="h-1 w-10 rounded-xs"
            style={{ backgroundColor: accentColor }}
          />
          <div className="h-1 w-11/12 rounded-xs bg-zinc-300" />
        </div>
      </div>
    );
  }

  if (id === "minimal") {
    return (
      <div className="h-24 w-full rounded bg-white p-2.5 text-zinc-800 border border-zinc-200 flex flex-col gap-1.5">
        <div className="border-b border-zinc-300 pb-1">
          <div className="h-2 w-14 rounded-xs bg-zinc-900" />
          <div className="mt-0.5 h-1 w-24 rounded-xs bg-zinc-400" />
        </div>
        <div className="space-y-0.5">
          <div className="h-1 w-10 rounded-xs bg-zinc-700" />
          <div className="h-1 w-full rounded-xs bg-zinc-200" />
          <div className="h-1 w-5/6 rounded-xs bg-zinc-200" />
          <div className="h-1 w-full rounded-xs bg-zinc-200" />
        </div>
        <div className="space-y-0.5">
          <div className="h-1 w-9 rounded-xs bg-zinc-700" />
          <div className="h-1 w-4/5 rounded-xs bg-zinc-200" />
        </div>
      </div>
    );
  }

  // modern
  return (
    <div className="h-24 w-full rounded bg-white p-2.5 text-zinc-800 border border-zinc-200 flex flex-col gap-1.5">
      <div
        className="border-b-2 pb-1"
        style={{ borderColor: accentColor }}
      >
        <div className="h-2 w-16 rounded-xs bg-zinc-900" />
        <div
          className="mt-0.5 h-1 w-12 rounded-xs"
          style={{ backgroundColor: accentColor }}
        />
      </div>
      <div className="space-y-1">
        <div
          className="h-1 w-12 rounded-xs"
          style={{ backgroundColor: accentColor }}
        />
        <div className="h-px w-full opacity-40" style={{ backgroundColor: accentColor }} />
        <div className="h-1 w-full rounded-xs bg-zinc-300" />
        <div className="h-1 w-5/6 rounded-xs bg-zinc-300" />
      </div>
      <div className="space-y-1">
        <div
          className="h-1 w-10 rounded-xs"
          style={{ backgroundColor: accentColor }}
        />
        <div className="h-1 w-11/12 rounded-xs bg-zinc-300" />
      </div>
    </div>
  );
}

export const DEFAULT_SECTION_ORDER: ResumeSectionId[] = [
  "summary",
  "experience",
  "projects",
  "skills",
  "education",
];

export const DEFAULT_SECTION_TITLES: Record<ResumeSectionId, string> = {
  summary: "Professional Summary",
  experience: "Work Experience",
  projects: "Projects",
  skills: "Technical Skills",
  education: "Education",
};

export const DEFAULT_STYLE: ResumeStyle = {
  template: "modern",
  fontSize: "normal",
  lineSpacing: "normal",
  accentColor: "#2563eb",
  subHeadingColor: "#2563eb",
  textColor: "#1f2937",
};

interface EditorToolbarProps {
  title: string;
  isTailored: boolean;
  saveState: "saved" | "unsaved" | "saving";
  onSaveNow: () => void;
  content: ResumeContent;
  onChangeContent: (next: ResumeContent) => void;
  zoom: number;
  onZoomChange: (nextZoom: number) => void;
  onDownloadPdf: () => void;
  downloadingPdf?: boolean;
  onExportPdf: () => void;
  onOpenAiImport: () => void;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export function EditorToolbar({
  title,
  isTailored,
  saveState,
  onSaveNow,
  content,
  onChangeContent,
  zoom,
  onZoomChange,
  onDownloadPdf,
  downloadingPdf = false,
  onExportPdf,
  onOpenAiImport,
  isSidebarOpen,
  onToggleSidebar,
}: EditorToolbarProps) {
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  const style: ResumeStyle = {
    ...DEFAULT_STYLE,
    ...content.style,
  };
  const sectionOrder = content.sectionOrder ?? DEFAULT_SECTION_ORDER;
  const sectionTitles = {
    ...DEFAULT_SECTION_TITLES,
    ...content.sectionTitles,
  };
  const hiddenSections = content.hiddenSections ?? [];

  const activeTemplateObj =
    TEMPLATE_OPTIONS.find((t) => t.id === style.template) ?? TEMPLATE_OPTIONS[0];

  const updateStyle = (patch: Partial<ResumeStyle>) => {
    onChangeContent({
      ...content,
      style: { ...style, ...patch },
    });
  };

  const toggleSectionVisibility = (sectionId: ResumeSectionId) => {
    const isHidden = hiddenSections.includes(sectionId);
    const nextHidden = isHidden
      ? hiddenSections.filter((s) => s !== sectionId)
      : [...hiddenSections, sectionId];
    onChangeContent({
      ...content,
      hiddenSections: nextHidden,
    });
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sectionOrder.length) return;
    const nextOrder = [...sectionOrder];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(target, 0, moved);
    onChangeContent({
      ...content,
      sectionOrder: nextOrder,
    });
  };

  return (
    <header className="print:hidden sticky top-0 z-30 border-b border-slate-800 bg-slate-900/95 backdrop-blur px-4 py-2">
      <div className="mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Left: Back + Title + Save State */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/resumes"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            title="Back to Resume Hub"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-semibold text-white truncate max-w-[180px] sm:max-w-[240px]">
              {title}
            </h1>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span>{isTailored ? "Tailored" : "Master"}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                {saveState === "saving" ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin text-indigo-400" />
                    Saving...
                  </>
                ) : saveState === "unsaved" ? (
                  <button
                    type="button"
                    onClick={onSaveNow}
                    className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-medium"
                    title="Save now (Ctrl+S)"
                  >
                    <Save className="h-3 w-3" />
                    Unsaved · Save now
                  </button>
                ) : (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    Saved
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Center Formatting Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Template Gallery Picker with Live Previews */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setTemplatesOpen((v) => !v);
                setSectionsOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/60"
            >
              <LayoutTemplate className="h-3.5 w-3.5 text-indigo-400" />
              <span>{activeTemplateObj.name}</span>
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>

            {templatesOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setTemplatesOpen(false)}
                />
                <div className="absolute left-0 mt-1.5 w-[360px] rounded-xl border border-slate-700 bg-slate-900 p-3 shadow-2xl z-20">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                    Choose ATS Resume Template
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {TEMPLATE_OPTIONS.map((tpl) => {
                      const isSelected = style.template === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            updateStyle({ template: tpl.id });
                            setTemplatesOpen(false);
                          }}
                          className={`rounded-lg border p-2 text-left transition ${isSelected
                              ? "border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/40"
                              : "border-slate-800 bg-slate-950 hover:border-slate-600"
                            }`}
                        >
                          <TemplateMiniPreview
                            id={tpl.id}
                            accentColor={style.accentColor}
                          />
                          <div className="mt-2">
                            <p className="text-xs font-semibold text-white">
                              {tpl.name}
                            </p>
                            <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                              {tpl.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Font Size */}
          <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
            {(["compact", "normal", "large"] as ResumeFontSize[]).map(
              (size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => updateStyle({ fontSize: size })}
                  className={`rounded-md px-2 py-1 capitalize transition ${style.fontSize === size
                      ? "bg-slate-800 font-medium text-white"
                      : "text-slate-400 hover:text-slate-200"
                    }`}
                >
                  {size}
                </button>
              )
            )}
          </div>

          {/* Inline Text Formatting (Bold / Italic / Underline) */}
          <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5">
            {(
              [
                {
                  type: "bold",
                  label: "Bold (Ctrl+B)",
                  icon: <Bold className="h-3.5 w-3.5" />,
                },
                {
                  type: "italic",
                  label: "Italic (Ctrl+I)",
                  icon: <Italic className="h-3.5 w-3.5" />,
                },
                {
                  type: "underline",
                  label: "Underline (Ctrl+U)",
                  icon: <Underline className="h-3.5 w-3.5" />,
                },
              ] as Array<{
                type: InlineFormatType;
                label: string;
                icon: React.ReactNode;
              }>
            ).map((btn) => (
              <button
                key={btn.type}
                type="button"
                title={btn.label}
                onMouseDown={(e) => {
                  e.preventDefault();
                  const active = document.activeElement;
                  if (
                    active instanceof HTMLTextAreaElement &&
                    active.dataset.editableText === "true"
                  ) {
                    active.dispatchEvent(
                      new CustomEvent("resume-format-selection", {
                        detail: btn.type,
                      })
                    );
                  }
                }}
                className="rounded-md p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                {btn.icon}
              </button>
            ))}
          </div>

          {/* Line Spacing */}
          <select
            aria-label="Line spacing"
            value={style.lineSpacing}
            onChange={(e) =>
              updateStyle({
                lineSpacing: e.target.value as ResumeLineSpacing,
              })
            }
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="tight">Tight Spacing</option>
            <option value="normal">Normal Spacing</option>
            <option value="relaxed">Relaxed Spacing</option>
          </select>

          {/* Accent, Sub-heading & Text Colors */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1">
            <div className="hidden xl:flex items-center gap-1">
              {ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  title={`Accent: ${preset.label}`}
                  onClick={() => updateStyle({ accentColor: preset.value })}
                  style={{ backgroundColor: preset.value }}
                  className={`h-3.5 w-3.5 rounded-full transition-transform ${style.accentColor.toLowerCase() === preset.value
                      ? "scale-110 ring-2 ring-white ring-offset-1 ring-offset-slate-950"
                      : "hover:scale-105"
                    }`}
                />
              ))}
            </div>
            <label
              title="Heading / Accent Color"
              className="flex items-center gap-1 text-[10px] text-slate-400 cursor-pointer"
            >
              <span>Accent</span>
              <input
                type="color"
                aria-label="Heading accent color"
                value={style.accentColor}
                onChange={(e) => updateStyle({ accentColor: e.target.value })}
                className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
              />
            </label>
            <span className="h-3 w-px bg-slate-800" />
            <label
              title="Sub-heading Color (Title, Company, Institution)"
              className="flex items-center gap-1 text-[10px] text-slate-400 cursor-pointer"
            >
              <span>Sub</span>
              <input
                type="color"
                aria-label="Sub-heading color"
                value={style.subHeadingColor ?? style.accentColor}
                onChange={(e) =>
                  updateStyle({ subHeadingColor: e.target.value })
                }
                className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
              />
            </label>
            <span className="h-3 w-px bg-slate-800" />
            <label
              title="Body Text Color"
              className="flex items-center gap-1 text-[10px] text-slate-400 cursor-pointer"
            >
              <span>Text</span>
              <input
                type="color"
                aria-label="Body text color"
                value={style.textColor ?? "#1f2937"}
                onChange={(e) => updateStyle({ textColor: e.target.value })}
                className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
              />
            </label>
          </div>

          {/* Section Visibility Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setSectionsOpen((v) => !v);
                setTemplatesOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <Layers className="h-3.5 w-3.5 text-slate-400" />
              Sections
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>

            {sectionsOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setSectionsOpen(false)}
                />
                <div className="absolute right-0 mt-1.5 w-64 rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-xl z-20 space-y-0.5">
                  {sectionOrder.map((secId, idx) => {
                    const isHidden = hiddenSections.includes(secId);
                    return (
                      <div
                        key={secId}
                        className="flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                      >
                        <span className="truncate flex-1">
                          {sectionTitles[secId]}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveSection(idx, -1)}
                            title="Move section up"
                            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === sectionOrder.length - 1}
                            onClick={() => moveSection(idx, 1)}
                            title="Move section down"
                            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSectionVisibility(secId)}
                            title={isHidden ? "Show section" : "Hide section"}
                            className="p-1 rounded hover:bg-slate-700"
                          >
                            {isHidden ? (
                              <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                            ) : (
                              <Eye className="h-3.5 w-3.5 text-emerald-400" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: Zoom + Export PDF + ATS Sidebar */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 px-1 py-0.5">
            <button
              type="button"
              onClick={() => onZoomChange(Math.max(50, zoom - 10))}
              title="Zoom out"
              className="p-1 text-slate-400 hover:text-white"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onZoomChange(100)}
              title="Reset zoom to 100%"
              className="px-1.5 text-[11px] font-mono text-slate-200 hover:text-indigo-300"
            >
              {zoom}%
            </button>
            <button
              type="button"
              onClick={() => onZoomChange(Math.min(150, zoom + 10))}
              title="Zoom in"
              className="p-1 text-slate-400 hover:text-white"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAiImport}
            title="Paste any resume text and auto-fill this template with AI"
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 px-2.5 py-1.5 text-xs font-semibold text-indigo-300 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Import
          </button>

          <button
            type="button"
            disabled={downloadingPdf}
            onClick={onDownloadPdf}
            title="Download formatted ATS-friendly PDF"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            {downloadingPdf ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            Download PDF
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            title="Browser Print Preview"
            className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800"
            title={isSidebarOpen ? "Hide ATS Sidebar" : "Show ATS Sidebar"}
          >
            {isSidebarOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
