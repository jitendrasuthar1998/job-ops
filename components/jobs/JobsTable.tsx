"use client";

import { ExternalLink, Target, Users } from "lucide-react";
import { formatShortDate } from "@/lib/utils";
import { JobApplication, JobStatus } from "@/types/job-os";
import { JOB_COLUMNS } from "./KanbanBoard";

interface JobsTableProps {
  jobs: JobApplication[];
  contactCountsByJob: Record<string, number>;
  onMoveStatus: (jobId: string, status: JobStatus) => void;
  onSelectJob: (job: JobApplication) => void;
}

export function JobsTable({
  jobs,
  contactCountsByJob,
  onMoveStatus,
  onSelectJob,
}: JobsTableProps) {
  if (jobs.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-800 p-12 text-center text-sm text-slate-400">
        No matching job applications found.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Role & Company</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Location</th>
              <th className="px-4 py-3 font-medium">Salary</th>
              <th className="px-4 py-3 font-medium">ATS</th>
              <th className="px-4 py-3 font-medium">Contacts</th>
              <th className="px-4 py-3 font-medium">Applied</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {jobs.map((job) => (
              <tr
                key={job.id}
                onClick={() => onSelectJob(job)}
                className="hover:bg-slate-800/40 cursor-pointer transition-colors"
              >
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-100 flex items-center gap-2">
                    <span>{job.role}</span>
                    {job.url && (
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-slate-500 hover:text-indigo-400"
                        title="Open job posting"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                  <div className="text-xs text-indigo-400">{job.company}</div>
                </td>
                <td
                  className="px-4 py-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <select
                    value={job.status}
                    onChange={(e) =>
                      onMoveStatus(job.id, e.target.value as JobStatus)
                    }
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                  >
                    {JOB_COLUMNS.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-xs text-slate-300">
                  {job.location || "—"}
                </td>
                <td className="px-4 py-3 text-xs text-slate-300">
                  {job.salaryRange || "—"}
                </td>
                <td className="px-4 py-3 text-xs">
                  {typeof job.atsScore === "number" ? (
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-400">
                      <Target className="h-3.5 w-3.5" />
                      {job.atsScore}%
                    </span>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    {contactCountsByJob[job.id] ?? 0}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-400">
                  {formatShortDate(job.appliedAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

