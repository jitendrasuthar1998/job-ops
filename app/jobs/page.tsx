"use client";

import { useMemo, useState } from "react";
import { Kanban, Plus, Search, Table2 } from "lucide-react";
import { EmailWriterModal } from "@/components/jobs/EmailWriterModal";
import { JOB_COLUMNS, KanbanBoard } from "@/components/jobs/KanbanBoard";
import { JobsTable } from "@/components/jobs/JobsTable";
import { JobModal } from "@/components/jobs/JobModal";
import { JobDetailDrawer } from "@/components/jobs/JobDetailDrawer";
import { useJobOSStore } from "@/store/useJobOSStore";
import { JobApplication, JobStatus } from "@/types/job-os";

export default function JobsPage() {
  const jobs = useJobOSStore((s) => s.jobs);
  const jobOrder = useJobOSStore((s) => s.jobOrder);
  const contacts = useJobOSStore((s) => s.contacts);
  const contactOrder = useJobOSStore((s) => s.contactOrder);
  const tailoredResumes = useJobOSStore((s) => s.tailoredResumes);
  const tailoredResumeOrder = useJobOSStore((s) => s.tailoredResumeOrder);

  const addJob = useJobOSStore((s) => s.addJob);
  const updateJob = useJobOSStore((s) => s.updateJob);
  const moveJobStatus = useJobOSStore((s) => s.moveJobStatus);
  const deleteJob = useJobOSStore((s) => s.deleteJob);

  const [view, setView] = useState<"kanban" | "table">("kanban");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<JobStatus | "all">("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingJob, setEditingJob] = useState<JobApplication | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [emailModalJobId, setEmailModalJobId] = useState<string | null>(null);

  const allJobs = useMemo(
    () => jobOrder.map((id) => jobs[id]).filter(Boolean),
    [jobOrder, jobs]
  );

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allJobs.filter((j) => {
      if (statusFilter !== "all" && j.status !== statusFilter) return false;
      if (!q) return true;
      return (
        j.company.toLowerCase().includes(q) ||
        j.role.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q)
      );
    });
  }, [allJobs, search, statusFilter]);

  const contactCountsByJob = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cid of contactOrder) {
      const c = contacts[cid];
      if (!c) continue;
      for (const jid of c.jobIds) {
        counts[jid] = (counts[jid] ?? 0) + 1;
      }
    }
    return counts;
  }, [contactOrder, contacts]);

  const selectedJob = selectedJobId ? jobs[selectedJobId] ?? null : null;

  const selectedLinkedContacts = useMemo(() => {
    if (!selectedJob) return [];
    return contactOrder
      .map((id) => contacts[id])
      .filter((c) => c && c.jobIds.includes(selectedJob.id));
  }, [selectedJob, contactOrder, contacts]);

  const selectedLinkedResumes = useMemo(() => {
    if (!selectedJob) return [];
    return tailoredResumeOrder
      .map((id) => tailoredResumes[id])
      .filter((r) => r && r.jobId === selectedJob.id);
  }, [selectedJob, tailoredResumeOrder, tailoredResumes]);

  return (
    <div className="p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Job Search CRM
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Drag applications across stages or switch to Table view for quick
            filtering.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition-colors self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Add Job
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, role, location..."
              className="w-full rounded-lg border border-slate-800 bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as JobStatus | "all")
            }
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {JOB_COLUMNS.map((col) => (
              <option key={col.id} value={col.id}>
                {col.label}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-1 self-start">
          <button
            type="button"
            onClick={() => setView("kanban")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              view === "kanban"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Kanban className="h-3.5 w-3.5" />
            Kanban
          </button>
          <button
            type="button"
            onClick={() => setView("table")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              view === "table"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Table
          </button>
        </div>
      </div>

      {/* Board / Table */}
      {view === "kanban" ? (
        <KanbanBoard
          jobs={filteredJobs}
          contactCountsByJob={contactCountsByJob}
          onMoveStatus={(id, status) => void moveJobStatus(id, status)}
          onSelectJob={(job) => setSelectedJobId(job.id)}
        />
      ) : (
        <JobsTable
          jobs={filteredJobs}
          contactCountsByJob={contactCountsByJob}
          onMoveStatus={(id, status) => void moveJobStatus(id, status)}
          onSelectJob={(job) => setSelectedJobId(job.id)}
        />
      )}

      {/* Add Modal */}
      {showAddModal && (
        <JobModal
          onClose={() => setShowAddModal(false)}
          onSave={async (data) => {
            await addJob(data);
          }}
        />
      )}

      {/* Edit Modal */}
      {editingJob && (
        <JobModal
          initialJob={editingJob}
          onClose={() => setEditingJob(null)}
          onSave={async (data) => {
            await updateJob(editingJob.id, data);
          }}
        />
      )}

      {/* Detail Drawer */}
      {selectedJob && (
        <JobDetailDrawer
          job={selectedJob}
          linkedContacts={selectedLinkedContacts}
          linkedResumes={selectedLinkedResumes}
          onClose={() => setSelectedJobId(null)}
          onEdit={() => setEditingJob(selectedJob)}
          onWriteEmail={() => setEmailModalJobId(selectedJob.id)}
          onDelete={async () => {
            const id = selectedJob.id;
            setSelectedJobId(null);
            await deleteJob(id);
          }}
        />
      )}

      {/* AI Email Writer Modal */}
      {emailModalJobId && (
        <EmailWriterModal
          jobs={allJobs}
          contacts={contactOrder.map((id) => contacts[id]).filter(Boolean)}
          initialJobId={emailModalJobId}
          onClose={() => setEmailModalJobId(null)}
        />
      )}
    </div>
  );
}

