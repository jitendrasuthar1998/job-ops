import { Pool, QueryResult, QueryResultRow } from "pg";

const SCHEMA_VERSION = 2;

const globalForPg = globalThis as unknown as {
  pgPool: Pool | undefined;
  schemaReadyPromise: Promise<void> | undefined;
  schemaVersion: number | undefined;
};

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }

  const needsSsl =
    connectionString.includes("supabase.com") ||
    connectionString.includes("neon.tech") ||
    connectionString.includes("sslmode=require") ||
    process.env.NODE_ENV === "production";

  return new Pool({
    connectionString,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    max: 10,
  });
}

export const pool = globalForPg.pgPool ?? createPool();
if (process.env.NODE_ENV !== "production") {
  globalForPg.pgPool = pool;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_applications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'wishlist',
  jd_text TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  salary_range TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  ats_score INTEGER,
  applied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_jobs_user ON job_applications(user_id);

CREATE TABLE IF NOT EXISTS contacts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  linkedin_url TEXT NOT NULL DEFAULT '',
  relationship TEXT NOT NULL DEFAULT 'recruiter',
  outreach_status TEXT NOT NULL DEFAULT 'to_reach',
  follow_up_date DATE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_contacts_user ON contacts(user_id);

CREATE TABLE IF NOT EXISTS contact_jobs (
  contact_id TEXT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  job_id TEXT NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
  PRIMARY KEY (contact_id, job_id)
);

CREATE TABLE IF NOT EXISTS base_resumes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_base_resumes_user ON base_resumes(user_id);

CREATE TABLE IF NOT EXISTS tailored_resumes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  base_resume_id TEXT REFERENCES base_resumes(id) ON DELETE SET NULL,
  job_id TEXT NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  ats_score INTEGER NOT NULL DEFAULT 0,
  content JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tailored_resumes_user ON tailored_resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_tailored_resumes_job ON tailored_resumes(job_id);

CREATE TABLE IF NOT EXISTS interview_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id TEXT NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
  tailored_resume_id TEXT REFERENCES tailored_resumes(id) ON DELETE SET NULL,
  mode TEXT NOT NULL DEFAULT 'mixed',
  turns JSONB NOT NULL DEFAULT '[]'::jsonb,
  scorecard JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_interviews_user ON interview_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_interviews_job ON interview_sessions(job_id);

CREATE TABLE IF NOT EXISTS knowledge_docs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  doc_type TEXT NOT NULL DEFAULT 'car_statement',
  company TEXT NOT NULL DEFAULT '',
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_knowledge_user ON knowledge_docs(user_id);

CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id TEXT PRIMARY KEY,
  doc_id TEXT NOT NULL REFERENCES knowledge_docs(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL DEFAULT 0,
  chunk_text TEXT NOT NULL,
  embedding JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_user ON knowledge_chunks(user_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_doc ON knowledge_chunks(doc_id);
`;

export async function ensureSchema(): Promise<void> {
    if (
      !globalForPg.schemaReadyPromise ||
      globalForPg.schemaVersion !== SCHEMA_VERSION
    ) {
      globalForPg.schemaVersion = SCHEMA_VERSION;
      globalForPg.schemaReadyPromise = pool.query(SCHEMA_SQL).then(() => undefined);
    }
    return globalForPg.schemaReadyPromise;
  }

  export async function query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[]
  ): Promise<QueryResult<T>> {
    await ensureSchema();
    return pool.query<T>(text, params);
  }

