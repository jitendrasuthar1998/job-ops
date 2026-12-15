"use client";

import React, { forwardRef, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  EyeOff,
  GripVertical,
  ListChecks,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  formatResumeDate,
  formatResumeDateRange,
  generateId,
  sanitizeResumeText,
  toResumeHref,
} from "@/lib/utils";
import {
  ResumeBullet,
  ResumeContent,
  ResumeEducationItem,
  ResumeExperienceItem,
  ResumeFontSize,
  ResumeLineSpacing,
  ResumeProjectItem,
  ResumeSectionId,
  ResumeSkillCategory,
} from "@/types/job-os";
import { EditableText } from "./EditableText";
import {
  DEFAULT_SECTION_ORDER,
  DEFAULT_SECTION_TITLES,
  DEFAULT_STYLE,
} from "./EditorToolbar";

const FONT_SIZE_CLASSES: Record<ResumeFontSize, string> = {
  compact: "text-[11px]",
  normal: "text-[12.5px]",
  large: "text-[14px]",
};

const LINE_SPACING_CLASSES: Record<ResumeLineSpacing, string> = {
  tight: "leading-[1.3]",
  normal: "leading-[1.45]",
  relaxed: "leading-[1.6]",
};

function useDndSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
}

function SortableSectionWrapper({
  id,
  title,
  accentColor,
  template,
  onTitleChange,
  onHide,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  onAddItem,
  addLabel = "Add Item",
  children,
}: {
  id: ResumeSectionId;
  title: string;
  accentColor: string;
  template: "modern" | "classic" | "executive" | "minimal" | "tech_pro";
  onTitleChange: (title: string) => void;
  onHide: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onAddItem?: () => void;
  addLabel?: string;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <section
      ref={setNodeRef}
      style={style}
      className="group/section relative rounded-sm transition-shadow hover:bg-zinc-50/40 print:hover:bg-transparent"
    >
      <div className="print:hidden absolute -top-3.5 right-0 z-20 flex items-center gap-0.5 rounded-md border border-zinc-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 shadow-sm opacity-0 transition-opacity group-hover/section:opacity-100 focus-within:opacity-100">
        <button
          type="button"
          {...attributes}
          {...listeners}
          title="Drag to reorder section"
          className="cursor-grab active:cursor-grabbing rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        {onMoveUp && (
          <button
            type="button"
            disabled={!canMoveUp}
            onClick={onMoveUp}
            title="Move section up"
            className="rounded p-0.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30"
          >
            <ArrowUp className="h-3 w-3" />
          </button>
        )}
        {onMoveDown && (
          <button
            type="button"
            disabled={!canMoveDown}
            onClick={onMoveDown}
            title="Move section down"
            className="rounded p-0.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30"
          >
            <ArrowDown className="h-3 w-3" />
          </button>
        )}
        {onAddItem && (
          <button
            type="button"
            onClick={onAddItem}
            className="flex items-center gap-0.5 rounded px-1.5 py-0.5 text-zinc-700 hover:bg-zinc-100"
          >
            <Plus className="h-3 w-3" />
            <span>{addLabel}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onHide}
          title="Hide section"
          className="flex items-center gap-0.5 rounded px-1.5 py-0.5 text-zinc-500 hover:bg-red-50 hover:text-red-600"
        >
          <EyeOff className="h-3 w-3" />
          <span>Hide</span>
        </button>
      </div>

      <div
        className={`print:break-after-avoid ${template === "tech_pro"
            ? "mb-1"
            : `mb-1.5 border-b pb-0.5 ${template === "classic"
              ? "border-zinc-800"
              : template === "minimal"
                ? "border-zinc-400"
                : ""
            }`
          }`}
        style={
          template === "modern" || template === "executive"
            ? { borderColor: accentColor }
            : undefined
        }
      >
        <EditableText
          value={title}
          onChange={onTitleChange}
          singleLine
          placeholder="Section Title"
          style={
            template === "modern" ||
              template === "executive" ||
              template === "tech_pro"
              ? { color: accentColor }
              : undefined
          }
          className={
            template === "classic"
              ? "text-[12px] font-bold uppercase tracking-wider text-zinc-900"
              : template === "minimal"
                ? "text-[11px] font-bold uppercase tracking-wider text-zinc-900"
                : "text-[11.5px] font-bold uppercase tracking-wider"
          }
        />
      </div>

      {children}
    </section>
  );
}

