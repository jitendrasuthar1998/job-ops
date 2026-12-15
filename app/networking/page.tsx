"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  Calendar,
  Edit3,
  ExternalLink,
  Mail,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { EmailWriterModal } from "@/components/jobs/EmailWriterModal";
import {
  ContactModal,
  OUTREACH_STATUS_OPTIONS,
  RELATIONSHIP_OPTIONS,
} from "@/components/networking/ContactModal";
import { OutreachTemplates } from "@/components/networking/OutreachTemplates";
import {
  cn,
  formatShortDate,
  isFollowUpDueOrOverdue,
} from "@/lib/utils";
import { useJobOSStore } from "@/store/useJobOSStore";
import { Contact, OutreachStatus } from "@/types/job-os";

export default function NetworkingPage() {
  const contacts = useJobOSStore((s) => s.contacts);
  const contactOrder = useJobOSStore((s) => s.contactOrder);
  const jobs = useJobOSStore((s) => s.jobs);
  const jobOrder = useJobOSStore((s) => s.jobOrder);

  const addContact = useJobOSStore((s) => s.addContact);
  const updateContact = useJobOSStore((s) => s.updateContact);
  const deleteContact = useJobOSStore((s) => s.deleteContact);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<OutreachStatus | "all">(
    "all"
  );
  const [dueOnly, setDueOnly] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [emailModalTarget, setEmailModalTarget] = useState<{
    contactId: string;
    jobId: string | null;
  } | null>(null);

  const allJobs = useMemo(
    () => jobOrder.map((id) => jobs[id]).filter(Boolean),
    [jobOrder, jobs]
  );

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contactOrder
      .map((id) => contacts[id])
      .filter((c): c is Contact => {
        if (!c) return false;
        if (statusFilter !== "all" && c.outreachStatus !== statusFilter)
          return false;
        if (dueOnly && !isFollowUpDueOrOverdue(c.followUpDate)) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.company.toLowerCase().includes(q) ||
          c.role.toLowerCase().includes(q)
        );
      });
  }, [contactOrder, contacts, search, statusFilter, dueOnly]);

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Networking CRM
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track recruiters, hiring managers, referrals, and follow-up
            reminders linked to your applications.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() =>
              setEmailModalTarget({
                contactId: "",
                jobId: allJobs[0]?.id ?? null,
              })
            }
            className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 px-3.5 py-2 text-sm font-semibold text-indigo-300 transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            AI Write Email
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Contact
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, company, role..."
            className="w-full rounded-lg border border-slate-800 bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as OutreachStatus | "all")
          }
          className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">All Outreach Statuses</option>
          {OUTREACH_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setDueOnly((v) => !v)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
            dueOnly
              ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
              : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700"
          )}
        >
          <AlertCircle className="h-3.5 w-3.5" />
          Follow-ups Due Only
        </button>
      </div>

      {/* Contacts List */}
      {filteredContacts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-12 text-center text-sm text-slate-400">
          No contacts match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredContacts.map((contact) => {
            const isDue = isFollowUpDueOrOverdue(contact.followUpDate);
            const relLabel =
              RELATIONSHIP_OPTIONS.find((r) => r.value === contact.relationship)
                ?.label ?? contact.relationship;

            return (
              <div
                key={contact.id}
                className={cn(
                  "rounded-xl border bg-slate-900/70 p-5 space-y-3",
                  isDue ? "border-amber-500/40" : "border-slate-800"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-white truncate">
                        {contact.name}
                      </h3>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        {relLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 truncate">
                      <Building2 className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                      <span>
                        {contact.role || "Contact"}
                        {contact.company ? ` @ ${contact.company}` : ""}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setEmailModalTarget({
                          contactId: contact.id,
                          jobId: contact.jobIds[0] ?? allJobs[0]?.id ?? null,
                        })
                      }
                      className="p-1.5 rounded-lg text-indigo-400 hover:text-indigo-300 hover:bg-slate-800"
                      title="AI Write Email to this contact"
                    >
                      <Sparkles className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingContact(contact)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                      title="Edit contact"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteContact(contact.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                      title="Delete contact"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Links & Follow-up */}
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                  {contact.email && (
                    <a
                      href={`mailto:${contact.email}`}
                      className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {contact.email}
                    </a>
                  )}
                  {contact.linkedinUrl && (
                    <a
                      href={contact.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      LinkedIn
                    </a>
                  )}
                  {contact.followUpDate && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1",
                        isDue ? "text-amber-300 font-semibold" : "text-slate-400"
                      )}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      Follow up: {formatShortDate(contact.followUpDate)}
                    </span>
                  )}
                </div>

                {/* Linked Jobs */}
                {contact.jobIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {contact.jobIds.map((jid) => {
                      const j = jobs[jid];
                      if (!j) return null;
                      return (
                        <span
                          key={jid}
                          className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-300"
                        >
                          {j.company} — {j.role}
                        </span>
                      );
                    })}
                  </div>
                )}

                {contact.notes && (
                  <p className="text-xs text-slate-400 bg-slate-950/60 rounded-lg p-2.5 border border-slate-800/80">
                    {contact.notes}
                  </p>
                )}

                {/* Inline Outreach Status */}
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    Outreach Stage
                  </span>
                  <select
                    value={contact.outreachStatus}
                    onChange={(e) =>
                      void updateContact(contact.id, {
                        outreachStatus: e.target.value as OutreachStatus,
                      })
                    }
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                  >
                    {OUTREACH_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Outreach Templates */}
      <OutreachTemplates />

      {/* Add Modal */}
      {showAddModal && (
        <ContactModal
          jobs={allJobs}
          onClose={() => setShowAddModal(false)}
          onSave={async (data) => {
            await addContact(data);
          }}
        />
      )}

      {/* Edit Modal */}
      {editingContact && (
        <ContactModal
          initialContact={editingContact}
          jobs={allJobs}
          onClose={() => setEditingContact(null)}
          onSave={async (data) => {
            await updateContact(editingContact.id, data);
          }}
        />
      )}

      {emailModalTarget && (
        <EmailWriterModal
          jobs={allJobs}
          contacts={contactOrder.map((id) => contacts[id]).filter(Boolean)}
          initialJobId={emailModalTarget.jobId}
          initialContactId={emailModalTarget.contactId}
          onClose={() => setEmailModalTarget(null)}
        />
      )}
    </div>
  );
}

