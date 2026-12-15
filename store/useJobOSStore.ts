"use client";

import { create } from "zustand";
import { deepClone } from "@/lib/utils";
import {
  AuthUser,
  BaseResume,
  Contact,
  InterviewMode,
  InterviewScorecard,
  InterviewSession,
  InterviewTurn,
  JobApplication,
  JobStatus,
  KnowledgeDoc,
  ResumeContent,
  TailoredResume,
} from "@/types/job-os";

export interface JobOSState {
  user: AuthUser | null;
  hasBootstrapped: boolean;
  isLoading: boolean;
  syncError: string | null;

  jobs: Record<string, JobApplication>;
  jobOrder: string[];
  contacts: Record<string, Contact>;
  contactOrder: string[];
  baseResumes: Record<string, BaseResume>;
  baseResumeOrder: string[];
  tailoredResumes: Record<string, TailoredResume>;
  tailoredResumeOrder: string[];
  interviewSessions: Record<string, InterviewSession>;
  interviewSessionOrder: string[];
  knowledgeDocs: Record<string, KnowledgeDoc>;
  knowledgeDocOrder: string[];

  bootstrap: () => Promise<boolean>;
  setUser: (user: AuthUser | null) => void;
  logout: () => Promise<void>;
  loadSampleData: () => Promise<void>;

  // Jobs
  addJob: (
    input: Omit<JobApplication, "id" | "atsScore" | "updatedAt">
  ) => Promise<string | null >;
updateJob: (id: string, patch: Partial<JobApplication>) => Promise<void>;
moveJobStatus: (id: string, status: JobStatus) => Promise<void>;
deleteJob: (id: string) => Promise<void>;

// Contacts
addContact: (input: Omit<Contact, "id" | "updatedAt">) => Promise<string | null>;
updateContact: (id: string, patch: Partial<Contact>) => Promise<void>;
deleteContact: (id: string) => Promise<void>;
toggleContactJobLink: (contactId: string, jobId: string) => Promise<void>;

// Resumes
addBaseResume: (title: string, content: ResumeContent) => Promise<string | null>;
updateBaseResume: (
  id: string,
  patch: Partial<Pick<BaseResume, "title" | "content">>
  ) => Promise<void>;
deleteBaseResume: (id: string) => Promise<void>;
cloneResumeForJob: (
  sourceResumeId: string,
  jobId: string
) => Promise<string | null>;
updateTailoredResumeContent: (
  id: string,
  content: ResumeContent,
  atsScore?: number
) => Promise<void>;
updateTailoredResumeTitle: (id: string, title: string) => Promise<void>;
deleteTailoredResume: (id: string) => Promise<void>;
syncAtsScore: (tailoredResumeId: string, score: number) => void;

// Interview Sessions
createInterviewSession: (
  jobId: string,
  tailoredResumeId: string | null,
  mode: InterviewMode
  ) => Promise<string | null>;
appendInterviewTurn: (sessionId: string, turn: InterviewTurn) => void;
updateLastInterviewTurn: (
  sessionId: string,
  patch: Partial<InterviewTurn>
) => void;
setInterviewScorecard: (
  sessionId: string,
  scorecard: InterviewScorecard
) => void;
deleteInterviewSession: (sessionId: string) => Promise<void>;

  // Knowledge Base (CAR Statements & Docs)
  addKnowledgeDoc: (input: Omit<KnowledgeDoc, "id" | "updatedAt">) => Promise<string | null>;
  updateKnowledgeDoc: (id: string, patch: Partial<KnowledgeDoc>) => Promise<void>;
  deleteKnowledgeDoc: (id: string) => Promise<void>;
}

