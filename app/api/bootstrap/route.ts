import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  BaseResume,
  Contact,
  ContactRelationship,
  InterviewMode,
  InterviewScorecard,
  InterviewSession,
  InterviewTurn,
  JobApplication,
  JobStatus,
  KnowledgeDoc,
  KnowledgeDocType,
  OutreachStatus,
  ResumeContent,
  TailoredResume,
} from "@/types/job-os";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [
      jobRes,
      contactRes,
      contactLinksRes,
      baseResumeRes,
      tailoredResumeRes,
      sessionRes,
      knowledgeRes,
    ] = await Promise.all([
      query<{
        id: string;
        company: string;
        role: string;
        status: string;
        jd_text: string;
        url: string;
        salary_range: string;
        location: string;
        ats_score: number | null;
        applied_at: Date | null;
        updated_at: Date;
      }>(
        "SELECT id, company, role, status, jd_text, url, salary_range, location, ats_score, applied_at, updated_at FROM job_applications WHERE user_id = $1 ORDER BY updated_at DESC",
        [user.id]
      ),
      query<{
        id: string;
        name: string;
        role: string;
        company: string;
        email: string;
        linkedin_url: string;
        relationship: string;
        outreach_status: string;
        follow_up_date: Date | null;
        notes: string;
        updated_at: Date;
      }>(
        "SELECT id, name, role, company, email, linkedin_url, relationship, outreach_status, follow_up_date, notes, updated_at FROM contacts WHERE user_id = $1 ORDER BY updated_at DESC",
        [user.id]
      ),
      query<{ contact_id: string; job_id: string }>(
        `SELECT cj.contact_id, cj.job_id
         FROM contact_jobs cj
         JOIN contacts c ON c.id = cj.contact_id
         WHERE c.user_id = $1`,
        [user.id]
      ),
      query<{
        id: string;
        title: string;
        content: ResumeContent;
        updated_at: Date;
      }>(
        "SELECT id, title, content, updated_at FROM base_resumes WHERE user_id = $1 ORDER BY updated_at DESC",
        [user.id]
      ),
      query<{
        id: string;
        title: string;
        base_resume_id: string | null;
        job_id: string;
        ats_score: number;
        content: ResumeContent;
        updated_at: Date;
      }>(
        "SELECT id, title, base_resume_id, job_id, ats_score, content, updated_at FROM tailored_resumes WHERE user_id = $1 ORDER BY updated_at DESC",
        [user.id]
      ),
      query<{
        id: string;
        job_id: string;
        tailored_resume_id: string | null;
        mode: string;
        turns: InterviewTurn[];
        scorecard: InterviewScorecard | null;
        created_at: Date;
        updated_at: Date;
      }>(
        "SELECT id, job_id, tailored_resume_id, mode, turns, scorecard, created_at, updated_at FROM interview_sessions WHERE user_id = $1 ORDER BY updated_at DESC",
        [user.id]
      ),
      query<{
        id: string;
        title: string;
        doc_type: string;
        company: string;
        tags: string[];
        content: string;
        updated_at: Date;
      }>(
        "SELECT id, title, doc_type, company, tags, content, updated_at FROM knowledge_docs WHERE user_id = $1 ORDER BY updated_at DESC",
        [user.id]
      ),
    ]);

    const jobLinksByContact: Record<string, string[]> = {};
    for (const link of contactLinksRes.rows) {
      if (!jobLinksByContact[link.contact_id]) {
        jobLinksByContact[link.contact_id] = [];
      }
      jobLinksByContact[link.contact_id].push(link.job_id);
    }

    const jobs: Record<string, JobApplication> = {};
    const jobOrder: string[] = [];
    for (const row of jobRes.rows) {
      jobs[row.id] = {
        id: row.id,
        company: row.company,
        role: row.role,
        status: row.status as JobStatus,
        jdText: row.jd_text,
        url: row.url,
        salaryRange: row.salary_range,
        location: row.location,
        atsScore: row.ats_score,
        appliedAt: row.applied_at ? new Date(row.applied_at).toISOString() : null,
        updatedAt: new Date(row.updated_at).toISOString(),
      };
      jobOrder.push(row.id);
    }

    const contacts: Record<string, Contact> = {};
    const contactOrder: string[] = [];
    for (const row of contactRes.rows) {
      contacts[row.id] = {
        id: row.id,
        name: row.name,
        role: row.role,
        company: row.company,
        email: row.email,
        linkedinUrl: row.linkedin_url,
        relationship: row.relationship as ContactRelationship,
        outreachStatus: row.outreach_status as OutreachStatus,
        followUpDate: row.follow_up_date
          ? new Date(row.follow_up_date).toISOString().slice(0, 10)
          : null,
        jobIds: jobLinksByContact[row.id] ?? [],
        notes: row.notes,
        updatedAt: new Date(row.updated_at).toISOString(),
      };
      contactOrder.push(row.id);
    }

    const baseResumes: Record<string, BaseResume> = {};
    const baseResumeOrder: string[] = [];
    for (const row of baseResumeRes.rows) {
      baseResumes[row.id] = {
        id: row.id,
        title: row.title,
        content: row.content,
        updatedAt: new Date(row.updated_at).toISOString(),
      };
      baseResumeOrder.push(row.id);
    }

    const tailoredResumes: Record<string, TailoredResume> = {};
    const tailoredResumeOrder: string[] = [];
    for (const row of tailoredResumeRes.rows) {
      tailoredResumes[row.id] = {
        id: row.id,
        title: row.title,
        baseResumeId: row.base_resume_id ?? "",
        jobId: row.job_id,
        atsScore: row.ats_score,
        content: row.content,
        updatedAt: new Date(row.updated_at).toISOString(),
      };
      tailoredResumeOrder.push(row.id);
    }

    const interviewSessions: Record<string, InterviewSession> = {};
    const interviewSessionOrder: string[] = [];
    for (const row of sessionRes.rows) {
      interviewSessions[row.id] = {
        id: row.id,
        jobId: row.job_id,
        tailoredResumeId: row.tailored_resume_id,
        mode: row.mode as InterviewMode,
        turns: row.turns ?? [],
        scorecard: row.scorecard ?? null,
        createdAt: new Date(row.created_at).toISOString(),
        updatedAt: new Date(row.updated_at).toISOString(),
      };
      interviewSessionOrder.push(row.id);
    }

    const knowledgeDocs: Record<string, KnowledgeDoc> = {};
    const knowledgeDocOrder: string[] = [];
    for (const row of knowledgeRes.rows) {
      knowledgeDocs[row.id] = {
        id: row.id,
        title: row.title,
        docType: row.doc_type as KnowledgeDocType,
        company: row.company,
        tags: Array.isArray(row.tags) ? row.tags : [],
        content: row.content,
        updatedAt: new Date(row.updated_at).toISOString(),
      };
      knowledgeDocOrder.push(row.id);
    }

    return NextResponse.json({
      user,
      jobs,
      jobOrder,
      contacts,
      contactOrder,
      baseResumes,
      baseResumeOrder,
      tailoredResumes,
      tailoredResumeOrder,
      interviewSessions,
      interviewSessionOrder,
      knowledgeDocs,
      knowledgeDocOrder,
    });
  } catch (err) {
    console.error("Bootstrap error:", err);
    return NextResponse.json(
      { error: "Failed to load workspace data." },
      { status: 500 }
    );
  }
}
