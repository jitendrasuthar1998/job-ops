# Job Search OS — System Architecture & Technical Blueprint

> **Status:** Phase 0 (Blueprint)  
> **Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Zustand (`persist` -> `localStorage`) · `@dnd-kit` · `react-to-print` · `lucide-react` · Ollama / Gemini API

---

## 1. High-Level System Architecture

**Job Search OS** is a self-hosted, zero-cost, local-first career operations workspace. All user data (applications, contacts, resumes, interview sessions) lives in the browser's `localStorage` via a normalized Zustand store, requiring **no external database or authentication server**. The only server-side endpoint (`/api/interview`) acts as a thin, stateless LLM proxy that routes mock-interview prompts to either a local **Ollama** instance or **Google Gemini** via an environment switch.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Client (Next.js App Router)                     │
│                                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐ │
│  │  Dashboard   │  │ Job Search   │  │  Networking  │  │ Resume Hub  │ │
│  │     (/)      │  │ CRM (/jobs)  │  │(/networking) │  │ (/resumes)  │ │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └──────┬──────┘ │
│         │                 │                 │                 │        │
│         │                 │                 │          ┌──────▼──────┐ │
│         │                 │                 │          │ Inline A4   │ │
│         │                 │                 │          │ WYSIWYG +   │ │
│         │                 │                 │          │ Live ATS    │ │
│         │                 │                 │          │(/resumes/id)│ │
│         └─────────────────┴────────┬────────┴──────────┴─────────────┘ │
│                                    │                                    │
│                     ┌──────────────▼──────────────┐                     │
│                     │  Normalized Zustand Store   │                     │
│                     │ (store/useJobOSStore.ts)    │                     │
│                     │  + localStorage persistence │                     │
│                     └──────────────┬──────────────┘                     │
│                                    │                                    │
│                     ┌──────────────▼──────────────┐                     │
│                     │   AI Mock Interviewer UI    │                     │
│                     │      (/interviewer)         │                     │
│                     │  + Web Speech API (optional)│                     │
│                     └──────────────┬──────────────┘                     │
└────────────────────────────────────┼────────────────────────────────────┘
                                     │ POST /api/interview
┌────────────────────────────────────▼────────────────────────────────────┐
│                    Next.js Route Handler (Stateless)                    │
│                       app/api/interview/route.ts                        │
│                  LLM_PROVIDER = "ollama" | "gemini"                     │
└──────────────────────────┬──────────────────────────┬───────────────────┘
                           │                          │
              ┌────────────▼────────────┐ ┌───────────▼───────────┐
              │   Local Ollama Server   │ │  Google Gemini API    │
              │ http://localhost:11434  │ │ (Optional Cloud Mode) │
              └─────────────────────────┘ └───────────────────────┘