const emptyWorkspace = {
  jobs: {} as Record<string, JobApplication>,
  jobOrder: [] as string[],
  contacts: {} as Record<string, Contact>,
  contactOrder: [] as string[],
  baseResumes: {} as Record<string, BaseResume>,
  baseResumeOrder: [] as string[],
  tailoredResumes: {} as Record<string, TailoredResume>,
  tailoredResumeOrder: [] as string[],
  interviewSessions: {} as Record<string, InterviewSession>,
  interviewSessionOrder: [] as string[],
  knowledgeDocs: {} as Record<string, KnowledgeDoc>,
  knowledgeDocOrder: [] as string[],
};

      export const useJobOSStore = create<JobOSState>()((set, get) => ({
        user: null,
        hasBootstrapped: false,
        isLoading: false,
        syncError: null,
        ...emptyWorkspace,

        setUser: (user) => set({ user }),

            bootstrap: async () => {
              set({ isLoading: true, syncError: null });
              try {
                const res = await fetch("/api/bootstrap", { cache: "no-store" });
                if (res.status === 401) {
                  set({
                    user: null,
                    ...emptyWorkspace,
                    hasBootstrapped: true,
                    isLoading: false,
                  });
                return false;
              }
      if (!res.ok) {
                throw new Error("Failed to load workspace");
              }
              const data = await res.json();
              set({
                user: data.user,
                jobs: data.jobs ?? {},
                jobOrder: data.jobOrder ?? [],
                contacts: data.contacts ?? {},
                contactOrder: data.contactOrder ?? [],
                baseResumes: data.baseResumes ?? {},
                baseResumeOrder: data.baseResumeOrder ?? [],
                tailoredResumes: data.tailoredResumes ?? {},
                tailoredResumeOrder: data.tailoredResumeOrder ?? [],
                interviewSessions: data.interviewSessions ?? {},
                interviewSessionOrder: data.interviewSessionOrder ?? [],
                knowledgeDocs: data.knowledgeDocs ?? {},
                knowledgeDocOrder: data.knowledgeDocOrder ?? [],
                hasBootstrapped: true,
                isLoading: false,
              });
              return true;
            } catch (err) {
              set({
                hasBootstrapped: true,
                isLoading: false,
                syncError:
                  err instanceof Error ? err.message : "Failed to connect to server",
              });
              return false;
            }
          },

            logout: async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              set({
                user: null,
                ...emptyWorkspace,
                hasBootstrapped: true,
              });
            },

                loadSampleData: async () => {
                  set({ isLoading: true });
                  const res = await fetch("/api/demo-seed", { method: "POST" });
                  if (res.ok) {
                    await get().bootstrap();
                  } else {
                    set({ isLoading: false });
                  }
                },

                addJob: async (input) => {
                  const res = await fetch("/api/jobs", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(input),
                  });
                  if (!res.ok) return null;
                  const { job } = (await res.json()) as { job: JobApplication };
                  set((state) => ({
                    jobs: { ...state.jobs, [job.id]: job },
                    jobOrder: [job.id, ...state.jobOrder],
                  }));
                  return job.id;
                },

              updateJob: async (id, patch) => {
                const prev = get().jobs[id];
                if (!prev) return;
                set((state) => ({
                  jobs: {
                    ...state.jobs,
                    [id]: { ...prev, ...patch, updatedAt: new Date().toISOString() },
                  },
                }));
                await fetch(`/api/jobs/${id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(patch),
                });
              },

                  moveJobStatus: async (id, status) => {
                    const prev = get().jobs[id];
                    if (!prev) return;
                    const now = new Date().toISOString();
                    const appliedAt =
                      status === "applied" && !prev.appliedAt ? now : prev.appliedAt;
                    set((state) => ({
                      jobs: {
                        ...state.jobs,
                        [id]: { ...prev, status, appliedAt, updatedAt: now },
                      },
                    }));
                    await fetch(`/api/jobs/${id}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ status, appliedAt }),
                    });
                  },

                      deleteJob: async (id) => {
                        set((state) => {
                          const nextJobs = { ...state.jobs };
                          delete nextJobs[id];
                          const nextContacts: Record<string, Contact> = {};
                          for (const [cid, contact] of Object.entries(state.contacts)) {
                            nextContacts[cid] = {
                              ...contact,
                              jobIds: contact.jobIds.filter((jid) => jid !== id),
                            };
                          }
                          return {
                            jobs: nextJobs,
                            jobOrder: state.jobOrder.filter((jid) => jid !== id),
                            contacts: nextContacts,
                          };
                        });
                        await fetch(`/api/jobs/${id}`, { method: "DELETE" });
                      },

                          addContact: async (input) => {
                            const res = await fetch("/api/contacts", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify(input),
                            });
                            if (!res.ok) return null;
                            const { contact } = (await res.json()) as { contact: Contact };
                            set((state) => ({
                              contacts: { ...state.contacts, [contact.id]: contact },
                              contactOrder: [contact.id, ...state.contactOrder],
                            }));
                            return contact.id;
                          },

                              updateContact: async (id, patch) => {
                                const prev = get().contacts[id];
                                if (!prev) return;
                                set((state) => ({
                                  contacts: {
                                    ...state.contacts,
                                    [id]: { ...prev, ...patch, updatedAt: new Date().toISOString() },
                                  },
                                }));
                                await fetch(`/api/contacts/${id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify(patch),
                                });
                              },

                                  deleteContact: async (id) => {
                                    set((state) => {
                                      const next = { ...state.contacts };
                                      delete next[id];
                                      return {
                                        contacts: next,
                                        contactOrder: state.contactOrder.filter((cid) => cid !== id),
                                      };
                                    });
                                    await fetch(`/api/contacts/${id}`, { method: "DELETE" });
                                  },

                                      toggleContactJobLink: async (contactId, jobId) => {
                                        const existing = get().contacts[contactId];
                                        if (!existing) return;
                                        const nextJobIds = existing.jobIds.includes(jobId)
                                          ? existing.jobIds.filter((id) => id !== jobId)
                                          : [...existing.jobIds, jobId];
                                        await get().updateContact(contactId, { jobIds: nextJobIds });
                                      },

                                          addBaseResume: async (title, content) => {
                                            const res = await fetch("/api/resumes/base", {
                                              method: "POST",
                                              headers: { "Content-Type": "application/json" },
                                              body: JSON.stringify({ title, content: deepClone(content) }),
                                            });
                                            if (!res.ok) return null;
                                            const { resume } = (await res.json()) as { resume: BaseResume };
                                            set((state) => ({
                                              baseResumes: { ...state.baseResumes, [resume.id]: resume },
                                              baseResumeOrder: [resume.id, ...state.baseResumeOrder],
                                            }));
                                            return resume.id;
                                          },

                                            updateBaseResume: async (id, patch) => {
                                              const prev = get().baseResumes[id];
                                              if (!prev) return;
                                              set((state) => ({
                                                baseResumes: {
                                                  ...state.baseResumes,
                                                  [id]: { ...prev, ...patch, updatedAt: new Date().toISOString() },
                                                },
                                              }));
                                              await fetch(`/api/resumes/base/${id}`, {
                                                method: "PATCH",
                                                headers: { "Content-Type": "application/json" },
                                                body: JSON.stringify(patch),
                                              });
                                            },

                                                deleteBaseResume: async (id) => {
                                                  set((state) => {
                                                    const next = { ...state.baseResumes };
                                                    delete next[id];
                                                    return {
                                                      baseResumes: next,
                                                      baseResumeOrder: state.baseResumeOrder.filter((rid) => rid !== id),
                                                    };
                                                  });
                                                  await fetch(`/api/resumes/base/${id}`, { method: "DELETE" });
                                                },

                                                cloneResumeForJob: async (sourceResumeId, jobId) => {
                                                  const res = await fetch("/api/resumes/clone", {
                                                    method: "POST",
                                                    headers: { "Content-Type": "application/json" },
                                                    body: JSON.stringify({ sourceResumeId, jobId }),
                                                  });
                                                  if (!res.ok) return null;
                                                  const { tailoredResume } = (await res.json()) as {
                                                    tailoredResume: TailoredResume;
                                                  };
                                                  set((state) => ({
                                                    tailoredResumes: {
                                                      ...state.tailoredResumes,
                                                      [tailoredResume.id]: tailoredResume,
                                                    },
                                                    tailoredResumeOrder: [tailoredResume.id, ...state.tailoredResumeOrder],
                                                  }));
                                                  return tailoredResume.id;
                                                },

                                                    updateTailoredResumeContent: async (id, content, atsScore) => {
                                                      const prev = get().tailoredResumes[id];
                                                      if (!prev) return;
                                                      set((state) => ({
                                                        tailoredResumes: {
                                                          ...state.tailoredResumes,
                                                          [id]: {
                                                            ...prev,
                                                            content,
                                                            atsScore: atsScore ?? prev.atsScore,
                                                            updatedAt: new Date().toISOString(),
                                                          },
                                                        },
                                                      }));
                                                      await fetch(`/api/resumes/tailored/${id}`, {
                                                        method: "PATCH",
                                                        headers: { "Content-Type": "application/json" },
                                                        body: JSON.stringify({ content, atsScore }),
                                                      });
                                                    },

                                                        updateTailoredResumeTitle: async (id, title) => {
                                                          const prev = get().tailoredResumes[id];
                                                          if (!prev) return;
                                                          set((state) => ({
                                                            tailoredResumes: {
                                                              ...state.tailoredResumes,
                                                              [id]: { ...prev, title, updatedAt: new Date().toISOString() },
                                                            },
                                                          }));
                                                          await fetch(`/api/resumes/tailored/${id}`, {
                                                            method: "PATCH",
                                                            headers: { "Content-Type": "application/json" },
                                                            body: JSON.stringify({ title }),
                                                          });
                                                        },

                                                            deleteTailoredResume: async (id) => {
                                                              set((state) => {
                                                                const next = { ...state.tailoredResumes };
                                                                delete next[id];
                                                                return {
                                                                  tailoredResumes: next,
                                                                  tailoredResumeOrder: state.tailoredResumeOrder.filter(
                                                                    (rid) => rid !== id
                                                                  ),
                                                                };
                                                              });
                                                              await fetch(`/api/resumes/tailored/${id}`, { method: "DELETE" });
                                                            },

                                                                syncAtsScore: (tailoredResumeId, score) => {
                                                                  set((state) => {
                                                                    const tailored = state.tailoredResumes[tailoredResumeId];
                                                                    if (!tailored) return state;
                                                                    const job = state.jobs[tailored.jobId];
                                                                    return {
                                                                      tailoredResumes: {
                                                                        ...state.tailoredResumes,
                                                                        [tailoredResumeId]: { ...tailored, atsScore: score },
                                                                      },
                                                                      jobs: job
                                                                        ? { ...state.jobs, [job.id]: { ...job, atsScore: score } }
                                                                        : state.jobs,
                                                                    };
                                                                  });
                                                                },

                                                                    createInterviewSession: async (jobId, tailoredResumeId, mode) => {
                                                                      const res = await fetch("/api/interview/sessions", {
                                                                        method: "POST",
                                                                        headers: { "Content-Type": "application/json" },
                                                                        body: JSON.stringify({ jobId, tailoredResumeId, mode }),
                                                                      });
                                                                      if (!res.ok) return null;
                                                                      const { session } = (await res.json()) as { session: InterviewSession };
                                                                      set((state) => ({
                                                                        interviewSessions: { ...state.interviewSessions, [session.id]: session },
                                                                        interviewSessionOrder: [session.id, ...state.interviewSessionOrder],
                                                                      }));
                                                                      return session.id;
                                                                    },

                                                                        appendInterviewTurn: (sessionId, turn) => {
                                                                          set((state) => {
                                                                            const session = state.interviewSessions[sessionId];
                                                                            if (!session) return state;
                                                                            return {
                                                                              interviewSessions: {
                                                                                ...state.interviewSessions,
                                                                                [sessionId]: {
                                                                                  ...session,
                                                                                  turns: [...session.turns, turn],
                                                                                  updatedAt: new Date().toISOString(),
                                                                                },
                                                                              },
                                                                            };
                                                                          });
                                                                        },

                                                                            updateLastInterviewTurn: (sessionId, patch) => {
                                                                              set((state) => {
                                                                                const session = state.interviewSessions[sessionId];
                                                                                if (!session || session.turns.length === 0) return state;
                                                                                const turns = [...session.turns];
                                                                                const lastIdx = turns.length - 1;
                                                                                turns[lastIdx] = { ...turns[lastIdx], ...patch };
                                                                                return {
                                                                                  interviewSessions: {
                                                                                    ...state.interviewSessions,
                                                                                    [sessionId]: {
                                                                                      ...session,
                                                                                      turns,
                                                                                      updatedAt: new Date().toISOString(),
                                                                                    },
                                                                                  },
                                                                                };
                                                                              });
                                                                            },

                                                                                setInterviewScorecard: (sessionId, scorecard) => {
                                                                                  set((state) => {
                                                                                    const session = state.interviewSessions[sessionId];
                                                                                    if (!session) return state;
                                                                                    return {
                                                                                      interviewSessions: {
                                                                                        ...state.interviewSessions,
                                                                                        [sessionId]: {
                                                                                          ...session,
                                                                                          scorecard,
                                                                                          updatedAt: new Date().toISOString(),
                                                                                        },
                                                                                      },
                                                                                    };
                                                                                  });
                                                                                },

      deleteInterviewSession: async (sessionId) => {
        set((state) => {
          const next = { ...state.interviewSessions };
          delete next[sessionId];
          return {
            interviewSessions: next,
            interviewSessionOrder: state.interviewSessionOrder.filter(
              (id) => id !== sessionId
            ),
          };
        });
        await fetch(`/api/interview/sessions?id=${encodeURIComponent(sessionId)}`, {
          method: "DELETE",
        });
      },

      addKnowledgeDoc: async (input) => {
        const res = await fetch("/api/knowledge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) return null;
        const { doc } = (await res.json()) as { doc: KnowledgeDoc };
        set((state) => ({
          knowledgeDocs: { ...state.knowledgeDocs, [doc.id]: doc },
          knowledgeDocOrder: [doc.id, ...state.knowledgeDocOrder],
        }));
        return doc.id;
      },

      updateKnowledgeDoc: async (id, patch) => {
        const prev = get().knowledgeDocs[id];
        if (!prev) return;
        set((state) => ({
          knowledgeDocs: {
            ...state.knowledgeDocs,
            [id]: { ...prev, ...patch, updatedAt: new Date().toISOString() },
          },
        }));
        await fetch(`/api/knowledge/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
      },

      deleteKnowledgeDoc: async (id) => {
        set((state) => {
          const next = { ...state.knowledgeDocs };
          delete next[id];
          return {
            knowledgeDocs: next,
            knowledgeDocOrder: state.knowledgeDocOrder.filter((k) => k !== id),
          };
        });
        await fetch(`/api/knowledge/${id}`, { method: "DELETE" });
      },
    }));
