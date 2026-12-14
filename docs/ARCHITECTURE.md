# Job Search OS — System Architecture & Technical Blueprint

> **Status:** Phase 0 (Updated for Full-Stack DB + Auth)  
> **Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · **PostgreSQL + Prisma ORM** · **Email/Password Auth (`bcryptjs` + `jose` HTTP-only JWT cookies)** · Zustand (client state & optimistic UI cache) · `@dnd-kit` · `react-to-print` · `lucide-react` · Ollama / Gemini API

---

## 1. High-Level System Architecture

**Job Search OS** is a self-hosted, zero-cost, multi-device **full-stack career operations platform**. All user data is persisted in **PostgreSQL** via **Prisma ORM**, scoped per authenticated user (`userId`), and exposed through Next.js App Router **REST API Route Handlers** (`/api/*`). This allows users to sign up, log in, and access their pipeline, resumes, contacts, and mock interviews from any device or browser.

Zustand (`store/useJobOSStore.ts`) acts as a fast **client-side normalized cache & optimistic UI layer** that hydrates from `/api/bootstrap` and syncs mutations to PostgreSQL.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    Client (Next.js App Router + React 19)               │
│                                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐ │
│  │  Auth Pages  │  │  Dashboard   │  │ Job & Net.   │  │ Resume Hub  │ │
│  │ /login       │  │     (/)      │  │ CRMs         │  │ & WYSIWYG   │ │
│  │ /signup      │  │              │  │ /jobs        │  │ /resumes    │ │
│  └──────┬───────┘  └──────┬───────┘  │ /networking  │  │ /resumes/id │ │
│         │                 │          └──────┬───────┘  └──────┬──────┘ │
│         │                 └─────────────────┼─────────────────┘        │
│         │                                   │                          │
│         │                 ┌─────────────────▼─────────────────┐        │
│         │                 │   Normalized Zustand Store (Cache)│        │
│         │                 │   Optimistic UI + API Sync Layer  │        │
│         │                 └─────────────────┬─────────────────┘        │
└─────────┼───────────────────────────────────┼──────────────────────────┘
          │                                   │
          │ HTTP-only JWT Cookie (`jobos_session`)
          ▼                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│              Next.js Route Handlers & Auth Middleware (`proxy.ts`)      │
