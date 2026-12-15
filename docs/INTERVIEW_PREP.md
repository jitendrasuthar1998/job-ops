# Job Search OS — Engineering Decisions & Interview Prep

> This is a living document updated at the end of every build phase. It captures *why* key architectural and frontend engineering decisions were made, trade-offs evaluated, and how to articulate them in senior full-stack/frontend interviews.

---

## 1. Core Architectural Decisions (Why We Built It This Way)

### 1.1 `react-to-print` + `@media print` vs. `html2canvas` / `jsPDF`
- **Decision:** Use `react-to-print` with native CSS `@media print` rules on a `210mm x 297mm` A4 React container.
- **Why:** `html2canvas` rasterizes the DOM into a PNG/JPEG bitmap and embeds an image inside a PDF. That breaks Applicant Tracking Systems (ATS) because there is **no selectable or parseable text layer**, and text blurs on zoom. Native browser printing via `react-to-print` preserves vector fonts, exact CSS layout, and 100% selectable text—at zero server cost (no headless Puppeteer/Playwright needed).
- **Trade-off:** Print margins and page breaks depend slightly on the user's browser print engine, so we enforce explicit `@page { size: A4; margin: 12mm; }`, `break-inside: avoid` on experience blocks, and `print:hidden` on all interactive editor controls.

### 1.2 Auto-Resizing `<textarea>` (`<EditableText />`) vs. `contentEditable`
- **Decision:** Build inline resume editing using styled, auto-resizing `<textarea>` elements rather than `contentEditable` divs.
- **Why:** In React, `contentEditable` creates a well-known conflict between browser DOM mutations (cursor position, undo stack, pasted HTML) and React's virtual DOM reconciliation—leading to caret jumping, stray `<div>`/`<br>` tags, and XSS/formatting sanitization headaches. A transparent, borderless `<textarea>` controlled by React state with height synced to `scrollHeight` gives **true WYSIWYG typography** with predictable controlled-input semantics and plain-text safety.
- **Trade-off:** Multi-style rich text within a single bullet (e.g., bolding one word mid-sentence) isn't supported out of the box, which is actually desirable for clean, ATS-safe resume formatting.

### 1.3 Normalized Zustand Cache + PostgreSQL (Prisma) vs. `localStorage`-Only
- **Decision:** Persist all entities (`User`, `JobApplication`, `Contact`, `BaseResume`, `TailoredResume`, `InterviewSession`) in **PostgreSQL** via **Prisma ORM**, while using a normalized Zustand store on the client as an optimistic UI cache hydrated from `/api/bootstrap`.
- **Why:** `localStorage`-only locks data to a single browser and device. Moving to PostgreSQL + REST APIs makes the workspace truly multi-device, durable, and shareable across environments, while keeping Zustand's normalized `Record<string, T>` shape gives us instant optimistic UI updates (e.g., smooth Kanban drag-and-drop) before the background `PATCH` resolves.
- **Trade-off:** Requires running a PostgreSQL instance (local Docker/Postgres or free cloud Postgres like Neon/Supabase) and handling auth/tenant isolation (`userId` checks on every API route).

### 1.4 Stateless HTTP-Only JWT Auth (`bcryptjs` + `jose`) vs. External OAuth-Only
- **Decision:** Implement self-contained Email/Password authentication using `bcryptjs` for password hashing and `jose` for `HS256` JWTs stored in `HttpOnly`, `SameSite=Lax` cookies.
- **Why:** Works 100% self-hosted with zero third-party OAuth app configuration, never exposes tokens to `localStorage`/JS (mitigating XSS token theft), and works seamlessly in Next.js App Router Route Handlers.