```

---

## 2. Planned Folder Structure

```text
job-ops/
├── app/
│   ├── layout.tsx                  # Root layout + App Shell (Left Sidebar)
│   ├── page.tsx                    # Dashboard (pipeline metrics, follow-ups, quick actions)
│   ├── globals.css                 # Tailwind v4 + @media print rules for A4 PDF export
│   ├── jobs/
│   │   └── page.tsx                # Job Search CRM (Kanban + Table + Job Detail Drawer/Modal)
│   ├── networking/
│   │   └── page.tsx                # Networking CRM (Contacts, status filters, follow-up alerts)
│   ├── resumes/
│   │   ├── page.tsx                # Resume Hub (Master Resumes & Tailored Resumes tabs)
│   │   └── [id]/
│   │       └── page.tsx            # Direct Inline A4 WYSIWYG Editor + Collapsible ATS Sidebar
│   ├── interviewer/
│   │   └── page.tsx                # Context-Aware AI Mock Interviewer + Scorecard
│   └── api/
│       └── interview/
│           └── route.ts            # Stateless LLM proxy (Ollama default / Gemini fallback)
├── components/
│   ├── layout/
│   │   └── AppShell.tsx            # Persistent collapsible left navigation + active route state
│   ├── jobs/
│   │   ├── KanbanBoard.tsx         # @dnd-kit drag-and-drop columns
│   │   ├── JobsTable.tsx           # Sortable/filterable table view
│   │   ├── JobModal.tsx            # Add/Edit job application modal
│   │   ├── JobDetailDrawer.tsx     # Full JD, linked contacts, linked tailored resumes, Tailor CTA
│   │   └── TailorResumeModal.tsx   # Pick a Master/existing resume -> clone -> /resumes/[newId]
│   ├── networking/
│   │   ├── ContactModal.tsx        # Add/Edit contact + link to JobApplication
│   │   └── OutreachTemplates.tsx   # One-click copyable cold/warm outreach snippets
│   ├── resumes/
│   │   ├── EditableText.tsx        # Auto-resizing inline textarea masquerading as document text
│   │   ├── ResumeA4Canvas.tsx      # 210mm x 297mm printable sheet + hover DnD item controls
│   │   └── AtsSidebar.tsx          # Collapsible live ATS score + matched/missing keyword pills
│   └── interviewer/
│       ├── InterviewChat.tsx       # Turn-by-turn Q&A + Web Speech API mic input
│       ├── AnswerAnalysisCard.tsx  # Structured score/10, strengths, gaps, improvement hint
│       └── ScorecardModal.tsx      # End-of-interview summary scorecard
├── lib/
│   ├── atsAnalyzer.ts              # Zero-API client-side JD keyword extraction & ATS scoring
│   ├── seedData.ts                 # Realistic initial jobs, contacts, base/tailored resumes
│   └── utils.ts                    # ID generation, date helpers, class merging
├── store/
│   └── useJobOSStore.ts            # Normalized Zustand store with localStorage persist
├── types/
│   └── job-os.ts                   # Core TypeScript domain interfaces
└── docs/
    ├── ARCHITECTURE.md
    ├── PROGRESS.md
    └── INTERVIEW_PREP.md