│                                                                         │
│  • /api/auth/signup, /api/auth/login, /api/auth/logout, /api/auth/me    │
│  • /api/bootstrap            (Hydrate authenticated user's workspace)   │
│  • /api/jobs, /api/jobs/[id]                                            │
│  • /api/contacts, /api/contacts/[id]                                    │
│  • /api/resumes/base, /api/resumes/tailored, /api/resumes/clone         │
│  • /api/interview            (Ollama default / Gemini env switch)       │
└──────────────────────────┬──────────────────────────┬───────────────────┘
                           │                          │
              ┌────────────▼────────────┐ ┌───────────▼───────────┐
              │   PostgreSQL + Prisma   │ │   Local Ollama /        │
              │  (Users, Jobs, Contacts │ │   Google Gemini API     │
              │   Resumes, Interviews)  │ └───────────────────────┘
              └─────────────────────────┘
```

---

## 2. Planned Folder Structure

```text
job-ops/
├── prisma/
│   ├── schema.prisma               # PostgreSQL schema (User, JobApplication, Contact, Resumes, InterviewSession)
│   └── seed.ts                     # Optional CLI seed script for demo user
├── app/
│   ├── layout.tsx                  # Root layout + conditional App Shell
│   ├── globals.css                 # Tailwind v4 + @media print rules for A4 PDF export
│   ├── login/page.tsx              # Sign-in form (Email + Password)
│   ├── signup/page.tsx             # Sign-up form (Name, Email, Password + auto-seeded starter workspace)
│   ├── page.tsx                    # Dashboard (pipeline metrics, follow-ups, quick actions)
│   ├── jobs/page.tsx               # Job Search CRM (Kanban + Table + Job Detail Drawer)
│   ├── networking/page.tsx         # Networking CRM (Contacts, status filters, follow-up alerts)
│   ├── resumes/
│   │   ├── page.tsx                # Resume Hub (Master Resumes & Tailored Resumes tabs)
│   │   └── [id]/page.tsx           # Direct Inline A4 WYSIWYG Editor + Collapsible ATS Sidebar
│   ├── interviewer/page.tsx        # Context-Aware AI Mock Interviewer + Scorecard
│   └── api/
│       ├── auth/
│       │   ├── signup/route.ts     # Hash password (bcryptjs), create User + starter BaseResume, set cookie
│       │   ├── login/route.ts      # Verify password, sign JWT (jose), set HTTP-only cookie
│       │   ├── logout/route.ts     # Clear session cookie
│       │   └── me/route.ts         # Return current authenticated user
│       ├── bootstrap/route.ts      # Fetch all normalized user records in one authenticated call
│       ├── jobs/
│       │   ├── route.ts            # GET list, POST create
│       │   └── [id]/route.ts       # PATCH update/move status, DELETE
│       ├── contacts/
│       │   ├── route.ts            # GET list, POST create
│       │   └── [id]/route.ts       # PATCH update/link jobs, DELETE
│       ├── resumes/
│       │   ├── base/route.ts       # POST create base resume
│       │   ├── base/[id]/route.ts  # PATCH, DELETE base resume
│       │   ├── clone/route.ts      # POST deep-clone source resume into TailoredResume for a job
│       │   └── tailored/[id]/route.ts # PATCH content/atsScore (syncs Job.atsScore), DELETE
│       └── interview/
│           ├── route.ts            # POST AI turn / scorecard (Ollama or Gemini) + persist to DB
│           └── sessions/route.ts   # GET / DELETE past interview sessions
├── lib/
│   ├── prisma.ts                   # Singleton PrismaClient instance
│   ├── auth.ts                     # Password hashing (bcryptjs) + JWT sign/verify (jose) + getSessionUser()
│   ├── atsAnalyzer.ts              # Zero-API client-side JD keyword extraction & ATS scoring
│   ├── seedData.ts                 # Starter resume/demo templates for new signups
│   └── utils.ts                    # Helpers
├── store/
│   └── useJobOSStore.ts            # Normalized Zustand cache + optimistic API mutation actions
├── types/
│   └── job-os.ts                   # Shared TypeScript domain & API DTO interfaces
└── docs/
    ├── ARCHITECTURE.md
    ├── PROGRESS.md
    └── INTERVIEW_PREP.md
```

---

## 3. Normalized Data Schema & Entity Relationships (PostgreSQL + Prisma)

Every domain table carries a `userId` foreign key (`onDelete: Cascade`) so all queries and mutations are strictly tenant-isolated at the API layer.

```mermaid
erDiagram
    User ||--o{ JobApplication : "owns"
    User ||--o{ Contact : "owns"
    User ||--o{ BaseResume : "owns"
    User ||--o{ TailoredResume : "owns"
    User ||--o{ InterviewSession : "owns"

    JobApplication ||--o{ TailoredResume : "has tailored"
    BaseResume ||--o{ TailoredResume : "cloned into"
    JobApplication }o--o{ Contact : "linked via ContactJob"
    JobApplication ||--o{ InterviewSession : "practiced in"
    TailoredResume ||--o{ InterviewSession : "provides context"

    User {
        string id PK
        string name
        string email UK
        string passwordHash
        datetime createdAt
    }

    JobApplication {
        string id PK
        string userId FK
        string company
        string role
        string status "wishlist|applied|interviewing|offer|rejected"
        string jdText
        string url
        string salaryRange
        string location
        int atsScore "synced from TailoredResume"
        datetime appliedAt
        datetime updatedAt
    }

    BaseResume {
        string id PK
        string userId FK
        string title
        json content "ResumeContent JSONB"
        datetime updatedAt
    }

    TailoredResume {
        string id PK
        string userId FK
        string title
        string baseResumeId FK
        string jobId FK
        int atsScore
        json content "ResumeContent JSONB"
        datetime updatedAt
    }

    Contact {
        string id PK
        string userId FK
        string name
        string role
        string company
        string email
        string linkedinUrl
        string relationship
        string outreachStatus
        datetime followUpDate
        string notes
        datetime updatedAt
    }

    InterviewSession {
        string id PK
        string userId FK
        string jobId FK
        string tailoredResumeId FK
        string mode
        json turns "InterviewTurn[] JSONB"
        json scorecard "InterviewScorecard JSONB"
        datetime createdAt
    }
```

---

## 4. Key Technical Designs

### 4.1 Authentication & Multi-Device Session Security (`lib/auth.ts`)
- **Password Hashing:** `bcryptjs` (salt rounds = 10) ensures zero native C++ build issues across Linux/macOS/Docker.
- **Stateless Signed Sessions:** `jose` (`HS256` JWT signed with `process.env.AUTH_SECRET`) stored in an `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookie (`jobos_session`).
- **Route Protection:** Unauthenticated requests to `/api/*` (except `/api/auth/*`) return `401 Unauthorized`. App pages redirect to `/login` when no valid session cookie is present.
- **Zero-Friction Onboarding:** Signing up automatically provisions a starter Master Resume template in PostgreSQL so new users can immediately test tailoring and ATS scoring.

### 4.2 Client-Side ATS Keyword Analyzer (`lib/atsAnalyzer.ts`)
- Runs synchronously in the browser for sub-5ms keystroke feedback, then debounces `PATCH /api/resumes/tailored/[id]` to persist both `content` and `atsScore` (which atomically updates `JobApplication.atsScore` in a Prisma transaction).

### 4.3 Direct Inline A4 WYSIWYG Canvas + `@media print` Strategy
- Unchanged: `210mm x 297mm` A4 React container, auto-resizing `<EditableText />`, hover `@dnd-kit/sortable` controls (`print:hidden`), and `react-to-print` vector PDF export.

### 4.4 Context-Aware AI Mock Interviewer (`/api/interview/route.ts`)
- Authenticated endpoint that reads the user's `JobApplication` and `TailoredResume` directly from PostgreSQL (or request payload), calls Ollama (`http://localhost:11434/api/chat`) or Gemini (`LLM_PROVIDER=ollama | gemini`), parses structured JSON, and persists every turn and final scorecard to `InterviewSession` in PostgreSQL.
