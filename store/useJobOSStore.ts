"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createSeedData } from "@/lib/seedData";
import { deepClone, generateId } from "@/lib/utils";
import {
  BaseResume,
  Contact,
  InterviewMode,
  InterviewScorecard,
  InterviewSession,
  InterviewTurn,
  JobApplication,
  JobStatus,
  ResumeContent,
  TailoredResume,
} from "@/types/job-os";

export interface JobOSState {
  hasHydrated: boolean;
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

  setHasHydrated: (hydrated: boolean) => void;
  resetToSeed: () => void;

  // Jobs
  addJob: (
    input: Omit<JobApplication, "id" | "atsScore" | "updatedAt">
  ) => string;
  updateJob: (id: string, patch: Partial<JobApplication>) => void;
  moveJobStatus: (id: string, status: JobStatus) => void;
  deleteJob: (id: string) => void;

  // Contacts
  addContact: (input: Omit<Contact, "id" | "updatedAt">) => string;
  updateContact: (id: string, patch: Partial<Contact>) => void;
  deleteContact: (id: string) => void;
  toggleContactJobLink: (contactId: string, jobId: string) => void;

  // Resumes
  addBaseResume: (title: string, content: ResumeContent) => string;
  updateBaseResume: (
    id: string,
    patch: Partial<Pick<BaseResume, "title" | "content">>
  ) => void;
  deleteBaseResume: (id: string) => void;
  cloneResumeForJob: (sourceResumeId: string, jobId: string) => string | null;
  updateTailoredResumeContent: (id: string, content: ResumeContent) => void;
  updateTailoredResumeTitle: (id: string, title: string) => void;
  deleteTailoredResume: (id: string) => void;
  syncAtsScore: (tailoredResumeId: string, score: number) => void;

  // Interview Sessions
  createInterviewSession: (
    jobId: string,
    tailoredResumeId: string | null,
    mode: InterviewMode
  ) => string;
  appendInterviewTurn: (sessionId: string, turn: InterviewTurn) => void;
  updateLastInterviewTurn: (
    sessionId: string,
    patch: Partial<InterviewTurn>
  ) => void;
  setInterviewScorecard: (
    sessionId: string,
    scorecard: InterviewScorecard
  ) => void;
  deleteInterviewSession: (sessionId: string) => void;
}

const initialSeed = createSeedData();

