export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export type JobStatus =
  | "wishlist"
  | "applied"
  | "interviewing"
  | "offer"
  | "rejected";

export type ContactRelationship =
  | "recruiter"
  | "hiring_manager"
  | "referral"
  | "peer";

export type OutreachStatus =
  | "to_reach"
  | "contacted"
  | "replied"
  | "coffee_chat"
  | "ghosted";

export type InterviewMode =
  | "behavioral"
  | "technical"
  | "system_design"
  | "mixed";

export interface ResumeHeader {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  website: string;
}

export interface ResumeBullet {
  id: string;
  text: string;
}

export interface ResumeExperienceItem {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: ResumeBullet[];
}

export interface ResumeProjectItem {
  id: string;
  name: string;
  techStack: string;
  url: string;
  bullets: ResumeBullet[];
}

export interface ResumeSkillCategory {
  id: string;
  category: string;
  items: string[];
}

export interface ResumeEducationItem {
  id: string;
  institution: string;
  degree: string;
  graduationDate: string;
  details: string;
}

export type ResumeSectionId =
  | "summary"
  | "experience"
  | "projects"
  | "skills"
  | "education";

export type ResumeFontSize = "compact" | "normal" | "large";
export type ResumeLineSpacing = "tight" | "normal" | "relaxed";
export type ResumeTemplate =
  | "modern"
  | "classic"
  | "executive"
  | "minimal"
  | "tech_pro";

export interface ResumeStyle {
  template: ResumeTemplate;
  fontSize: ResumeFontSize;
  lineSpacing: ResumeLineSpacing;
  accentColor: string;
  subHeadingColor?: string;
  textColor?: string;
}

export interface ResumeContent {
  header: ResumeHeader;
  summary: string;
  experience: ResumeExperienceItem[];
  projects: ResumeProjectItem[];
  skills: ResumeSkillCategory[];
  education: ResumeEducationItem[];
  sectionOrder?: ResumeSectionId[];
  sectionTitles?: Partial<Record<ResumeSectionId, string>>;
  hiddenSections?: ResumeSectionId[];
  style?: ResumeStyle;
}

export interface BaseResume {
  id: string;
  title: string;
  content: ResumeContent;
  updatedAt: string;
}

export interface TailoredResume {
  id: string;
  title: string;
  baseResumeId: string;
  jobId: string;
  atsScore: number;
  content: ResumeContent;
  updatedAt: string;
}

export interface JobApplication {
  id: string;
  company: string;
  role: string;
  status: JobStatus;
  jdText: string;
  url: string;
  salaryRange: string;
  location: string;
  atsScore: number | null;
  appliedAt: string | null;
  updatedAt: string;
}

export interface Contact {
  id: string;
  name: string;
  role: string;
  company: string;
  email: string;
  linkedinUrl: string;
  relationship: ContactRelationship;
  outreachStatus: OutreachStatus;
  followUpDate: string | null;
  jobIds: string[];
  notes: string;
  updatedAt: string;
}

export interface SpeechMetrics {
  durationSeconds: number;
  wordCount: number;
  wpm: number;
  pauseCount: number;
  longestPauseSec: number;
  fillerCount: number;
  fillerWords: Record<string, number>;
}

export interface AnswerEvaluation {
  score: number;
  strengths: string[];
  gaps: string[];
  improvementHint: string;
  grammarIssues?: string[];
  idealAnswer?: string;
  speechMetrics?: SpeechMetrics;
}

export interface InterviewTurn {
  id: string;
  question: string;
  questionCategory: string;
  candidateAnswer?: string;
  evaluation?: AnswerEvaluation;
  createdAt: string;
}

export interface InterviewScorecard {
  overallScore: number;
  readinessVerdict: string;
  topStrengths: string[];
  priorityImprovements: string[];
  recommendedTopics: string[];
}

export type KnowledgeDocType =
  | "car_statement"
  | "project_notes"
  | "achievement"
  | "other";

export interface KnowledgeDoc {
  id: string;
  title: string;
  docType: KnowledgeDocType;
  company: string;
  tags: string[];
  content: string;
  updatedAt: string;
}

export interface InterviewSession {
  id: string;
  jobId: string;
  tailoredResumeId: string | null;
  mode: InterviewMode;
  turns: InterviewTurn[];
  scorecard: InterviewScorecard | null;
  createdAt: string;
  updatedAt: string;
}

