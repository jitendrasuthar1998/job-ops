"use client";

import { useState } from "react";
import { X } from "lucide-react";
import {
  Contact,
  ContactRelationship,
  JobApplication,
  OutreachStatus,
} from "@/types/job-os";

export const RELATIONSHIP_OPTIONS: Array<{
  value: ContactRelationship;
  label: string;
}> = [
  { value: "recruiter", label: "Recruiter" },
  { value: "hiring_manager", label: "Hiring Manager" },
  { value: "referral", label: "Referral" },
  { value: "peer", label: "Peer / Engineer" },
];

export const OUTREACH_STATUS_OPTIONS: Array<{
  value: OutreachStatus;
  label: string;
}> = [
  { value: "to_reach", label: "To Reach" },
  { value: "contacted", label: "Contacted" },
  { value: "replied", label: "Replied" },
  { value: "coffee_chat", label: "Coffee Chat" },
  { value: "ghosted", label: "Ghosted" },
];

interface ContactModalProps {
  initialContact?: Contact | null;
  jobs: JobApplication[];
  onClose: () => void;
  onSave: (data: Omit<Contact, "id" | "updatedAt">) => Promise<void>;
}

export function ContactModal({
  initialContact,
  jobs,
  onClose,
  onSave,
}: ContactModalProps) {
  const [name, setName] = useState(initialContact?.name ?? "");
  const [role, setRole] = useState(initialContact?.role ?? "");
  const [company, setCompany] = useState(initialContact?.company ?? "");
  const [email, setEmail] = useState(initialContact?.email ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(
    initialContact?.linkedinUrl ?? ""
  );
  const [relationship, setRelationship] = useState<ContactRelationship>(
    initialContact?.relationship ?? "recruiter"
  );
  const [outreachStatus, setOutreachStatus] = useState<OutreachStatus>(
    initialContact?.outreachStatus ?? "to_reach"
  );
  const [followUpDate, setFollowUpDate] = useState(
    initialContact?.followUpDate ?? ""
  );
  const [jobIds, setJobIds] = useState<string[]>(initialContact?.jobIds ?? []);
  const [notes, setNotes] = useState(initialContact?.notes ?? "");
  const [saving, setSaving] = useState(false);

  function toggleJob(jobId: string) {
    setJobIds((prev) =>
      prev.includes(jobId)
        ? prev.filter((id) => id !== jobId)
        : [...prev, jobId]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    await onSave({
      name: name.trim(),
      role: role.trim(),
      company: company.trim(),
      email: email.trim(),
      linkedinUrl: linkedinUrl.trim(),
      relationship,
      outreachStatus,
      followUpDate: followUpDate || null,
      jobIds,
      notes: notes.trim(),
    });
    setSaving(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">
            {initialContact ? "Edit Contact" : "Add Contact"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4 overflow-y-auto flex-1"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Maya Lin"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Company
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Vercel"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Role / Title
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Staff Technical Recruiter"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="maya@company.com"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Relationship
              </label>
              <select
                value={relationship}
                onChange={(e) =>
                  setRelationship(e.target.value as ContactRelationship)
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {RELATIONSHIP_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Outreach Status
              </label>
              <select
                value={outreachStatus}
                onChange={(e) =>
                  setOutreachStatus(e.target.value as OutreachStatus)
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {OUTREACH_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Follow-up Date
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              LinkedIn URL
            </label>
            <input
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {jobs.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Link to Job Applications
              </label>
              <div className="max-h-32 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 space-y-1.5">
                {jobs.map((job) => (
                  <label
                    key={job.id}
                    className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer hover:bg-slate-900 p-1 rounded"
                  >
                    <input
                      type="checkbox"
                      checked={jobIds.includes(job.id)}
                      onChange={() => toggleJob(job.id)}
                      className="rounded border-slate-700 bg-slate-900 text-indigo-600"
                    />
                    <span className="font-medium text-indigo-400">
                      {job.company}
                    </span>
                    <span className="text-slate-400 truncate">
                      — {job.role}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Context, conversation highlights, next steps..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-4 py-2 text-sm font-semibold text-white"
            >
              {saving
                ? "Saving..."
                : initialContact
                ? "Save Changes"
                : "Add Contact"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

