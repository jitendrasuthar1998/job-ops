"use client";

import { useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  Building2,
  GripVertical,
  MapPin,
  Target,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { JobApplication, JobStatus } from "@/types/job-os";

export const JOB_COLUMNS: Array<{
  id: JobStatus;
  label: string;
  accent: string;
}> = [
  { id: "wishlist", label: "Wishlist", accent: "border-t-slate-500" },
  { id: "applied", label: "Applied", accent: "border-t-blue-500" },
  { id: "interviewing", label: "Interviewing", accent: "border-t-amber-500" },
  { id: "offer", label: "Offer", accent: "border-t-emerald-500" },
  { id: "rejected", label: "Rejected", accent: "border-t-rose-500" },
];

interface KanbanBoardProps {
  jobs: JobApplication[];
  contactCountsByJob: Record<string, number>;
  onMoveStatus: (jobId: string, status: JobStatus) => void;
  onSelectJob: (job: JobApplication) => void;
}

function JobCard({
  job,
  contactCount,
  onSelect,
  isOverlay = false,
}: {
  job: JobApplication;
  contactCount: number;
  onSelect?: () => void;
  isOverlay?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: job.id,
      disabled: isOverlay,
    });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      onClick={onSelect}
      className={cn(
        "group rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 cursor-pointer transition-colors hover:border-indigo-500/50",
        isDragging && "opacity-40",
        isOverlay && "shadow-2xl border-indigo-500 rotate-1"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-indigo-400 flex items-center gap-1.5 truncate">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{job.company}</span>
          </p>
          <h3 className="text-sm font-semibold text-slate-100 mt-1 line-clamp-2">
            {job.role}
          </h3>
        </div>
        {!isOverlay && (
          <button
            type="button"
            {...listeners}
            {...attributes}
            onClick={(e) => e.stopPropagation()}
            aria-label="Drag job card"
            className="p-1 rounded text-slate-600 hover:text-slate-300 cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
        {job.location && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {job.location}
          </span>
        )}
        {job.salaryRange && (
          <span className="text-slate-300 font-medium">{job.salaryRange}</span>
        )}
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
        <span className="inline-flex items-center gap-1 text-slate-400">
          <Users className="h-3 w-3" />
          {contactCount} contact{contactCount === 1 ? "" : "s"}
        </span>
        {typeof job.atsScore === "number" ? (
          <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-400">
            <Target className="h-3 w-3" />
            {job.atsScore}% ATS
          </span>
        ) : (
          <span className="text-slate-500">No ATS yet</span>
        )}
      </div>
    </div>
  );
}

function KanbanColumn({
  id,
  label,
  accent,
  jobs,
  contactCountsByJob,
  onSelectJob,
}: {
  id: JobStatus;
  label: string;
  accent: string;
  jobs: JobApplication[];
  contactCountsByJob: Record<string, number>;
  onSelectJob: (job: JobApplication) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex flex-col rounded-xl border border-slate-800 border-t-2 bg-slate-900/60 min-h-[460px] w-72 shrink-0",
        accent,
        isOver && "ring-2 ring-indigo-500/60 bg-slate-900"
      )}
    >
      <div className="px-3.5 py-3 border-b border-slate-800/80 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
          {label}
        </span>
        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
          {jobs.length}
        </span>
      </div>

      <div className="p-2.5 space-y-2.5 flex-1">
        {jobs.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            contactCount={contactCountsByJob[job.id] ?? 0}
            onSelect={() => onSelectJob(job)}
          />
        ))}
        {jobs.length === 0 && (
          <div className="h-24 rounded-lg border border-dashed border-slate-800 flex items-center justify-center text-xs text-slate-500">
            Drop job here
          </div>
        )}
      </div>
    </div>
  );
}

export function KanbanBoard({
  jobs,
  contactCountsByJob,
  onMoveStatus,
  onSelectJob,
}: KanbanBoardProps) {
  const [activeJobId, setActiveJobId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  function handleDragStart(event: DragStartEvent) {
    setActiveJobId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveJobId(null);
    const { active, over } = event;
    if (!over) return;

    const jobId = String(active.id);
    const targetStatus = String(over.id) as JobStatus;
    const validStatuses = JOB_COLUMNS.map((c) => c.id);
    if (!validStatuses.includes(targetStatus)) return;

    const job = jobs.find((j) => j.id === jobId);
    if (job && job.status !== targetStatus) {
      onMoveStatus(jobId, targetStatus);
    }
  }

  const activeJob = activeJobId
    ? jobs.find((j) => j.id === activeJobId) ?? null
    : null;

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4">
        {JOB_COLUMNS.map((col) => (
          <KanbanColumn
            key={col.id}
            id={col.id}
            label={col.label}
            accent={col.accent}
            jobs={jobs.filter((j) => j.status === col.id)}
            contactCountsByJob={contactCountsByJob}
            onSelectJob={onSelectJob}
          />
        ))}
      </div>

      <DragOverlay>
        {activeJob ? (
          <JobCard
            job={activeJob}
            contactCount={contactCountsByJob[activeJob.id] ?? 0}
            isOverlay
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