function BulkBulletsEditor({
  bullets,
  onSave,
  onCancel,
}: {
  bullets: ResumeBullet[];
  onSave: (lines: string[]) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(() =>
    bullets.map((b) => b.text).join("\n")
  );
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, 60)}px`;
  }, [draft]);

  React.useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.focus();
      el.select();
    }
  }, []);

  const commit = () => {
    onSave(draft.split(/\r?\n/));
  };

  return (
    <div className="rounded-md border border-blue-300 bg-blue-50/30 p-2 print:hidden">
      <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-zinc-500">
        <span>One bullet per line — Ctrl+A &amp; paste to replace all</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setDraft("");
              textareaRef.current?.focus();
            }}
            className="rounded px-1.5 py-0.5 text-zinc-500 hover:bg-red-50 hover:text-red-600"
          >
            Clear
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onCancel}
            className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-zinc-600 hover:bg-zinc-200/70"
          >
            <X className="h-3 w-3" />
            Cancel
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={commit}
            className="inline-flex items-center gap-0.5 rounded bg-blue-600 px-2 py-0.5 font-medium text-white hover:bg-blue-700"
          >
            <Check className="h-3 w-3" />
            Apply
          </button>
        </div>
      </div>
      <textarea
        ref={textareaRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            onCancel();
          }
        }}
        placeholder="Paste or type one bullet point per line..."
        className="w-full resize-none overflow-hidden bg-transparent text-inherit outline-none placeholder:text-zinc-400"
      />
    </div>
  );
}

function SortableExperienceBlock({
  item,
  companyColor,
  onUpdate,
  onDuplicate,
  onDelete,
}: {
  item: ResumeExperienceItem;
  companyColor?: string;
  onUpdate: (next: ResumeExperienceItem) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const [bulkEditing, setBulkEditing] = useState(false);
  const [focusBulletId, setFocusBulletId] = useState<string | null>(null);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group/item relative rounded-sm py-0.5 transition-colors hover:bg-zinc-50/70 print:hover:bg-transparent break-inside-avoid"
    >
      {/* Floating Item Controls */}
      <div className="print:hidden absolute -left-7 top-0.5 z-10 flex flex-col items-center gap-0.5 opacity-0 transition-opacity group-hover/item:opacity-100">
        <button
          type="button"
          {...attributes}
          {...listeners}
          title="Drag to reorder"
          className="cursor-grab active:cursor-grabbing rounded p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onDuplicate}
          title="Duplicate"
          className="rounded p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
        >
          <Copy className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          title="Delete"
          className="rounded p-0.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div >

      <div className="flex w-full items-baseline justify-between gap-4">
        <div className="flex-1 min-w-0">
          <EditableText
            singleLine
            value={item.role}
            onChange={(role) => onUpdate({ ...item, role })}
            placeholder="Role Title"
            className="font-bold text-zinc-900"
          />
        </div>
        <div className="ml-auto inline-flex items-baseline justify-end gap-1 shrink-0 whitespace-nowrap text-right text-[11px] text-zinc-600">
          <span className="print:hidden inline-flex items-baseline gap-1">
            <EditableText
              singleLine
              inline
              value={item.startDate}
              onChange={(startDate) => onUpdate({ ...item, startDate })}
              placeholder="2023-01"
              className="text-zinc-600"
            />
            <span>–</span>
            <EditableText
              singleLine
              inline
              value={item.endDate}
              onChange={(endDate) => onUpdate({ ...item, endDate })}
              placeholder="Present"
              className="text-zinc-600"
            />
          </span>
          <span className="hidden print:inline text-zinc-600">
            {formatResumeDateRange(item.startDate, item.endDate)}
          </span>
        </div>
      </div>

      <div className="flex w-full items-baseline justify-between gap-4 mb-1">
        <div className="flex-1 min-w-0">
          <EditableText
            singleLine
            value={item.company}
            onChange={(company) => onUpdate({ ...item, company })}
            placeholder="Company Name"
            style={companyColor ? { color: companyColor } : undefined}
            className={`font-semibold ${companyColor ? "" : "text-zinc-700"}`}
          />
        </div>
        <div className="ml-auto shrink-0 whitespace-nowrap text-right">
          <EditableText
            singleLine
            inline
            value={item.location}
            onChange={(location) => onUpdate({ ...item, location })}
            placeholder="Location"
            className="text-right text-[11px] text-zinc-500"
          />
        </div>
      </div>

      {bulkEditing ? (
        <BulkBulletsEditor
          bullets={item.bullets}
          onSave={(lines) => {
            const nextBullets = lines
              .map((l) => l.trim())
              .filter(Boolean)
              .map((text) => ({ id: generateId("b"), text }));
            onUpdate({ ...item, bullets: nextBullets });
            setBulkEditing(false);
          }}
          onCancel={() => setBulkEditing(false)}
        />
      ) : (
        <ul className="list-disc pl-4 space-y-0.5 text-inherit">
          {item.bullets.map((bullet, bIdx) => (
            <li key={bullet.id} className="group/bullet relative">
              <div className="flex items-start gap-1">
                <EditableText
                  value={bullet.text}
                  autoFocus={focusBulletId === bullet.id}
                  onChange={(text) => {
                    const nextBullets = [...item.bullets];
                    nextBullets[bIdx] = { ...bullet, text };
                    onUpdate({ ...item, bullets: nextBullets });
                  }}
                  onEnter={() => {
                    const newId = generateId("b");
                    const nextBullets = [...item.bullets];
                    nextBullets.splice(bIdx + 1, 0, { id: newId, text: "" });
                    onUpdate({ ...item, bullets: nextBullets });
                    setFocusBulletId(newId);
                  }}
                  onBackspaceEmpty={() => {
                    if (item.bullets.length <= 1) return;
                    onUpdate({
                      ...item,
                      bullets: item.bullets.filter((b) => b.id !== bullet.id),
                    });
                  }}
                  onMultiLinePaste={(lines) => {
                    const inserted = lines.map((text) => ({
                      id: generateId("b"),
                      text,
                    }));
                    const nextBullets = [...item.bullets];
                    nextBullets.splice(bIdx, 1, ...inserted);
                    onUpdate({ ...item, bullets: nextBullets });
                  }}
                  placeholder="Describe measurable impact..."
                  className="text-inherit"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({
                      ...item,
                      bullets: item.bullets.filter((b) => b.id !== bullet.id),
                    })
                  }
                  title="Delete bullet"
                  className="print:hidden opacity-0 group-hover/bullet:opacity-100 p-0.5 text-zinc-400 hover:text-red-600 shrink-0"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!bulkEditing && (
        <div className="print:hidden opacity-0 group-hover/item:opacity-100 mt-1 flex items-center gap-3 transition-opacity">
          <button
            type="button"
            onClick={() => {
              const newId = generateId("b");
              onUpdate({
                ...item,
                bullets: [...item.bullets, { id: newId, text: "" }],
              });
              setFocusBulletId(newId);
            }}
            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-blue-600 hover:text-blue-800"
          >
            <Plus className="h-3 w-3" /> Add bullet
          </button>
          <button
            type="button"
            onClick={() => setBulkEditing(true)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-inherit"
          >
            <ListChecks className="h-3 w-3" /> Bulk edit
          </button>
        </div>
      )}
    </div>
  );
}

function SortableProjectBlock({
  item,
  onUpdate,
  onDelete,
}: {
  item: ResumeProjectItem;
  onUpdate: (next: ResumeProjectItem) => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const [bulkEditing, setBulkEditing] = useState(false);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group/item relative rounded-sm py-0.5 hover:bg-zinc-50/70 print:hover:bg-transparent break-inside-avoid"
    >
      <div className="print:hidden absolute -left-7 top-0.5 z-10 flex flex-col items-center gap-0.5 opacity-0 transition-opacity group-hover/item:opacity-100">
        <button
          type="button"
          {...attributes}
          {...listeners}
          title="Drag to reorder"
          className="cursor-grab rounded p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          title="Delete project"
          className="rounded p-0.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>

      <div className="flex w-full items-baseline justify-between gap-4">
        <div className="flex-1 min-w-0">
          <EditableText
            singleLine
            value={item.name}
            onChange={(name) => onUpdate({ ...item, name })}
            placeholder="Project Name"
            className="font-bold text-zinc-900"
          />
        </div>
        <div
          className={`ml-auto shrink-0 whitespace-nowrap text-right text-[10.5px] text-zinc-600 ${
            !item.url.trim() ? "print:hidden" : ""
          }`}
        >
          <span className="print:hidden">
            <EditableText
              singleLine
              inline
              value={item.url}
              onChange={(url) => onUpdate({ ...item, url })}
              placeholder="github.com/... (link)"
              className="text-right text-[10.5px] text-zinc-500"
            />
          </span>
          {item.url.trim() && (
            <a
              href={toResumeHref(item.url, "url") ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden print:inline underline underline-offset-2 text-zinc-700"
            >
              {sanitizeResumeText(item.url).trim()}
            </a>
          )}
        </div>
      </div>

      <div className="mb-0.5">
        <EditableText
          singleLine
          value={item.techStack}
          onChange={(techStack) => onUpdate({ ...item, techStack })}
          placeholder="Tech Stack (e.g. TypeScript, Next.js)"
          className="text-[11px] italic text-zinc-600"
        />
      </div>

      {bulkEditing ? (
        <BulkBulletsEditor
          bullets={item.bullets}
          onSave={(lines) => {
            const nextBullets = lines
              .map((l) => l.trim())
              .filter(Boolean)
              .map((text) => ({ id: generateId("pb"), text }));
            onUpdate({ ...item, bullets: nextBullets });
            setBulkEditing(false);
          }}
          onCancel={() => setBulkEditing(false)}
        />
      ) : (
        <ul className="list-disc pl-4 space-y-0.5 mt-0.5 text-inherit">
          {item.bullets.map((bullet, bIdx) => (
            <li key={bullet.id} className="group/bullet">
              <div className="flex items-start gap-1">
                <EditableText
                  value={bullet.text}
                  onChange={(text) => {
                    const nextBullets = [...item.bullets];
                    nextBullets[bIdx] = { ...bullet, text };
                    onUpdate({ ...item, bullets: nextBullets });
                  }}
                  placeholder="Project highlight..."
                  className="text-inherit"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({
                      ...item,
                      bullets: item.bullets.filter((b) => b.id !== bullet.id),
                    })
                  }
                  className="print:hidden opacity-0 group-hover/bullet:opacity-100 p-0.5 text-zinc-400 hover:text-red-600 shrink-0"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!bulkEditing && (
        <div className="print:hidden opacity-0 group-hover/item:opacity-100 mt-1 flex items-center gap-3 transition-opacity">
          <button
            type="button"
            onClick={() =>
              onUpdate({
                ...item,
                bullets: [
                  ...item.bullets,
                  { id: generateId("pb"), text: "" },
                ],
              })
            }
            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-blue-600 hover:text-blue-800"
          >
            <Plus className="h-3 w-3" /> Add bullet
          </button>
          <button
            type="button"
            onClick={() => setBulkEditing(true)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-inherit"
          >
            <ListChecks className="h-3 w-3" /> Bulk edit
          </button>
        </div>
      )}
    </div>
  );
}

interface ResumeA4CanvasProps {
  content: ResumeContent;
  onChange: (next: ResumeContent) => void;
}

export const ResumeA4Canvas = forwardRef<HTMLDivElement, ResumeA4CanvasProps>(
  function ResumeA4Canvas({ content, onChange }, ref) {
    const sensors = useDndSensors();

    const style = { ...DEFAULT_STYLE, ...content.style };
    const template = style.template ?? "modern";
    const isClassic = template === "classic";
    const isExecutive = template === "executive";
    const isMinimal = template === "minimal";
    const isTechPro = template === "tech_pro";
    const subHeadingColor = style.subHeadingColor ?? style.accentColor;
    const textColor = style.textColor ?? "#1f2937";
    const sectionOrder = content.sectionOrder ?? DEFAULT_SECTION_ORDER;
    const sectionTitles = {
      ...DEFAULT_SECTION_TITLES,
      ...content.sectionTitles,
    };
    const hiddenSections = content.hiddenSections ?? [];

    const visibleSections = sectionOrder.filter(
      (id) => !hiddenSections.includes(id)
    );

    const handleSectionDragEnd = (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIdx = sectionOrder.indexOf(active.id as ResumeSectionId);
      const newIdx = sectionOrder.indexOf(over.id as ResumeSectionId);
      if (oldIdx !== -1 && newIdx !== -1) {
        onChange({
          ...content,
          sectionOrder: arrayMove(sectionOrder, oldIdx, newIdx),
        });
      }
    };

    const handleExperienceDragEnd = (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIdx = content.experience.findIndex((i) => i.id === active.id);
      const newIdx = content.experience.findIndex((i) => i.id === over.id);
      if (oldIdx !== -1 && newIdx !== -1) {
        onChange({
          ...content,
          experience: arrayMove(content.experience, oldIdx, newIdx),
        });
      }
    };

    const handleProjectDragEnd = (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIdx = content.projects.findIndex((i) => i.id === active.id);
      const newIdx = content.projects.findIndex((i) => i.id === over.id);
      if (oldIdx !== -1 && newIdx !== -1) {
        onChange({
          ...content,
          projects: arrayMove(content.projects, oldIdx, newIdx),
        });
      }
    };

    const updateSectionTitle = (secId: ResumeSectionId, title: string) => {
      onChange({
        ...content,
        sectionTitles: { ...sectionTitles, [secId]: title },
      });
    };

    const hideSection = (secId: ResumeSectionId) => {
      onChange({
        ...content,
        hiddenSections: [...hiddenSections, secId],
      });
    };

    const moveVisibleSection = (secId: ResumeSectionId, direction: -1 | 1) => {
      const visIdx = visibleSections.indexOf(secId);
      const targetVisIdx = visIdx + direction;
      if (visIdx === -1 || targetVisIdx < 0 || targetVisIdx >= visibleSections.length) {
        return;
      }
      const targetSecId = visibleSections[targetVisIdx];
      const idxA = sectionOrder.indexOf(secId);
      const idxB = sectionOrder.indexOf(targetSecId);
      if (idxA !== -1 && idxB !== -1) {
        onChange({
          ...content,
          sectionOrder: arrayMove(sectionOrder, idxA, idxB),
        });
      }
    };

    const sectionMoveProps = (secId: ResumeSectionId) => {
      const visIdx = visibleSections.indexOf(secId);
      return {
        canMoveUp: visIdx > 0,
        canMoveDown: visIdx < visibleSections.length - 1,
        onMoveUp: () => moveVisibleSection(secId, -1),
        onMoveDown: () => moveVisibleSection(secId, 1),
      };
    };

    const renderSection = (secId: ResumeSectionId) => {
      if (secId === "summary") {
        return (
          <SortableSectionWrapper
            key="summary"
            id="summary"
            title={sectionTitles.summary}
            accentColor={style.accentColor}
            template={template}
            onTitleChange={(t) => updateSectionTitle("summary", t)}
            onHide={() => hideSection("summary")}
            {...sectionMoveProps("summary")}
          >
            <EditableText
              value={content.summary}
              onChange={(summary) => onChange({ ...content, summary })}
              placeholder="Write a concise 2-3 sentence summary aligned with the target role..."
              className="text-inherit"
            />
          </SortableSectionWrapper>
        );
      }

      if (secId === "experience") {
        return (
          <SortableSectionWrapper
            key="experience"
            id="experience"
            title={sectionTitles.experience}
            accentColor={style.accentColor}
            template={template}
            onTitleChange={(t) => updateSectionTitle("experience", t)}
            onHide={() => hideSection("experience")}
            {...sectionMoveProps("experience")}
            addLabel="Add Experience"
            onAddItem={() =>
              onChange({
                ...content,
                experience: [
                  ...content.experience,
                  {
                    id: generateId("exp"),
                    company: "New Company",
                    role: "Software Engineer",
                    location: "Remote",
                    startDate: "2024-01",
                    endDate: "Present",
                    bullets: [
                      {
                        id: generateId("b"),
                        text: "Delivered measurable impact...",
                      },
                    ],
                  },
                ],
              })
            }
          >
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleExperienceDragEnd}
            >
              <SortableContext
                items={content.experience.map((e) => e.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2.5">
                  {content.experience.map((exp, idx) => (
                    <SortableExperienceBlock
                      key={exp.id}
                      item={exp}
                      companyColor={
                        isTechPro
                          ? style.subHeadingColor &&
                            style.subHeadingColor !== DEFAULT_STYLE.subHeadingColor
                            ? style.subHeadingColor
                            : "#18181b"
                          : style.subHeadingColor
                      }
                      onUpdate={(nextItem) => {
                        const next = [...content.experience];
                        next[idx] = nextItem;
                        onChange({ ...content, experience: next });
                      }}
                      onDuplicate={() => {
                        const copy: ResumeExperienceItem = {
                          ...exp,
                          id: generateId("exp"),
                          bullets: exp.bullets.map((b) => ({
                            id: generateId("b"),
                            text: b.text,
                          })),
                        };
                        const next = [...content.experience];
                        next.splice(idx + 1, 0, copy);
                        onChange({ ...content, experience: next });
                      }}
                      onDelete={() =>
                        onChange({
                          ...content,
                          experience: content.experience.filter(
                            (e) => e.id !== exp.id
                          ),
                        })
                      }
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </SortableSectionWrapper>
        );
      }

      if (secId === "projects") {
        return (
          <SortableSectionWrapper
            key="projects"
            id="projects"
            title={sectionTitles.projects}
            accentColor={style.accentColor}
            template={template}
            onTitleChange={(t) => updateSectionTitle("projects", t)}
            onHide={() => hideSection("projects")}
            {...sectionMoveProps("projects")}
            addLabel="Add Project"
            onAddItem={() =>
              onChange({
                ...content,
                projects: [
                  ...content.projects,
                  {
                    id: generateId("proj"),
                    name: "Project Name",
                    techStack: "TypeScript, Next.js",
                    url: "",
                    bullets: [
                      {
                        id: generateId("pb"),
                        text: "Built key feature...",
                      },
                    ],
                  },
                ],
              })
            }
          >
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleProjectDragEnd}
            >
              <SortableContext
                items={content.projects.map((p) => p.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {content.projects.map((proj, idx) => (
                    <SortableProjectBlock
                      key={proj.id}
                      item={proj}
                      onUpdate={(nextItem) => {
                        const next = [...content.projects];
                        next[idx] = nextItem;
                        onChange({ ...content, projects: next });
                      }}
                      onDelete={() =>
                        onChange({
                          ...content,
                          projects: content.projects.filter(
                            (p) => p.id !== proj.id
                          ),
                        })
                      }
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </SortableSectionWrapper>
        );
      }

      if (secId === "skills") {
        return (
          <SortableSectionWrapper
            key="skills"
            id="skills"
            title={sectionTitles.skills}
            accentColor={style.accentColor}
            template={template}
            onTitleChange={(t) => updateSectionTitle("skills", t)}
            onHide={() => hideSection("skills")}
            {...sectionMoveProps("skills")}
            addLabel="Add Skill Row"
            onAddItem={() =>
              onChange({
                ...content,
                skills: [
                  ...content.skills,
                  {
                    id: generateId("sk"),
                    category: "Tools",
                    items: ["Docker", "Git"],
                  } satisfies ResumeSkillCategory,
                ],
              })
            }
          >
            <div className="space-y-2">
              {content.skills.map((sk, idx) => (
                <div
                  key={sk.id}
                  className="group/skill space-y-0.5 break-inside-avoid"
                >
                  <div className="flex items-center justify-between gap-2">
                    <EditableText
                      singleLine
                      value={sk.category}
                      onChange={(category) => {
                        const next = [...content.skills];
                        next[idx] = { ...sk, category };
                        onChange({ ...content, skills: next });
                      }}
                      placeholder="Skill Category"
                      className="font-semibold text-zinc-900"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...content,
                          skills: content.skills.filter((s) => s.id !== sk.id),
                        })
                      }
                      title="Delete skill category"
                      className="print:hidden opacity-0 group-hover/skill:opacity-100 p-0.5 text-zinc-400 hover:text-red-600 shrink-0"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <EditableText
                    value={sk.items.join(", ")}
                    onChange={(val) => {
                      const next = [...content.skills];
                      next[idx] = {
                        ...sk,
                        items: val
                          .split(",")
                          .map((s) => s.trimStart()),
                      };
                      onChange({ ...content, skills: next });
                    }}
                    placeholder="Comma-separated skills..."
                    className="text-inherit"
                  />
                </div>
              ))}
            </div>
          </SortableSectionWrapper>
        );
      }

      if (secId === "education") {
        return (
          <SortableSectionWrapper
            key="education"
            id="education"
            title={sectionTitles.education}
            accentColor={style.accentColor}
            template={template}
            onTitleChange={(t) => updateSectionTitle("education", t)}
            onHide={() => hideSection("education")}
            {...sectionMoveProps("education")}
            addLabel="Add Education"
            onAddItem={() =>
              onChange({
                ...content,
                education: [
                  ...content.education,
                  {
                    id: generateId("edu"),
                    institution: "University Name",
                    degree: "B.S. in Computer Science",
                    graduationDate: "2024",
                    details: "",
                  } satisfies ResumeEducationItem,
                ],
              })
            }
          >
            <div className="space-y-1.5">
              {content.education.map((edu, idx) => (
                <div
                  key={edu.id}
                  className="group/edu flex items-baseline justify-between gap-4"
                >
                  <div className="flex-1">
                    {isTechPro ? (
                      <>
                        <EditableText
                          singleLine
                          value={edu.degree}
                          onChange={(degree) => {
                            const next = [...content.education];
                            next[idx] = { ...edu, degree };
                            onChange({ ...content, education: next });
                          }}
                          className="font-bold text-zinc-900"
                        />
                        <EditableText
                          singleLine
                          value={edu.institution}
                          onChange={(institution) => {
                            const next = [...content.education];
                            next[idx] = { ...edu, institution };
                            onChange({ ...content, education: next });
                          }}
                          className="font-bold text-zinc-900"
                        />
                      </>
                    ) : (
                      <>
                        <EditableText
                          singleLine
                          value={edu.institution}
                          onChange={(institution) => {
                            const next = [...content.education];
                            next[idx] = { ...edu, institution };
                            onChange({ ...content, education: next });
                          }}
                          className="font-bold text-zinc-900"
                        />
                        <EditableText
                          singleLine
                          value={edu.degree}
                          onChange={(degree) => {
                            const next = [...content.education];
                            next[idx] = { ...edu, degree };
                            onChange({ ...content, education: next });
                          }}
                          className="text-zinc-700"
                        />
                      </>
                    )}
                  </div>
                  <div className="ml-auto flex items-center justify-end gap-1 shrink-0 whitespace-nowrap text-right">
                    <span className="print:hidden">
                      <EditableText
                        singleLine
                        inline
                        value={edu.graduationDate}
                        onChange={(graduationDate) => {
                          const next = [...content.education];
                          next[idx] = { ...edu, graduationDate };
                          onChange({ ...content, education: next });
                        }}
                        className="text-right text-[11px] text-zinc-600"
                      />
                    </span>
                    <span className="hidden print:inline text-[11px] text-zinc-600">
                      {formatResumeDate(edu.graduationDate)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...content,
                          education: content.education.filter(
                            (e) => e.id !== edu.id
                          ),
                        })
                      }
                      className="print:hidden opacity-0 group-hover/edu:opacity-100 p-0.5 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </SortableSectionWrapper>
        );
      }

      return null;
    };

    return (
      <div
        ref={ref}
        style={{ color: textColor }}
        className={`mx-auto w-[210mm] min-h-[297mm] bg-white px-[15mm] py-[13mm] shadow-2xl ring-1 ring-zinc-200/80 print:shadow-none print:ring-0 print:w-full print:min-h-0 print:p-0 ${isClassic || isTechPro ? "font-serif" : "font-sans"
          } ${FONT_SIZE_CLASSES[style.fontSize]} ${LINE_SPACING_CLASSES[style.lineSpacing]
          }`}
      >
        {/* Header */}
        <header
          className={`mb-3.5 ${isClassic
            ? "pb-3 border-b-2 border-zinc-900 text-center"
            : isExecutive
              ? "pb-3 border-l-4 pl-3.5 py-0.5"
              : isMinimal
                ? "pb-3 border-b border-zinc-400"
                : isTechPro
                  ? "pb-2 border-b border-zinc-300"
                  : "pb-3 border-b-2"
            }`}
          style={
            isClassic || isMinimal || isTechPro
              ? undefined
              : { borderColor: style.accentColor }
          }
        >
          <EditableText
            singleLine
            value={content.header.fullName}
            onChange={(fullName) =>
              onChange({ ...content, header: { ...content.header, fullName } })
            }
            placeholder="Your Full Name"
            className={`font-bold tracking-tight text-zinc-900 ${isClassic
                ? "text-[22pt] text-center"
                : isTechPro
                  ? "text-[23pt]"
                  : "text-[20pt]"
              }`}
          />
          <EditableText
            singleLine
            value={content.header.title}
            onChange={(title) =>
              onChange({ ...content, header: { ...content.header, title } })
            }
            placeholder="Target Role Title"
            style={
              style.subHeadingColor
                ? { color: style.subHeadingColor }
                : isClassic || isMinimal
                  ? undefined
                  : { color: subHeadingColor }
            }
            className={`${isTechPro ? "font-bold" : "font-medium"} mt-0.5 ${!content.header.title.trim() ? "print:hidden" : ""
              } ${isClassic
                ? "text-[11pt] text-center text-zinc-700"
                : isMinimal
                  ? "text-[11pt] text-zinc-700"
                  : "text-[11pt]"
              }`}
          />

          {/* Interactive Contact Row (Screen) */}
          <div
                    className={`print:hidden mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] text-zinc-600 ${isClassic ? "justify-center" : ""
              }`}
          >
            {(
              [
                { key: "phone", placeholder: "+1 (555) 000-0000" },
                { key: "email", placeholder: "email@example.com" },
                { key: "location", placeholder: "City, State" },
                { key: "linkedin", placeholder: "linkedin.com/in/..." },
                { key: "github", placeholder: "github.com/..." },
                { key: "website", placeholder: "portfolio.dev" },
              ] as const
            ).map((field, idx, arr) => {
              const val = content.header[field.key];
              return (
                <div
                  key={field.key}
                  className="inline-flex items-center gap-2.5"
                >
                  <EditableText
                    singleLine
                    inline
                    value={val}
                    onChange={(nextVal) =>
                      onChange({
                        ...content,
                        header: {
                          ...content.header,
                          [field.key]: nextVal,
                        },
                      })
                    }
                    placeholder={field.placeholder}
                    className="text-zinc-600"
                  />
                  {idx < arr.length - 1 && (
                            <span className="text-zinc-300 select-none">|</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Linear ATS-Safe Contact Line (PDF / Print) */}
          <p
            className={`hidden print:block mt-1.5 text-[10.5px] text-zinc-600 leading-snug ${isClassic ? "text-center" : ""
              }`}
          >
            {(
              [
                { val: content.header.phone, kind: undefined },
                { val: content.header.email, kind: "email" as const },
                { val: content.header.location, kind: undefined },
                { val: content.header.linkedin, kind: "url" as const },
                { val: content.header.github, kind: "url" as const },
                { val: content.header.website, kind: "url" as const },
              ] as Array<{ val: string; kind: "email" | "url" | undefined }>
            )
              .map((item) => ({
                val: sanitizeResumeText(item.val).trim(),
                kind: item.kind,
              }))
              .filter((item) => Boolean(item.val))
              .map((item, idx, arr) => {
                const href = item.kind
                  ? toResumeHref(item.val, item.kind)
                  : null;
                return (
                  <React.Fragment key={`${idx}-${item.val}`}>
                    {href ? (
                      <a
                        href={href}
                        target={item.kind === "email" ? undefined : "_blank"}
                        rel={
                          item.kind === "email"
                            ? undefined
                            : "noopener noreferrer"
                        }
                        className="underline underline-offset-2 text-zinc-700"
                      >
                        {item.val}
                      </a>
                    ) : (
                      <span>{item.val}</span>
                    )}
                    {idx < arr.length - 1 && (
                      <span className="mx-2 text-zinc-400"> | </span>
                    )}
                  </React.Fragment>
                );
              })}
          </p>
        </header>

        {/* Sortable Resume Sections */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleSectionDragEnd}
        >
          <SortableContext
            items={visibleSections}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-3.5">
              {visibleSections.map((secId) => renderSection(secId))}
            </div>
          </SortableContext>
        </DndContext >
      </div >
    );
  }
);