export const useJobOSStore = create<JobOSState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      ...initialSeed,

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      resetToSeed: () => {
        const fresh = createSeedData();
        set({ ...fresh });
      },

      addJob: (input) => {
        const id = generateId("job");
        const now = new Date().toISOString();
        const newJob: JobApplication = {
          ...input,
          id,
          atsScore: null,
          updatedAt: now,
        };
        set((state) => ({
          jobs: { ...state.jobs, [id]: newJob },
          jobOrder: [id, ...state.jobOrder],
        }));
        return id;
      },

      updateJob: (id, patch) => {
        set((state) => {
          const existing = state.jobs[id];
          if (!existing) return state;
          return {
            jobs: {
              ...state.jobs,
              [id]: {
                ...existing,
                ...patch,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        });
      },

      moveJobStatus: (id, status) => {
        set((state) => {
          const existing = state.jobs[id];
          if (!existing) return state;
          const now = new Date().toISOString();
          return {
            jobs: {
              ...state.jobs,
              [id]: {
                ...existing,
                status,
                appliedAt:
                  status === "applied" && !existing.appliedAt
                    ? now
                    : existing.appliedAt,
                updatedAt: now,
              },
            },
          };
        });
      },

      deleteJob: (id) => {
        set((state) => {
          const nextJobs = { ...state.jobs };
          delete nextJobs[id];

          const nextContacts: Record<string, Contact> = {};
          for (const [cid, contact] of Object.entries(state.contacts)) {
            nextContacts[cid] = contact.jobIds.includes(id)
              ? {
                  ...contact,
                  jobIds: contact.jobIds.filter((jid) => jid !== id),
                }
              : contact;
          }

          return {
            jobs: nextJobs,
            jobOrder: state.jobOrder.filter((jid) => jid !== id),
            contacts: nextContacts,
          };
        });
      },

      addContact: (input) => {
        const id = generateId("cnt");
        const newContact: Contact = {
          ...input,
          id,
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({
          contacts: { ...state.contacts, [id]: newContact },
          contactOrder: [id, ...state.contactOrder],
        }));
        return id;
      },

      updateContact: (id, patch) => {
        set((state) => {
          const existing = state.contacts[id];
          if (!existing) return state;
          return {
            contacts: {
              ...state.contacts,
              [id]: {
                ...existing,
                ...patch,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        });
      },

      deleteContact: (id) => {
        set((state) => {
          const nextContacts = { ...state.contacts };
          delete nextContacts[id];
          return {
            contacts: nextContacts,
            contactOrder: state.contactOrder.filter((cid) => cid !== id),
          };
        });
      },

      toggleContactJobLink: (contactId, jobId) => {
        set((state) => {
          const existing = state.contacts[contactId];
          if (!existing) return state;
          const exists = existing.jobIds.includes(jobId);
          return {
            contacts: {
              ...state.contacts,
              [contactId]: {
                ...existing,
                jobIds: exists
                  ? existing.jobIds.filter((id) => id !== jobId)
                  : [...existing.jobIds, jobId],
                updatedAt: new Date().toISOString(),
              },
            },
          };
        });
      },

      addBaseResume: (title, content) => {
        const id = generateId("base");
        const newResume: BaseResume = {
          id,
          title,
          content: deepClone(content),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({
          baseResumes: { ...state.baseResumes, [id]: newResume },
          baseResumeOrder: [id, ...state.baseResumeOrder],
        }));
        return id;
      },

      updateBaseResume: (id, patch) => {
        set((state) => {
          const existing = state.baseResumes[id];
          if (!existing) return state;
          return {
            baseResumes: {
              ...state.baseResumes,
              [id]: {
                ...existing,
                ...patch,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        });
      },

      deleteBaseResume: (id) => {
        set((state) => {
          const next = { ...state.baseResumes };
          delete next[id];
          return {
            baseResumes: next,
            baseResumeOrder: state.baseResumeOrder.filter((rid) => rid !== id),
          };
        });
      },

      cloneResumeForJob: (sourceResumeId, jobId) => {
        const state = get();
        const job = state.jobs[jobId];
        const source =
          state.baseResumes[sourceResumeId] ||
          state.tailoredResumes[sourceResumeId];
        if (!job || !source) return null;

        const id = generateId("tailored");
        const now = new Date().toISOString();
        const cloned: TailoredResume = {
          id,
          title: `${job.company} — ${job.role}`,
          baseResumeId:
            "baseResumeId" in source ? source.baseResumeId : source.id,
          jobId,
          atsScore: 0,
          content: deepClone(source.content),
          updatedAt: now,
        };

        set((prev) => ({
          tailoredResumes: { ...prev.tailoredResumes, [id]: cloned },
          tailoredResumeOrder: [id, ...prev.tailoredResumeOrder],
        }));
        return id;
      },

      updateTailoredResumeContent: (id, content) => {
        set((state) => {
          const existing = state.tailoredResumes[id];
          if (!existing) return state;
          return {
            tailoredResumes: {
              ...state.tailoredResumes,
              [id]: {
                ...existing,
                content,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        });
      },

      updateTailoredResumeTitle: (id, title) => {
        set((state) => {
          const existing = state.tailoredResumes[id];
          if (!existing) return state;
          return {
            tailoredResumes: {
              ...state.tailoredResumes,
              [id]: {
                ...existing,
                title,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        });
      },

      deleteTailoredResume: (id) => {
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
      },

      syncAtsScore: (tailoredResumeId, score) => {
        set((state) => {
          const tailored = state.tailoredResumes[tailoredResumeId];
          if (!tailored) return state;
          const job = state.jobs[tailored.jobId];
          return {
            tailoredResumes: {
              ...state.tailoredResumes,
              [tailoredResumeId]: {
                ...tailored,
                atsScore: score,
              },
            },
            jobs: job
              ? {
                  ...state.jobs,
                  [job.id]: {
                    ...job,
                    atsScore: score,
                  },
                }
              : state.jobs,
          };
        });
      },

      createInterviewSession: (jobId, tailoredResumeId, mode) => {
        const id = generateId("int");
        const now = new Date().toISOString();
        const session: InterviewSession = {
          id,
          jobId,
          tailoredResumeId,
          mode,
          turns: [],
          scorecard: null,
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({
          interviewSessions: { ...state.interviewSessions, [id]: session },
          interviewSessionOrder: [id, ...state.interviewSessionOrder],
        }));
        return id;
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

      deleteInterviewSession: (sessionId) => {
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
      },
    }),
    {
      name: "job-search-os-v1",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