```

---

## 3. Normalized Data Schema & Entity Relationships

All entities are stored in normalized `Record<string, Entity>` dictionaries (plus ordered ID arrays where display order matters) inside `useJobOSStore.ts`. Normalization prevents stale nested copies when a Job, Contact, or Tailored Resume is updated from different modules.

### Entity Relationship Diagram

```mermaid
erDiagram
    JobApplication ||--o{ TailoredResume : "has tailored"
    BaseResume ||--o{ TailoredResume : "cloned into"
    JobApplication ||--o{ Contact : "linked via jobIds"
    JobApplication ||--o{ InterviewSession : "practiced in"
    TailoredResume ||--o{ InterviewSession : "provides context"

    JobApplication {
        string id PK
        string company
        string role
        string status "wishlist|applied|interviewing|offer|rejected"
        string jdText
        string url
        string salaryRange
        string location
        number atsScore "synced from linked TailoredResume"
        string appliedAt
        string updatedAt
    }

    BaseResume {
        string id PK
        string title
        ResumeContent content
        string updatedAt
    }

    TailoredResume {
        string id PK
        string title
        string baseResumeId FK
        string jobId FK
        number atsScore
        ResumeContent content
        string updatedAt
    }

    Contact {
        string id PK
        string name
        string role
        string company
        string email
        string linkedinUrl
        string relationship "recruiter|hiring_manager|referral|peer"
        string outreachStatus "to_reach|contacted|replied|coffee_chat|ghosted"
        string followUpDate
        string[] jobIds FK
        string notes
    }

    InterviewSession {
        string id PK
        string jobId FK
        string tailoredResumeId FK
        string mode "behavioral|technical|system_design|mixed"
        InterviewTurn[] turns
        InterviewScorecard scorecard
        string createdAt
    }
```

### Shared `ResumeContent` Structure

Both `BaseResume` and `TailoredResume` share the same structured `ResumeContent` payload so cloning is a pure deep-copy operation:

- `header`: `{ fullName, title, email, phone, location, linkedin, github, website }`
- `summary`: `string`
- `experience`: `Array<{ id, company, role, location, startDate, endDate, bullets: Array<{ id, text }> }>`
- `projects`: `Array<{ id, name, techStack, url, bullets: Array<{ id, text }> }>`
- `skills`: `Array<{ id, category, items: string[] }>`
- `education`: `Array<{ id, institution, degree, graduationDate, details }>`

---

## 4. Key Technical Designs

### 4.1 Client-Side ATS Keyword Analyzer (`lib/atsAnalyzer.ts`)
- **Zero-API / Zero-Cost:** Runs 100% synchronously in the browser on every debounced edit or JD change.
- **Pipeline:**
  1. **Normalization & Stop-word Filtering:** Lowercase text, strip punctuation while preserving tech tokens (`c++`, `c#`, `node.js`, `next.js`, `ci/cd`, `aws`, `sql`), and remove standard English & HR filler stop-words (`"responsible"`, `"experience"`, `"team"`, `"looking"`, etc.).
  2. **N-gram & Skill Dictionary Extraction:** Extract unigrams and bigrams from `job.jdText`, boosting known technical/role-specific multi-word phrases (e.g., `"system design"`, `"typescript"`, `"react"`, `"rest api"`, `"tailwind css"`).
  3. **Frequency & Section Weighting:** Rank top N (e.g., 25–35) target keywords from the JD. Check presence in the `TailoredResume` flattened text (exact token + stem/alias match).
  4. **Scoring & Sync:** Compute `score = Math.round((matchedCount / totalTargetKeywords) * 100)`. Return `{ score, matchedKeywords, missingKeywords, densityBySection }` and sync `atsScore` back to both `TailoredResume` and its linked `JobApplication` in Zustand.

### 4.2 Direct Inline A4 WYSIWYG Canvas + `@media print` Strategy
- **No Separate Form Sidebar:** The resume editor renders a fixed-width A4 sheet (`210mm` width, `min-height: 297mm`) centered on a subtle workspace backdrop.
- **`<EditableText />`:** Uses an auto-resizing `<textarea>` (height synced via `scrollHeight` on mount and input) styled with `background: transparent`, `border: none`, `resize: none`, and identical font/line-height metrics to the final print output. Avoids `contentEditable` cursor-jumping and React virtual-DOM reconciliation bugs.
- **Hover Controls & DnD:** Section items (experience entries, bullets, projects) expose subtle left-gutter drag handles (`@dnd-kit/sortable`) and `+ Add` / `Trash` buttons on hover (`opacity-0 group-hover:opacity-100`). All controls carry `print:hidden` so they never appear in exported PDFs.
- **PDF Export (`react-to-print`):** Uses `useReactToPrint` targeting the A4 container ref. `@media print` sets `@page { size: A4; margin: 12mm; }`, hides app chrome/sidebars, resets shadows/borders, and preserves native browser text selection and vector fonts—producing 100% ATS-parseable PDFs (unlike `html2canvas` rasterization).

### 4.3 Context-Aware AI Mock Interviewer (`/api/interview/route.ts`)
- **Provider Abstraction:** Controlled via `process.env.LLM_PROVIDER` (`"ollama"` by default, `"gemini"` optional).
  - **Ollama:** `POST ${process.env.OLLAMA_BASE_URL || "http://localhost:11434"}/api/chat` with `format: "json"` and `stream: false` (default model `llama3.1` or `OLLAMA_MODEL`).
  - **Gemini:** `POST https://generativelanguage.googleapis.com/v1beta/models/...:generateContent` with `responseMimeType: "application/json"` using `GEMINI_API_KEY`.
- **Context Injection:** Each request sends `{ company, role, jdText, resumeSummaryAndExperience, mode, history, latestAnswer, action: "next_turn" | "finish" }`.
- **Structured JSON Contract:**
  - On `next_turn`: returns `{ evaluation: { score, strengths, gaps, improvementHint }, nextQuestion, questionCategory }`.
  - On `finish`: returns `{ scorecard: { overallScore, readinessVerdict, topStrengths, priorityImprovements, recommendedTopics } }`.
- **Resilient Parsing:** Server route strips markdown code fences if a local model wraps JSON, validates required keys, and returns clear HTTP status codes if Ollama is unreachable.

