"use client";

import { forwardRef } from "react";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { generateId } from "@/lib/utils";
import {
  ResumeContent,
  ResumeExperienceItem,
  ResumeProjectItem,
} from "@/types/job-os";
import { EditableText } from "./EditableText";

interface ResumeA4CanvasProps {
  content: ResumeContent;
  onChange: (next: ResumeContent) => void;
}

function SortableExperienceBlock({
  item,
  onUpdate,
  onDelete,
}: {
  item: ResumeExperienceItem;
  onUpdate: (next: ResumeExperienceItem) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative pl-1 break-inside-avoid ${
        isDragging ? "opacity-50" : ""
      }`}
    >
      {/* Hover Controls */}
      <div className="print:hidden opacity-0 group-hover:opacity-100 transition-opacity absolute -left-7 top-0.5 flex flex-col items-center gap-1">
        <button
          type="button"
          {...attributes}
          {...listeners}
          title="Drag to reorder"
          className="p-0.5 rounded text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          title="Remove experience"
          className="p-0.5 rounded text-slate-400 hover:text-rose-600"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex items-baseline justify-between gap-4">
        <div className="flex-1 min-w-0">
          <EditableText
            singleLine
            value={item.role}
            onChange={(role) => onUpdate({ ...item, role })}
            placeholder="Role Title"
            className="text-[11pt] font-bold text-slate-900 leading-snug"
          />
        </div>
        <div className="flex items-center gap-1 shrink-0 text-[9.5pt] text-slate-600">
          <div className="w-20">
            <EditableText
              singleLine
              value={item.startDate}
              onChange={(startDate) => onUpdate({ ...item, startDate })}
              placeholder="2023-01"
              className="text-right text-[9.5pt] text-slate-600"
            />
          </div>
          <span>–</span>
          <div className="w-20">
            <EditableText
              singleLine
              value={item.endDate}
              onChange={(endDate) => onUpdate({ ...item, endDate })}
              placeholder="Present"
              className="text-left text-[9.5pt] text-slate-600"
            />
          </div>
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-4 mb-1">
        <div className="flex-1">
          <EditableText
            singleLine
            value={item.company}
            onChange={(company) => onUpdate({ ...item, company })}
            placeholder="Company Name"
            className="text-[10pt] font-semibold text-slate-700 leading-snug"
          />
        </div>
        <div className="w-40 shrink-0">
          <EditableText
            singleLine
            value={item.location}
            onChange={(location) => onUpdate({ ...item, location })}
            placeholder="Location"
            className="text-right text-[9.5pt] text-slate-600"
          />
        </div>
      </div>

      <ul className="list-disc pl-5 space-y-0.5">
        {item.bullets.map((bullet, bIdx) => (
          <li key={bullet.id} className="group/bullet relative text-[9.5pt] leading-[1.4] text-slate-800">
            <div className="flex items-start gap-1">
              <EditableText
                value={bullet.text}
                onChange={(text) => {
                  const nextBullets = [...item.bullets];
                  nextBullets[bIdx] = { ...bullet, text };
                  onUpdate({ ...item, bullets: nextBullets });
                }}
                placeholder="Describe measurable impact..."
                className="text-[9.5pt] leading-[1.4] text-slate-800"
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
                className="print:hidden opacity-0 group-hover/bullet:opacity-100 p-0.5 text-slate-400 hover:text-rose-600 shrink-0"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() =>
          onUpdate({
            ...item,
            bullets: [
              ...item.bullets,
              { id: generateId("b"), text: "Quantified achievement..." },
            ],
          })
        }
        className="print:hidden opacity-0 group-hover:opacity-100 mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-800 transition-opacity"
      >
        <Plus className="h-3 w-3" /> Add bullet
      </button>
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
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative pl-1 break-inside-avoid ${
        isDragging ? "opacity-50" : ""
      }`}
    >
      <div className="print:hidden opacity-0 group-hover:opacity-100 transition-opacity absolute -left-7 top-0.5 flex flex-col items-center gap-1">
        <button
          type="button"
          {...attributes}
          {...listeners}
          title="Drag to reorder"
          className="p-0.5 rounded text-slate-400 hover:text-slate-700 cursor-grab"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          title="Remove project"
          className="p-0.5 rounded text-slate-400 hover:text-rose-600"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex items-baseline justify-between gap-4">
        <div className="flex-1">
          <EditableText
            singleLine
            value={item.name}
            onChange={(name) => onUpdate({ ...item, name })}
            placeholder="Project Name"
            className="text-[10.5pt] font-bold text-slate-900"
          />
        </div>
        <div className="w-56 shrink-0">
          <EditableText
            singleLine
            value={item.techStack}
            onChange={(techStack) => onUpdate({ ...item, techStack })}
            placeholder="Tech Stack"
            className="text-right text-[9pt] italic text-slate-600"
          />
        </div>
      </div>

      <ul className="list-disc pl-5 space-y-0.5 mt-0.5">
        {item.bullets.map((bullet, bIdx) => (
          <li key={bullet.id} className="group/bullet text-[9.5pt] leading-[1.4] text-slate-800">
            <div className="flex items-start gap-1">
              <EditableText
                value={bullet.text}
                onChange={(text) => {
                  const nextBullets = [...item.bullets];
                  nextBullets[bIdx] = { ...bullet, text };
                  onUpdate({ ...item, bullets: nextBullets });
                }}
                placeholder="Project highlight..."
                className="text-[9.5pt] leading-[1.4] text-slate-800"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    ...item,
                    bullets: item.bullets.filter((b) => b.id !== bullet.id),
                  })
                }
                className="print:hidden opacity-0 group-hover/bullet:opacity-100 p-0.5 text-slate-400 hover:text-rose-600 shrink-0"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const ResumeA4Canvas = forwardRef<HTMLDivElement, ResumeA4CanvasProps>(
  function ResumeA4Canvas({ content, onChange }, ref) {
    const sensors = useSensors(
      useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
    );

    function handleExperienceDragEnd(event: DragEndEvent) {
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
    }

    function handleProjectDragEnd(event: DragEndEvent) {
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
    }

    return (
      <div
        ref={ref}
        className="w-[210mm] min-h-[297mm] bg-white text-slate-900 shadow-2xl px-[16mm] py-[14mm] mx-auto print:shadow-none print:w-full print:min-h-0 print:p-0 font-sans"
      >
        {/* Header */}
        <header className="border-b-2 border-slate-900 pb-3 mb-4">
          <EditableText
            singleLine
            value={content.header.fullName}
            onChange={(fullName) =>
              onChange({ ...content, header: { ...content.header, fullName } })
            }
            placeholder="Your Full Name"
            className="text-[20pt] font-bold tracking-tight text-slate-900 leading-tight"
          />
          <EditableText
            singleLine
            value={content.header.title}
            onChange={(title) =>
              onChange({ ...content, header: { ...content.header, title } })
            }
            placeholder="Target Role Title"
            className="text-[11pt] font-medium text-slate-700 mt-0.5"
          />
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1 text-[8.5pt] text-slate-600">
            <EditableText
              singleLine
              value={content.header.email}
              onChange={(email) =>
                onChange({ ...content, header: { ...content.header, email } })
              }
              placeholder="email@example.com"
              className="text-[8.5pt] text-slate-600"
            />
            <EditableText
              singleLine
              value={content.header.phone}
              onChange={(phone) =>
                onChange({ ...content, header: { ...content.header, phone } })
              }
              placeholder="+1 (555) 000-0000"
              className="text-[8.5pt] text-slate-600"
            />
            <EditableText
              singleLine
              value={content.header.location}
              onChange={(location) =>
                onChange({
                  ...content,
                  header: { ...content.header, location },
                })
              }
              placeholder="City, State"
              className="text-[8.5pt] text-slate-600"
            />
            <EditableText
              singleLine
              value={content.header.linkedin}
              onChange={(linkedin) =>
                onChange({
                  ...content,
                  header: { ...content.header, linkedin },
                })
              }
              placeholder="linkedin.com/in/..."
              className="text-[8.5pt] text-slate-600"
            />
          </div>
        </header>

        {/* Summary */}
        <section className="mb-4">
          <h2 className="text-[10pt] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
            Summary
          </h2>
          <EditableText
            value={content.summary}
            onChange={(summary) => onChange({ ...content, summary })}
            placeholder="Write a concise 2-3 sentence summary aligned with the target role..."
            className="text-[9.5pt] leading-[1.45] text-slate-800"
          />
        </section>

        {/* Experience */}
        <section className="mb-4">
          <div className="flex items-center justify-between border-b border-slate-300 pb-0.5 mb-2">
            <h2 className="text-[10pt] font-bold uppercase tracking-wider text-slate-900">
              Experience
            </h2>
            <button
              type="button"
              onClick={() =>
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
              className="print:hidden inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-800"
            >
              <Plus className="h-3 w-3" /> Add Experience
            </button>
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleExperienceDragEnd}
          >
            <SortableContext
              items={content.experience.map((e) => e.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {content.experience.map((exp, idx) => (
                  <SortableExperienceBlock
                    key={exp.id}
                    item={exp}
                    onUpdate={(nextItem) => {
                      const next = [...content.experience];
                      next[idx] = nextItem;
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
        </section>

        {/* Projects */}
        <section className="mb-4">
          <div className="flex items-center justify-between border-b border-slate-300 pb-0.5 mb-2">
            <h2 className="text-[10pt] font-bold uppercase tracking-wider text-slate-900">
              Projects
            </h2>
            <button
              type="button"
              onClick={() =>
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
              className="print:hidden inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-800"
            >
              <Plus className="h-3 w-3" /> Add Project
            </button>
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleProjectDragEnd}
          >
            <SortableContext
              items={content.projects.map((p) => p.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2.5">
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
        </section>

        {/* Skills */}
        <section className="mb-4 break-inside-avoid">
          <div className="flex items-center justify-between border-b border-slate-300 pb-0.5 mb-1.5">
            <h2 className="text-[10pt] font-bold uppercase tracking-wider text-slate-900">
              Skills
            </h2>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...content,
                  skills: [
                    ...content.skills,
                    {
                      id: generateId("sk"),
                      category: "Tools",
                      items: ["Docker", "Git"],
                    },
                  ],
                })
              }
              className="print:hidden inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-800"
            >
              <Plus className="h-3 w-3" /> Add Category
            </button>
          </div>

          <div className="space-y-1">
            {content.skills.map((sk, idx) => (
              <div
                key={sk.id}
                className="group flex items-baseline gap-2 text-[9.5pt]"
              >
                <div className="w-40 shrink-0">
                  <EditableText
                    singleLine
                    value={sk.category}
                    onChange={(category) => {
                      const next = [...content.skills];
                      next[idx] = { ...sk, category };
                      onChange({ ...content, skills: next });
                    }}
                    className="font-semibold text-slate-900 text-[9.5pt]"
                  />
                </div>
                <div className="flex-1">
                  <EditableText
                    singleLine
                    value={sk.items.join(", ")}
                    onChange={(val) => {
                      const next = [...content.skills];
                      next[idx] = {
                        ...sk,
                        items: val
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      };
                      onChange({ ...content, skills: next });
                    }}
                    placeholder="Comma-separated skills..."
                    className="text-[9.5pt] text-slate-800"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...content,
                      skills: content.skills.filter((s) => s.id !== sk.id),
                    })
                  }
                  className="print:hidden opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Education */}
        <section className="break-inside-avoid">
          <h2 className="text-[10pt] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
            Education
          </h2>
          <div className="space-y-1.5">
            {content.education.map((edu, idx) => (
              <div key={edu.id} className="flex items-baseline justify-between gap-4">
                <div className="flex-1">
                  <EditableText
                    singleLine
                    value={edu.institution}
                    onChange={(institution) => {
                      const next = [...content.education];
                      next[idx] = { ...edu, institution };
                      onChange({ ...content, education: next });
                    }}
                    className="text-[10pt] font-bold text-slate-900"
                  />
                  <EditableText
                    singleLine
                    value={edu.degree}
                    onChange={(degree) => {
                      const next = [...content.education];
                      next[idx] = { ...edu, degree };
                      onChange({ ...content, education: next });
                    }}
                    className="text-[9.5pt] text-slate-700"
                  />
                </div>
                <div className="w-24 shrink-0">
                  <EditableText
                    singleLine
                    value={edu.graduationDate}
                    onChange={(graduationDate) => {
                      const next = [...content.education];
                      next[idx] = { ...edu, graduationDate };
                      onChange({ ...content, education: next });
                    }}
                    className="text-right text-[9.5pt] text-slate-600"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }
);

