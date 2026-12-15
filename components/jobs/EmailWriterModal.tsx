"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  Sparkles,
  X,
} from "lucide-react";
import { Contact, JobApplication } from "@/types/job-os";

interface EmailWriterModalProps {
  jobs: JobApplication[];
  contacts: Contact[];
  initialJobId?: string | null;
  initialContactId?: string | null;
  onClose: () => void;
}

const EMAIL_TYPES = [
  { value: "recruiter_outreach", label: "Recruiter / Hiring Manager Outreach" },
  { value: "cold_application", label: "Cold Application Cover Email" },
  { value: "referral_request", label: "Warm Referral Request" },
  { value: "follow_up", label: "Application / Interview Follow-Up" },
  { value: "thank_you", label: "Post-Interview Thank You" },
] as const;

const TONES = [
  { value: "concise_direct", label: "Concise & Direct" },
  { value: "warm_professional", label: "Warm & Professional" },
  { value: "enthusiastic", label: "Enthusiastic" },
] as const;

export function EmailWriterModal({
  jobs,
  contacts,
  initialJobId,
  initialContactId,
  onClose,
}: EmailWriterModalProps) {
  const [jobId, setJobId] = useState(
    initialJobId && jobs.some((j) => j.id === initialJobId)
      ? initialJobId
      : jobs[0]?.id ?? ""
  );
  const [contactId, setContactId] = useState(initialContactId ?? "");
  const [emailType, setEmailType] = useState<string>("recruiter_outreach");
  const [tone, setTone] = useState<string>("concise_direct");
  const [customNotes, setCustomNotes] = useState("");

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<"subject" | "body" | "all" | null>(
    null
  );

  const selectedContact = contacts.find((c) => c.id === contactId) ?? null;

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!jobId) {
      setError("Please select a job application.");
      return;
    }

    setError(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/email/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId,
          contactId: contactId || null,
          emailType,
          tone,
          customNotes,
        }),
      });

      const data = (await res.json()) as {
        subject?: string;
        body?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Failed to generate email.");
        setGenerating(false);
        return;
      }

      setSubject(data.subject ?? "");
      setBody(data.body ?? "");
    } catch {
      setError("Network error while generating email.");
    } finally {
      setGenerating(false);
    }
  }

  async function copyText(
    field: "subject" | "body" | "all",
    text: string
  ) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // ignore
    }
  }

  const mailtoHref = `mailto:${encodeURIComponent(
    selectedContact?.email ?? ""
  )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-indigo-400" />
            <div>
              <h2 className="text-base font-semibold text-white">
                AI Job Email Writer
              </h2>
              <p className="text-[11px] text-slate-400">
                Drafts personalized outreach using your Job Description &amp;
                Resume highlights
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleGenerate} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Target Job *
                </label>
                <select
                  required
                  value={jobId}
                  onChange={(e) => setJobId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  {jobs.length === 0 ? (
                    <option value="">No jobs yet — add one in CRM</option>
                  ) : (
                    jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.company} — {j.role}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Recipient Contact (optional)
                </label>
                <select
                  value={contactId}
                  onChange={(e) => setContactId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">General Hiring Team / Recruiter</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.role || c.relationship}
                      {c.company ? ` @ ${c.company}` : ""})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Email Purpose
                </label>
                <select
                  value={emailType}
                  onChange={(e) => setEmailType(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  {EMAIL_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Tone
                </label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  {TONES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Extra Note / Specific Point to Mention (optional)
              </label>
              <input
                type="text"
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="e.g. Mention my open-source profiler or immediate availability"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={generating || !jobId}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white transition-colors"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Drafting Email...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    {body ? "Regenerate Email" : "Generate Email"}
                  </>
                )}
              </button>
            </div>
          </form>

          {(subject || body) && (
            <div className="border-t border-slate-800 pt-4 space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-300">
                    Subject
                  </label>
                  <button
                    type="button"
                    onClick={() => void copyText("subject", subject)}
                    className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300"
                  >
                    {copiedField === "subject" ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy Subject
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-300">
                    Email Body
                  </label>
                  <button
                    type="button"
                    onClick={() => void copyText("body", body)}
                    className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300"
                  >
                    {copiedField === "body" ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy Body
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs leading-relaxed text-slate-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    void copyText("all", `Subject: ${subject}\n\n${body}`)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200"
                >
                  {copiedField === "all" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied Full Email!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Full Email
                    </>
                  )}
                </button>

                <a
                  href={mailtoHref}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open in Mail App
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

