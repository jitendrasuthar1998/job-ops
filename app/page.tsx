"use client";

  import Link from "next/link";
  import {
    ArrowRight,
    Briefcase,
    CheckCircle2,
    Clock,
    Database,
    FileText,
    Kanban,
    MessageSquareCode,
    Sparkles,
    Target,
    Users,
  } from "lucide-react";
  import { formatShortDate, isFollowUpDueOrOverdue } from "@/lib/utils";
  import { useJobOSStore } from "@/store/useJobOSStore";
  import { JobStatus } from "@/types/job-os";

  const STATUS_BADGE: Record<JobStatus, string> = {
    wishlist: "bg-slate-800 text-slate-300 border-slate-700",
    applied: "bg-blue-500/15 text-blue-300 border-blue-500/30",
    interviewing: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    offer: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    rejected: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  };

  export default function DashboardPage() {
    const user = useJobOSStore((s) => s.user);
    const jobs = useJobOSStore((s) => s.jobs);
    const jobOrder = useJobOSStore((s) => s.jobOrder);
    const contacts = useJobOSStore((s) => s.contacts);
    const contactOrder = useJobOSStore((s) => s.contactOrder);
    const baseResumeOrder = useJobOSStore((s) => s.baseResumeOrder);
    const tailoredResumeOrder = useJobOSStore((s) => s.tailoredResumeOrder);
    const isLoading = useJobOSStore((s) => s.isLoading);
    const loadSampleData = useJobOSStore((s) => s.loadSampleData);

    const jobList = jobOrder.map((id) => jobs[id]).filter(Boolean);
    const contactList = contactOrder.map((id) => contacts[id]).filter(Boolean);

    const interviewingCount = jobList.filter(
      (j) => j.status === "interviewing"
    ).length;
    const offerCount = jobList.filter((j) => j.status === "offer").length;

    const scoredJobs = jobList.filter((j) => typeof j.atsScore === "number");
    const avgAts =
      scoredJobs.length > 0
        ? Math.round(
          scoredJobs.reduce((acc, j) => acc + (j.atsScore ?? 0), 0) /
          scoredJobs.length
        )
        : null;

    const dueFollowUps = contactList.filter((c) =>
      isFollowUpDueOrOverdue(c.followUpDate)
    );

    return (
              <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-white">
                      Welcome back, {user?.name?.split(" ")[0] ?? "there"}
                    </h1>
                      <p className="text-sm text-slate-400 mt-1">
                        Your real-time career pipeline, tailored resumes, and networking
                        follow-ups synced to PostgreSQL.
                      </p>
                  </div>

        <div className="flex items-center gap-3">
                      {jobList.length === 0 && (
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => void loadSampleData()}
                          className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 px-3.5 py-2 text-xs font-semibold text-indigo-300 transition-colors"
                        >
                          <Database className="h-4 w-4" />
                          Load Sample Pipeline
                        </button>
                      )}
                      <Link
                        href="/jobs"
                        className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition-colors"
                      >
                      <Kanban className="h-4 w-4" />
                      Open Job CRM
                    </Link>
                  </div>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                    <span>Total Applications</span>
                    <Briefcase className="h-4 w-4 text-indigo-400" />
                  </div>
                  <div className="mt-2 text-3xl font-bold text-white">
                    {jobList.length}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {offerCount} offer{offerCount === 1 ? "" : "s"} received
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                    <span>Active Interviews</span>
                    <Sparkles className="h-4 w-4 text-amber-400" />
                  </div>
                  <div className="mt-2 text-3xl font-bold text-white">
                    {interviewingCount}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Currently in interview loops
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                    <span>Avg Tailored ATS</span>
                    <Target className="h-4 w-4 text-emerald-400" />
                  </div>
                  <div className="mt-2 text-3xl font-bold text-white">
                    {avgAts !== null ? `${avgAts}%` : "—"}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {tailoredResumeOrder.length} tailored · {baseResumeOrder.length}{" "}
                    master
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                    <span>Follow-ups Due</span>
                    <Clock className="h-4 w-4 text-rose-400" />
                  </div>
                  <div className="mt-2 text-3xl font-bold text-white">
                    {dueFollowUps.length}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Out of {contactList.length} total contacts
                  </p>
                </div>
              </div>

              {/* Main Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Applications */}
                <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-semibold text-white">
                      Recent Applications
                    </h2>
                    <Link
                      href="/jobs"
                      className="text-xs font-medium text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1"
                    >
                      View all <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {jobList.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-800 p-8 text-center">
                      <p className="text-sm text-slate-400">
                        No job applications yet. Add your first job in the CRM or load
                        the sample pipeline above.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-800/80">
                      {jobList.slice(0, 5).map((job) => (
                        <div
                          key={job.id}
                          className="py-3 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-100 truncate">
                              {job.role}
                            </p>
                            <p className="text-xs text-slate-400 truncate">
                              {job.company} · {job.location || "Remote"}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            {typeof job.atsScore === "number" && (
                              <span className="text-xs font-mono text-emerald-400">
                                {job.atsScore}% ATS
                              </span>
                            )}
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border capitalize ${STATUS_BADGE[job.status]
                                }`}
                            >
                              {job.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Networking Follow-ups & Quick Links */}
                <div className="space-y-6">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-sm font-semibold text-white">
                        Follow-ups Needed
                      </h2>
                      <Link
                        href="/networking"
                        className="text-xs font-medium text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1"
                      >
                        CRM <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>

                    {dueFollowUps.length === 0 ? (
                      <div className="flex items-center gap-2 text-xs text-slate-400 py-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        <span>All networking follow-ups are up to date.</span>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {dueFollowUps.slice(0, 4).map((c) => (
                          <div
                            key={c.id}
                            className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3"
                          >
                            <p className="text-xs font-semibold text-slate-100">
                              {c.name} ·{" "}
                              <span className="text-slate-400 font-normal">
                                {c.company}
                              </span>
                            </p>
                            <p className="text-[11px] text-amber-300 mt-1">
                              Due: {formatShortDate(c.followUpDate)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-2.5">
                    <h2 className="text-sm font-semibold text-white mb-2">
                      Quick Modules
                    </h2>
                    <Link
                      href="/resumes"
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 hover:border-indigo-500/40 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-indigo-400" />
                        Resume Hub & WYSIWYG Editor
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                    </Link>
                    <Link
                      href="/networking"
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 hover:border-indigo-500/40 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-emerald-400" />
                        Networking Contacts
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                    </Link>
                    <Link
                      href="/interviewer"
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 hover:border-indigo-500/40 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <MessageSquareCode className="h-4 w-4 text-amber-400" />
                        AI Mock Interviewer
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                    </Link>
                  </div>
                </div>
              </div>
          </div>
          );
}