### 1.4 Client-Side NLP (`lib/atsAnalyzer.ts`) vs. Paid LLM/Embedding APIs
- **Decision:** Implement real-time ATS keyword extraction and scoring purely client-side in TypeScript.
- **Why:** Users edit resumes character-by-character. Calling an LLM API on every keystroke would be slow, expensive, and rate-limited. Deterministic tokenization, stop-word filtering, n-gram matching, and tech-token preservation (`c++`, `next.js`, `ci/cd`) provide **sub-5ms instant feedback** offline and at zero cost.
- **Trade-off:** Client-side keyword matching is lexical rather than semantic (e.g., it won't automatically infer that "K8s" equals "Kubernetes" unless we maintain a lightweight alias map). We mitigate this with a curated synonym/alias dictionary for common engineering terms.

### 1.5 Local-First LLM Proxy (`/api/interview/route.ts` with Ollama Default + Gemini Switch)
- **Decision:** Default to a local Ollama server (`http://localhost:11434/api/chat`) behind a Next.js Route Handler, with an `LLM_PROVIDER=ollama | gemini` environment toggle.
- **Why:** Keeps mock interview practice completely free, private, and offline-capable while still allowing one-line deployment to cloud Gemini if the user prefers hosted inference. Keeping the call inside a Next.js Route Handler prevents exposing API keys to the client and centralizes JSON-schema enforcement.

---

## 2. Likely Technical Interview Questions & Strong Answers

### Q1: Why did you choose a normalized state shape in Zustand instead of storing tailored resumes and contacts directly inside each job object?
> **Strong Answer:** "In Job Search OS, relationships are many-to-many or cross-module—for example, a recruiter contact can be linked to three different job applications at the same company, and a tailored resume is edited in `/resumes/[id]` while its ATS score is displayed on `/jobs`. Storing entities by ID in normalized `Record<string, Entity>` maps gives us a single source of truth, $O(1)$ updates, and zero synchronization bugs between the Kanban board, Networking CRM, and Resume Editor."

### Q2: How do you ensure the inline resume editor looks identical to the exported PDF without using a heavy library like Puppeteer or `html2canvas`?
> **Strong Answer:** "The editor *is* the print target. The A4 canvas uses physical CSS dimensions (`210mm` width), and `<EditableText />` uses auto-resizing `<textarea>` elements with identical font family, size, and line-height as the print styles. Every interactive affordance—drag handles, add/delete buttons, and the ATS sidebar—is marked `print:hidden`. When `react-to-print` triggers the browser print pipeline with `@page { size: A4; }`, the output is a native vector PDF with 100% selectable text that ATS parsers can read reliably."

### Q3: How do you handle unreliable JSON output from smaller local LLMs (like Ollama) in `/api/interview`?
> **Strong Answer:** "We use a defense-in-depth approach: first, we request structured JSON mode (`format: 'json'` in Ollama, `responseMimeType: 'application/json'` in Gemini) and include an explicit JSON schema in the system prompt. Second, on the server route, we strip accidental markdown code fences, parse safely in a `try/catch`, validate required fields, and return structured error feedback so the UI never crashes on malformed model output."

---

## 3. Challenges & Trade-offs Log
*(To be expanded at the end of Phases 1–4 as real implementation challenges arise.)*

- **Phase 0:** Established strict separation between persistent client state and stateless AI inference (`/api/interview`), ensuring the app remains 100% functional even when no LLM server is running.
- **Phase 1:** Replaced Prisma with direct `pg` (`node-postgres`) `Pool` + idempotent `ensureSchema()` (`CREATE TABLE IF NOT EXISTS`) in `lib/db.ts`. This eliminates code-generation steps (`prisma generate`), avoids Turbopack/Next.js `.prisma/client` bundling pitfalls, works out-of-the-box with Supabase's transaction pooler (port 6543), and auto-provisions tables on first request. Implemented `bcryptjs` + `jose` HTTP-only JWT cookies and `/api/bootstrap` for parallelized workspace hydration.
- **Phase 2:** Used optimistic UI updates in `useJobOSStore` for Kanban drag-and-drop (`@dnd-kit/core`) and inline status changes, paired with parameterized `PATCH` endpoints. Enforced multi-tenant ownership on many-to-many `contact_jobs` inserts (`INSERT INTO contact_jobs ... SELECT $1, id FROM job_applications WHERE id = $2 AND user_id = $3`) so users can never link another tenant's job ID.
- **Phase 3:** Built `EditableText` as a controlled, auto-resizing `<textarea>` (resetting `height: 0px` then reading `scrollHeight` on value/resize) to guarantee identical typography between screen editing and `@media print` PDF output without `contentEditable` caret bugs. Used a 650ms debounce for PostgreSQL `PATCH` saves while keeping ATS keyword analysis (`lib/atsAnalyzer.ts`) synchronous on every keystroke, and atomically synced `ats_score` to both `tailored_resumes` and `job_applications` inside a single DB transaction.
- **Phase 4:** Implemented `/api/interview/route.ts` with a single provider abstraction (`LLM_PROVIDER=ollama | gemini`), strict JSON-mode prompting + fence-stripping parser (`extractJsonObject`), and server-side persistence of every turn and scorecard into `interview_sessions.turns` (`JSONB`) in PostgreSQL. Added progressive Web Speech API (`SpeechRecognition`) voice input on `/interviewer` that degrades gracefully when unsupported.

