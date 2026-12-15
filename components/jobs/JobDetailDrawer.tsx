"use client";

import Link from "next/link";
import {
  Building2,
  Edit3,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  MessageSquareCode,
  Sparkles,
  Target,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { formatShortDate } from "@/lib/utils";
import { Contact, JobApplication, TailoredResume } from "@/types/job-os";

interface JobDetailDrawerProps {
  job: JobApplication;
  linkedContacts: Contact[];
  linkedResumes: TailoredResume[];
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onWriteEmail: () => void;
}

export function JobDetailDrawer({
  job,
  linkedContacts,
  linkedResumes,
  onClose,
  onEdit,
  onDelete,
  onWriteEmail,
}: JobDetailDrawerProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-400">
              <Building2 className="h-3.5 w-3.5" />
              <span>{job.company}</span>
              <span className="text-slate-600">•</span>
              <span className="uppercase tracking-wider text-slate-300">
                {job.status}
              </span>
            </div>
            <h2 className="text-lg font-bold text-white mt-1">{job.role}</h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onEdit}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              title="Edit job"
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
              title="Delete job"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              title="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Meta pills */}
          <div className="flex flex-wrap gap-2 text-xs">
            {job.location && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-slate-300">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {job.location}
              </span>
            )}
            {job.salaryRange && (
              <span className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-slate-200 font-medium">
                {job.salaryRange}
              </span>
            )}
            {typeof job.atsScore === "number" && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-emerald-300 font-mono font-semibold">
                <Target className="h-3.5 w-3.5" />
                {job.atsScore}% ATS Match
              </span>
            )}
            {job.url && (
              <a
                href={job.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 hover:border-indigo-500/50 px-3 py-1.5 text-indigo-300"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Posting
              </a>
            )}
          </div>

          <div className="text-xs text-slate-400">
            Applied: {formatShortDate(job.appliedAt)} · Updated:{" "}
            {formatShortDate(job.updatedAt)}
          </div>

          {/* Quick Action CTAs */}
            <div className="grid grid-cols-3 gap-2.5">
              <Link
                href={`/resumes?tailorJobId=${job.id}`}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-2.5 text-xs font-semibold text-white transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Tailor Resume
              </Link>
              <button
                type="button"
                onClick={onWriteEmail}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-2.5 text-xs font-semibold text-indigo-300 transition-colors"
              >
                <Mail className="h-3.5 w-3.5" />
                Write Email
              </button>
              <Link
                href={`/interviewer?jobId=${job.id}`}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 hover:border-amber-500/50 px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors"
              >
                <MessageSquareCode className="h-3.5 w-3.5 text-amber-400" />
                Interview
              </Link>
            </div>

            {/* Linked Tailored Resumes */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                Tailored Resumes ({linkedResumes.length})
              </h3>
              {linkedResumes.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No tailored resume yet. Click &ldquo;Tailor Resume&rdquo; above
                  to clone a Master Resume for this role.
                </p>
              ) : (
                <div className="space-y-2">
                  {linkedResumes.map((res) => (
                    <Link
                      key={res.id}
                      href={`/resumes/${res.id}`}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 hover:border-indigo-500/40 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-medium text-slate-200 truncate">
                        {res.title}
                      </span>
                      <span className="font-mono text-emerald-400 shrink-0 ml-2">
                        {res.atsScore}% ATS
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Linked Contacts */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Linked Contacts ({linkedContacts.length})
                </h3>
                <Link
                  href="/networking"
                  className="text-xs text-indigo-400 hover:text-indigo-300"
                >
                  Manage in Networking CRM
                </Link>
              </div>
              {linkedContacts.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No contacts linked to this application yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {linkedContacts.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-200">{c.name}</p>
                        <p className="text-slate-400">
                          {c.role} · {c.relationship.replace("_", " ")}
                        </p>
                      </div>
                      <span className="capitalize rounded-full border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300">
                        {c.outreachStatus.replace("_", " ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Job Description */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Job Description
              </h3>
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-relaxed text-slate-300 whitespace-pre-wrap">
                {job.jdText || "No job description added yet."}
              </div>
            </div>
          </div>
        </div>
      </div>
      );
}

