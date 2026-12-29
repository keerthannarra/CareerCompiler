# CareerCompiler — Complete Existing Application Audit & Technical Discovery

**Audit scope:** Read-only inspection of the checked-out repository.  
**Audit date:** 2026-12-29  
**Verified source:** Current repository implementation as inspected.

> This report distinguishes **verified implementation** from **partial implementation**, **planned capability**, and **recommendation**. It does not expose credentials or private values.

## 1. Executive Summary

CareerCompiler is a monorepo containing a Next.js 15 App Router frontend, a Python/FastAPI backend, PostgreSQL persistence, Redis/Celery background processing, and Groq-backed resume/job/tailoring AI services. The implemented end-to-end intent is: upload a PDF master resume; parse it into a canonical profile; submit a target job description; analyze the job; generate an evidence-grounded tailoring plan; compile a PDF; evaluate ATS alignment; and expose the resulting document through the web UI.

The strongest implemented foundations are:

- PDF upload and local file storage.
- Async Celery task orchestration for parse, analyze, tailoring, and compilation tasks.
- PostgreSQL models for users, master resumes, canonical profiles, jobs, tailoring plans, match results, compiled documents, parse jobs, and audit logs.
- Groq/LangChain structured output for resume parsing, job extraction, and tailoring.
- A Next.js workflow with upload, job entry, processing, results, dashboard, resume library, history, and settings screens.
- PDF generation through Jinja-rendered HTML passed to Playwright in Docker.
- Deterministic ATS evaluation from canonical profile, job data, and tailoring items.

Important verified gaps and risks:

- Authentication is development-only. `DEV_AUTH_BYPASS=true` or a valid configured dev user is used; no production login/sign-up or Firebase enforcement is wired into the frontend/backend flow.
- The frontend has no middleware or protected-route enforcement.
- The job and resume processing paths rely heavily on Celery tasks, but some task code catches failures and still returns success. Status tracking is therefore not fully reliable.
- `ParseJob` is a database model and API endpoint concept, but the resume upload flow does not create or update a `ParseJob`; the frontend polls the canonical profile instead.
- Match results are modeled but not used by the visible frontend workflow.
- The current PDF compiler depends on Docker and a Playwright image; failure modes depend on Docker availability and image pull/runtime behavior.
- Resume editing is not implemented as an interactive editor. The system applies generated plan items to JSON and renders PDF, but users cannot create resumes from scratch or perform section reordering/autosave/undo.
- Preview/download is available for generated PDF documents, but there is no master-resume preview/download endpoint.
- Rename and replace for master resumes are not implemented.
- The frontend has no real login/signup/profile page. The profile route is not present.
- There is no caching layer at the web/API level, no API pagination, no rate limiting, and no storage abstraction beyond local filesystem implementation.
- The frontend is primarily client-rendered for interactive routes. The root layout and static documentation are server components, but workflow and management pages use `'use client'`.

The application is suitable as a transformation base, especially for a guided SaaS workflow and document-review experience, but it is not production-ready for authentication, resume editing, reliability, storage scaling, or enterprise-grade observability.

---

## 2. Technology Stack

| Area | Verified technology |
|---|---|
| Frontend framework | Next.js 15 App Router |
| Frontend language | TypeScript / TSX |
| Frontend runtime | React 18 |
| Styling | Vanilla CSS with CSS custom properties and global classes |
| UI library | None. Reusable local components are handwritten. |
| Backend framework | FastAPI |
| Backend language | Python 3.12+ |
| ASGI server | Uvicorn |
| API schema | Pydantic / FastAPI OpenAPI |
| Database | PostgreSQL |
| Database driver/ORM | asyncpg + SQLAlchemy 2.0 async |
| Migrations | Alembic |
| Background jobs | Celery |
| Broker/backend | Redis |
| AI provider | Groq |
| AI orchestration | LangChain / `langchain-groq` |
| PDF text extraction | PyPDF2 |
| Document rendering | Jinja2 HTML template |
| PDF compiler | Playwright CLI in Docker |
| Package management | pnpm for frontend; pip/editable packages for Python |
| Container infrastructure | Docker Compose for PostgreSQL and Redis |

### Version evidence

- `apps/web/package.json`: Next.js `^15.0.0`, React `^18.3.0`.
- `apps/api/pyproject.toml`: Python `>=3.12`, FastAPI `>=0.115.0`, SQLAlchemy `>=2.0.0`, Celery `>=5.4.0`.
- `docker-compose.yml`: PostgreSQL 16 pgvector image and Redis 7 Alpine.

### Observed source-level caveats

- The frontend package uses React 18 while Next.js 15 is commonly paired with React 19 in current templates. This is possible but should be validated in the selected dependency lock.
- The Groq client docstring mentions LLaMA models, while current environment configuration is model-configurable. The audit does not assume a fixed model without environment evidence.
- The Playwright compiler Docker image is pinned to `mcr.microsoft.com/playwright:v1.40.0-jammy`.

---

## 3. Project Folder Structure

```text
CareerCompiler/
├── apps/
│   ├── api/
│   │   ├── alembic/
│   │   │   └── versions/
│   │   ├── src/
│   │   │   ├── celery_app.py
│   │   │   ├── config.py
│   │   │   ├── database.py
│   │   │   ├── main.py
│   │   │   ├── models/
│   │   │   ├── routers/
│   │   │   ├── schemas/
│   │   │   └── services/
│   │   ├── tests/
│   │   └── test_e2e.py
│   └── web/
│       ├── next.config.ts
│       └── src/
│           ├── app/
│           └── components/
├── services/
│   ├── document-engineering/
│   ├── job-intelligence/
│   ├── matching-engine/
│   └── resume-parser/
├── packages/
│   ├── llm-client/
│   └── schemas/
├── infra/
├── scripts/
├── docs/
├── benchmarks/
├── docker-compose.yml
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

### Relevant application entry points

- Frontend: `apps/web/src/app/layout.tsx`, App Router page modules.
- Backend: `apps/api/src/main.py`.
- Worker: `apps/api/src/celery_app.py`.
- Database: `apps/api/src/database.py`.
- Settings: `apps/api/src/config.py`.
- Next.js API proxy: `apps/web/next.config.ts`.

---

## 4. Frontend Architecture

### Architecture

The frontend uses Next.js App Router file-system routing. The root layout renders a global sticky header and main content. Most product pages are client components because they:

- manage form state;
- call APIs;
- upload files;
- poll task status;
- open dialogs/previews;
- filter and sort history.

The static documentation page is server-rendered. The dashboard and settings are client/server hybrids: their page modules are client components, while their route layout is a server component.

### State management

No Redux, Zustand, Context API store, or external state-management library is used. State is local React state and `useEffect` fetching.

### Styling

Global Vanilla CSS is in `apps/web/src/app/globals.css`. It defines CSS variables for navy/purple/neutral tokens, spacing/radius/shadow values, navigation, workflow, dashboard, tables, modals, and responsive breakpoints. Styles are also embedded inline in several existing pages/components.

### Components

Verified reusable components:

- `Button`
- `Dropzone`
- `WorkflowNav`
- `ProgressSteps`
- `AtsScorecard`

The dashboard/sidebar component existed during earlier iterations but is not present in the current audited source tree after the shell consistency fix.

### Rendering and hydration

The optimization, upload, job entry, dashboard, resume, history, and settings pages use client components. There is no server-side data fetching in those pages. Initial meaningful content can wait for client hydration and API responses.

### Known frontend architecture issues

- Inline styles and global CSS coexist.
- Several large pages contain substantial interaction and presentation logic.
- Repeated fetch/error/loading patterns could be extracted.
- The history and resume-management routes have moved/been restructured across prior iterations; navigation must be validated against actual files.
- No shared API client or typed API SDK exists.
- No global error boundary or standardized toast/notification system exists.

---

## 5. Page and Route Inventory

### Frontend routes

| Route | Purpose | Current structure | API dependencies | Verified states |
|---|---|---|---|---|
| `/` | Combined optimization workspace | Workflow navigation, resume upload/dropzone, job textarea, primary Optimize action | `POST /api/v1/master-resumes`, `POST /api/v1/job-descriptions` | validation, upload/submission loading, API error |
| `/dashboard` | Application overview | Welcome heading, primary optimization action, recent activity, summary counts | master-resumes list, documents list | loading, empty, loaded |
| `/dashboard/settings` | Workspace settings information | Static workspace/integration information | None | static |
| `/resumes` | Resume library | Resume table/list, upload modal, delete/optimize actions | master-resumes list/delete, documents list | loading, error, empty, upload, delete |
| `/resumes/history` | Optimization history | Search/filter/sort table, open/download/delete actions | documents list/delete | loading, error, empty, no-search-results |
| `/jobs/[resumeId]` | Standalone job entry for an existing resume | Intro guidance and job textarea | `POST /api/v1/job-descriptions` | validation, loading, error |
| `/tailor/[resumeId]/[jobId]` | Processing and results | Progress workflow, grounded changes, ATS scorecard, preview, download | master-resume detail, job detail, tailoring plan create/get, document compile/status/evaluation/download | pending/running/complete/failed, preview |
| `/docs` | Architecture/documentation | Static technical cards and API reference | none | static |
| `/_not-found` | Framework not-found page | Next.js-generated | none | framework |

### Unimplemented or absent routes

- `/login`: not present.
- `/signup`: not present.
- `/profile`: not present.
- `/settings`: not present; only `/dashboard/settings` exists.
- `/forgot-password`: not present.
- `/billing` or subscription: not present.
- `/applications`: not present.

### Page-level notes

#### `/`

The upload and job-entry workflow is combined into one page rather than requiring the separate `/jobs/[resumeId]` route. It validates `.pdf` and the 50 MB limit client-side, performs resume upload, then job-description creation, and navigates to the tailoring route.

#### `/dashboard`

Uses real API counts and records. It does not fabricate metrics. It has no dedicated error state for one API failing; failures are logged and loading ends, potentially yielding partial/empty-looking UI.

#### `/resumes`

The list is based on `/api/v1/master-resumes` and `/api/v1/documents`. It derives optimization counts locally. Master-resume preview, download, rename, replace, and file-size display are not backed by endpoints.

#### `/resumes/history`

Searches job title/resume title, filters status, sorts locally, and opens/deletes/downloads existing documents. Company search is not implemented because the document list does not expose company.

#### `/tailor/[resumeId]/[jobId]`

The page manages a multi-stage workflow and uses the `original_text`, `proposed_text`, section name, entry title, and rationale from plan items for before/after review. It fetches ATS evaluation after compilation. Missing/incomplete data is only partially handled.

#### `/docs`

Technical reference page. It contains static architecture descriptions and API references. Some text references technologies or phases that should be validated against current implementation.

### Responsive behavior

The global CSS includes breakpoints at 860 px and 720 px. The workflow, tables, dashboard, and modals adapt to stacked layouts. No dedicated browser QA or visual measurements are recorded in the repository.

### Loading, error, and empty states

Implemented in varying degrees:

- loading: dashboard, history, resume library, optimization progress;
- error: upload/job submission, history/resume fetch, optimization failure;
- empty: dashboard, history, resume library;
- no-search-results: optimization history;
- missing evaluation: results page may omit ATS section if evaluation fetch fails.

No global error boundary or standardized error UI exists.

---

## 6. Navigation and Layout Architecture

### Global layout

`apps/web/src/app/layout.tsx` renders:

- sticky header;
- brand;
- Home, Resumes, Optimize, History, Documentation links;
- main content.

All application routes use this global layout. The prior dashboard-only sidebar shell was removed.

### Navigation relationships

- Home → `/`
- Dashboard → `/dashboard`
- Resumes → `/resumes`
- Optimize → `/`
- History → `/resumes/history`
- Documentation → `/docs`
- Resume optimize action → `/jobs/[resumeId]`
- Tailoring results → `/tailor/[resumeId]/[jobId]`

### Dynamic routes

- `/jobs/[resumeId]`
- `/tailor/[resumeId]/[jobId]`

### Protected/public routes

- No Next.js middleware exists.
- No route-level auth guard exists.
- All frontend routes are publicly accessible.
- Backend routes use `get_current_user`, which in development bypass mode resolves or auto-creates a dev user.

### Active-state behavior

The global navbar is link-based and does not currently derive active state from `usePathname`. Active highlighting is therefore not route-aware.

### Navigation inconsistencies

- Page titles and user-facing labels are not always identical to route purpose.
- “Dashboard” is still used inside dashboard page copy and component names; this is content/internal naming rather than necessarily navigation.
- Documentation remains a top-nav item.
- Profile and login/signup are absent.

---

## 7. Backend Architecture

### API architecture

FastAPI application in `apps/api/src/main.py`:

- `API_PREFIX = "/api/v1"`
- CORS middleware;
- routers for master resumes, job descriptions, jobs, tailoring, documents;
- health and root endpoints;
- lifespan startup log/upload directory setup and optional Groq connectivity check.

### API routes

| Route | Method | Purpose |
|---|---|---|
| `/` | GET | API metadata |
| `/api/v1/health` | GET | Health |
| `/api/v1/master-resumes` | POST | Upload PDF and trigger parsing |
| `/api/v1/master-resumes` | GET | List current user's resumes |
| `/api/v1/master-resumes/{resume_id}` | GET | Resume detail/canonical profile |
| `/api/v1/master-resumes/{resume_id}` | DELETE | Delete resume and linked DB objects |
| `/api/v1/job-descriptions` | POST | Create job and trigger analysis |
| `/api/v1/job-descriptions` | GET | List current user's jobs |
| `/api/v1/job-descriptions/{job_id}` | GET | Fetch job |
| `/api/v1/jobs/{job_id}` | GET | Poll ParseJob status |
| `/api/v1/tailoring-plans` | POST | Create plan and trigger matching |
| `/api/v1/tailoring-plans/{plan_id}` | GET | Fetch plan |
| `/api/v1/tailoring-plans/{plan_id}/items` | PUT | Update plan item approval/edit state |
| `/api/v1/documents/compile` | POST | Create compiled document and trigger compilation |
| `/api/v1/documents` | GET | List current user's compiled documents |
| `/api/v1/documents/{document_id}` | GET | Poll document status/results |
| `/api/v1/documents/{document_id}/evaluation` | GET | Fetch/calculate ATS evaluation |
| `/api/v1/documents/{document_id}/download` | GET | Download complete PDF |
| `/api/v1/documents/{document_id}` | DELETE | Delete compiled document DB record |

### Frontend/backend communication

Next.js rewrites `/api/:path*` to `http://127.0.0.1:8000/api/v1/:path*`. The frontend calls relative `/api/...` URLs. No Next.js server action or direct server component API fetch is used for core workflow routes.

### Request lifecycle

- FastAPI dependency resolves a user.
- Async SQLAlchemy session provides database operations.
- API commits/flushes records.
- Celery tasks are triggered.
- Frontend polls resource status.
- PDF is exposed via `FileResponse`.

### Error handling

FastAPI `HTTPException` is used in many endpoints. Frontend pages generally catch `fetch` failures and display text errors. Error handling is inconsistent:

- some endpoints return generic errors;
- some client code uses `alert`;
- background tasks log errors and may still return success;
- database exceptions are generally not converted into API-specific error models.

### Logging

Python logging is configured in `main.py`. Celery tasks use module logging. No centralized structured logging/tracing/APM integration is present.

---

## 8. Database Schema and Relationships

### Database

PostgreSQL is configured through `DATABASE_URL`; docker-compose uses pgvector/pgvector:pg16. No application code confirms active vector search or embeddings usage.

### Entities

| Entity | Purpose | Important fields | Relationships/status |
|---|---|---|---|
| User | Local application user | id, email, name, role, created_at | One-to-many master resumes. Implemented. |
| MasterResume | Uploaded source resume | id, user_id, checksum, display_name, template_metadata, created_at | One-to-one canonical profile; one-to-many parse jobs. Implemented. |
| CanonicalProfile | Parsed structured resume | profile_json, evidence_json, parser_version, status, error_message | One-to-one with master resume. Implemented. |
| AuditLog | Action audit record | actor, action, entity, diff, timestamp | Standalone. Upload audit is written. |
| ParseJob | Async parse status | master_resume_id, status, celery_task_id, timestamps | Model and API exist. Resume upload flow does not create/update it. |
| JobDescription | Target job and extracted data | user_id, display_name, source_url, raw_text, extracted_data, status | One-to-many tailoring/match. Implemented. |
| MatchResult | Requirement/evidence match record | requirement/evidence fields, category, confidence, explanation | Model/migration exist. No verified active frontend/workflow population. |
| TailoringPlan | Generated proposed changes | job_id, master_resume_id, mode, status, items, metadata, iteration | Implemented in API/task. |
| CompiledResume | Generated document record | tailoring_plan_id, user_id, latex_content/HTML, pdf_file_path, status, validation_results | Implemented. |

### Relationships

```mermaid
erDiagram
    USERS ||--o{ MASTER_RESUMES : owns
    MASTER_RESUMES ||--o| CANONICAL_PROFILES : has
    MASTER_RESUMES ||--o{ PARSE_JOBS : has
    USERS ||--o{ JOB_DESCRIPTIONS : owns
    JOB_DESCRIPTIONS ||--o{ TAILORING_PLANS : targets
    MASTER_RESUMES ||--o{ TAILORING_PLANS : sources
    TAILORING_PLANS ||--o{ COMPILED_RESUMES : produces
    JOB_DESCRIPTIONS ||--o{ MATCH_RESULTS : has
    MASTER_RESUMES ||--o{ MATCH_RESULTS : supports
```

### Missing or partially implemented entities

- Resume versions: not implemented.
- Job applications: not implemented.
- Subscription/payment records: not implemented.
- User profile/preferences: not implemented.
- Resume templates persisted as model entities: not implemented.
- Editable resume sections: canonical JSON supports structured sections, but no dedicated editor/persistence workflow exists.

### Migration status

Migrations exist for initial tables, job descriptions, match/tailoring tables, compiled resumes, and removal of legacy LaTeX path fields. The migration history should be reviewed against the actual runtime database before production deployment.

---

## 9. Resume Processing Pipeline

### Verified pipeline

```mermaid
flowchart TD
    A[User selects PDF] --> B[Frontend validates PDF and 50 MB limit]
    B --> C[POST /api/v1/master-resumes]
    C --> D[FastAPI saves PDF to local uploads]
    D --> E[Create MasterResume and CanonicalProfile pending]
    E --> F[Celery src.tasks.parse_resume]
    F --> G[PyPDF2 extracts text max 25000 characters]
    G --> H[Groq structured resume parsing]
    H --> I[CanonicalProfile profile_json complete]
    I --> J[User submits job description]
    J --> K[POST /api/v1/job-descriptions]
    K --> L[Celery src.tasks.analyze_job]
    L --> M[Groq structured job extraction]
    M --> N[Create TailoringPlan]
    N --> O[Celery src.tasks.generate_tailoring_plan]
    O --> P[Groq plan generation]
    P --> Q[POST /api/v1/documents/compile]
    Q --> R[Celery src.tasks.compile_latex]
    R --> S[Apply plan to canonical profile]
    S --> T[Jinja2 HTML render]
    T --> U[Docker Playwright PDF generation]
    U --> V[Document status complete]
    V --> W[Deterministic ATS evaluation]
    W --> X[Download / preview PDF]
```

### Step-by-step status

| Step | Frontend | Endpoint | Backend | Status |
|---|---|---|---|---|
| Upload | `Dropzone`, combined workspace | POST master-resumes | FastAPI + file storage | Implemented |
| Validation | filename/size checks | backend extension/size checks | `master_resumes.py` | Partial: extension/size only; MIME/content signatures not independently validated |
| Storage | none | upload endpoint | `FileStorage.save_pdf` local filesystem | Implemented for local deployment |
| Parsing | polling canonical profile | GET master-resume | `task_parse_resume`, `PdfParser` | Implemented, async |
| Job entry | combined workspace or job page | POST job-descriptions | FastAPI | Implemented |
| Job analysis | polling job status | GET job-description | `task_analyze_job`, `JobAnalyzer` | Implemented |
| Matching | implicit during plan generation | POST tailoring-plans | `MatchingEngine` | Implemented as LLM plan generation; dedicated `MatchResult` population not visible |
| Tailoring plan | polling plan | GET tailoring-plans | Celery task | Implemented |
| Optimization review | change comparison | GET plan | frontend renders plan items | Implemented as read-only review |
| Compilation | polling document | POST/GET documents | `task_compile_latex` | Implemented |
| ATS evaluation | scorecard | GET evaluation | deterministic `evaluate_ats` | Implemented |
| Preview/download | iframe/download link | document download | `FileResponse` | Implemented for complete documents |

### Key pipeline problems

- Resume upload does not create a `ParseJob`.
- `ParseJob` status API is not used by the frontend.
- Frontend polling uses canonical profile/job status.
- Some Celery tasks catch errors and return success.
- The plan task retries rate limits but task retry/failure semantics should be validated.
- Compile task also returns success after internal failure in some code paths.
- No durable idempotency key prevents duplicate upload/task creation.
- File storage cleanup is incomplete on master resume deletion.
- No master-resume download/preview endpoint.

---

## 10. AI Integration

### Provider and client

Groq is the only implemented AI provider. `packages/llm-client/src/groq_client.py` uses `ChatGroq` and LangChain message/parsing abstractions.

### Models

The client defaults to:

- primary: `llama-3.3-70b-versatile`
- fast: `llama-3.1-8b-instant`

Runtime environment variables can select primary/fast models. The current code allows both values to be set independently.

### AI responsibilities

| Service | AI responsibility |
|---|---|
| Resume parser | Convert extracted PDF text to `ParsedProfile` JSON |
| Job intelligence | Convert raw job text to `ExtractedJobData` |
| Matching engine | Generate grounded tailoring-plan items |
| Groq health check | Connectivity ping |

### Prompt locations

- Resume parser: `services/resume-parser/src/career_compiler_resume_parser/parser.py`
- Job analyzer: `services/job-intelligence/src/career_compiler_job_intelligence/analyzer.py`
- Matching engine: `services/matching-engine/src/career_compiler_matching_engine/engine.py`
- Groq structured response instructions: `packages/llm-client/src/groq_client.py`

### Token limits and payload control

- Resume text is capped to 25,000 characters.
- Matching job context is compacted/truncated.
- Canonical profile context is compacted/truncated.
- Groq client default `max_tokens` is 4,096.
- No explicit provider token-count preflight exists.

### Retry and rate limiting

- Tenacity decorators retry exceptions.
- The Groq client detects 429/rate-limit messages and creates `RateLimitError`.
- The tailoring Celery task can retry with parsed retry delay.
- `ChatGroq(max_retries=1)` is set to limit provider-level retries.
- The client retry decorators still use generic wait behavior for non-rate-limit exceptions.
- Fallback model/provider switching is not implemented.

### Streaming

No streaming is implemented. All calls use synchronous or async `invoke`/`ainvoke`.

### Response validation

Structured calls use `JsonOutputParser` and Pydantic schema objects. Parsing errors are caught and wrapped as `LLMError`.

### Potential bottlenecks

- Multiple large LLM calls in a tight workflow.
- Tailoring prompt includes canonical profile and job schema instructions.
- TPM/RPM limits depend on selected model/account tier.
- Duplicate or over-broad prompt payloads can increase cost and latency.
- Provider health check at startup can add startup latency/failure noise.
- No request-level queue/circuit breaker/backpressure outside Celery.

---

## 11. Background Jobs and Infrastructure

### Redis

Redis is configured as broker and result backend. Docker Compose exposes Redis on the local port.

### Celery

`apps/api/src/celery_app.py` creates the Celery app and configures:

- task serialization JSON;
- task acknowledgment late;
- prefetch multiplier 1;
- queues: celery, parsing, matching, compilation, evaluation;
- task routes for parse, analyze, tailoring, matching, compile, evaluation.

### Tasks

| Task | Queue | Purpose |
|---|---|---|
| `src.tasks.parse_resume` | parsing | Parse PDF into canonical profile |
| `src.tasks.analyze_job` | parsing | Extract job requirements |
| `src.tasks.generate_tailoring_plan` | matching | Generate plan |
| `src.tasks.match_requirements` | matching | Route defined, no verified task implementation |
| `src.tasks.compile_latex` | compilation | Render/compile PDF |
| `src.tasks.evaluate_resume` | evaluation | Route defined, no verified task implementation |

### Status tracking

- Frontend polls canonical profile, job description, tailoring plan, and document status.
- `ParseJob` model/API exists but is not the active resume polling path.
- Celery task IDs are not persisted for master resume/job/tailoring/document creation in a consistent way.
- `task_track_started` is enabled, but no frontend uses Celery task state directly.

### Reliability concerns

- Tasks can catch exceptions and return success.
- No transaction spans API commit/task enqueue.
- Celery task enqueue failure is not rolled back.
- No durable idempotency strategy.
- No dead-letter queue policy or explicit scheduled cleanup.
- No worker health dashboard or task monitoring integration.

### File storage

`apps/api/src/services/file_storage.py` stores files under a configured uploads directory:

```text
uploads/{user_id}/{resume_id}/{filename}
```

The service interface supports save/read/delete, but master resume deletion does not invoke `delete_resume`.

### Scheduled jobs

No scheduled Celery beat configuration or periodic task definitions were verified.

---

## 12. Resume Editing Capabilities

| Capability | Status | Evidence |
|---|---|---|
| Create resume from scratch | Not implemented | No editor or resume creation endpoint |
| Upload existing resume | Complete | PDF upload + storage + parse task |
| Edit extracted resume information | Not implemented | Canonical profile is displayed in API, but no frontend editor |
| Add/remove sections | Not implemented | No editor UI/API update |
| Reorder sections | Not implemented | No editor UI/API update |
| Resume templates | Partially complete | One Jinja template exists; no template selection UI |
| Live preview | Partial | Generated PDF can be previewed in iframe after compilation |
| PDF generation | Complete for current pipeline | Jinja HTML + Playwright Docker |
| DOCX generation | Not implemented | No DOCX compiler endpoint |
| Resume versioning | Not implemented | Master resume and compiled document records exist, but no version entity |
| Autosave | Not implemented | No editor |
| Undo/redo | Not implemented | No editor |
| Read-only before/after review | Partially complete | Tailoring plan items show original/proposed/rationale |
| Plan approval/edit | Backend only/partial | PUT item endpoint exists; frontend does not provide approval workflow |

---

## 13. Performance Findings

### Verified architecture characteristics

- Frontend has no heavy UI framework or UI library.
- Next.js shared JS is already relatively small.
- Core pages are client components, so interactive routes hydrate substantial client logic.
- No application image assets or local font assets were found in the inspected web app.
- CSS is global and large, but no build-time CSS analysis was included in this audit.
- API calls are relative and proxied by Next.js.
- Dashboard and history fetch all records rather than paging.
- Resume and document APIs perform N+1-style relationship lookups in list endpoints:
  - documents list fetches plan/master/job individually per document;
  - no pagination or limit.
- Tailoring workflow polls several APIs sequentially/independently with fixed delays.
- Resume and job status polling is parallelized within each loop.
- Large JSON canonical profiles are loaded/stored in PostgreSQL JSONB.
- LLM calls can dominate latency and consume TPM.
- PDF compilation invokes Docker per document and downloads/runs Playwright tooling.

### Measured vs suspected

**Previously observed/measured in this repository session**

- Production builds completed successfully.
- Route bundle sizes were reported in prior build runs, but this audit does not treat those values as a reproducible Lighthouse measurement.
- No Lighthouse report, Core Web Vital measurements, API latency traces, or database query timings were found.

**Suspected**

- Initial dashboard/history waits on client hydration and API fetch.
- Large history/resume collections will degrade in-memory sorting/rendering.
- API list endpoints will become slower as records grow.
- Docker startup/image pull can make PDF compilation slow or fail.
- Multiple LLM calls may exceed account quotas or add latency.
- The 25,000-character resume cap and prompt compaction may omit content.

---

## 14. Security and Reliability

### Authentication

The backend supports a development bypass. `get_current_user`:

- accepts `X-Dev-User-Id`;
- falls back to configured dev user;
- validates UUID;
- auto-creates a user if absent.

No production JWT/Firebase validation is active. The frontend sends no authentication headers in the observed workflow.

### Authorization

Most current list/detail endpoints use current user ownership filters. Some checks are inconsistent:

- document status/evaluation/download/delete filter by `user_id`;
- tailoring plan endpoints do not consistently verify plan ownership against current user;
- job and resume detail endpoints perform user ownership checks;
- `CompileRequest` allows a plan ID without explicit plan ownership verification.

### File security

- Extension and size checks exist.
- No MIME signature validation or malware scanning exists.
- Filename handling is not sanitized through a dedicated safe filename function.
- Local filesystem storage is not object-storage durable.
- Master resume deletion does not delete underlying files.

### Input validation

Pydantic validates job payloads and API request bodies. Raw resume text is parsed by AI. No explicit prompt-injection isolation, content-length limit for job text, or abuse controls were verified.

### Rate limiting

No API rate limiting or upload throttling was verified.

### Secrets

Settings and `.env` support secret values. No secrets are included in this report. Secret rotation was not performed as part of this audit.

### Reliability

- Celery retries exist for some tasks.
- Celery task success/failure reporting is inconsistent.
- Database session commit/rollback is centralized for request dependencies.
- Background task DB session creation is separate and manually committed.
- No explicit retry for Docker compilation.
- No central dead-letter handling.
- No health checks for Redis/Celery worker dependencies.

---

## 15. Current Design System

### Colors

- Navy text: `#111827`
- Primary purple: `#635BFF`
- White: `#FFFFFF`
- Light neutral background: `#F3F4F6`
- Muted gray: `#626978`
- Border: `#DFE3E8`
- Success/error tokens exist.

### Typography

- System font stack: Inter/system sans-serif fallbacks.
- No `next/font` integration was verified.
- Font size and weight are applied through global CSS and inline styles.

### Components

- Buttons: local `Button` component with primary/secondary/outline variants.
- Inputs/textareas: native HTML elements with global CSS.
- Dropzone: local keyboard-accessible role/button implementation.
- Tables: custom CSS grids.
- Cards/panels: global `.glass-panel` and modern page-specific containers.
- Progress: custom `ProgressSteps`.
- ATS: custom `AtsScorecard`.
- Modals: custom overlays on resume/history pages.

### Spacing and responsive breakpoints

- Global container and workflow spacing.
- Breakpoints at 860 px and 720 px.
- Mobile layouts collapse grids and hide less critical columns.

### Inconsistencies

- Inline styles coexist with reusable CSS.
- Older card-oriented patterns remain in some pages.
- Button variants and custom inline button styles are mixed.
- Status color implementations differ across history/resume components.
- Some components use emojis as icons while others use inline SVG.
- Modal treatment is custom and duplicated.
- Navigation is now global, but active-state behavior is not consistently visible.

---

## 16. Complete Feature Inventory

| Feature | Status | Frontend | Backend | Notes |
|---|---|---|---|---|
| Master resume PDF upload | Complete | `/`, `/resumes` | POST master-resumes | PDF/50 MB checks |
| Resume file validation | Partially complete | filename/size | extension/size | No MIME signature/malware scan |
| Resume processing status | Partially complete | canonical profile polling | canonical profile task | ParseJob exists but is not used |
| Resume preview/download | Not implemented | none | none | Only compiled PDFs support preview/download |
| Resume rename | Not implemented | none | none | No endpoint |
| Resume replace | Not implemented | none | none | Upload creates new resume |
| Resume delete | Complete | `/resumes` | DELETE master-resumes | DB objects cascade; underlying files not deleted |
| Master resume reuse | Complete | optimize link | APIs | Existing resume ID passed to job workflow |
| Job description entry | Complete | `/`, `/jobs/[resumeId]` | POST job-descriptions | User text and optional display name |
| Job description analysis | Complete | polling | Celery + Groq | status stored on job |
| Tailoring plan generation | Complete | `/tailor/...` | Celery + Groq | can be rate-limited |
| Plan item approval/edit | Backend only | none | PUT plan items | Frontend review is read-only |
| Before/after change review | Partial | results page | plan items | Uses actual plan fields but no section navigation |
| ATS evaluation | Complete | AtsScorecard | deterministic evaluator | Algorithmic estimated score |
| PDF preview | Complete | iframe | download endpoint | Complete document only |
| PDF download | Complete | links | FileResponse | complete document only |
| DOCX generation | Not implemented | none | none | no endpoint/compiler |
| Resume editor | Not implemented | none | none | canonical JSON is not editable |
| Resume templates | UI only/partial | one template path | Jinja template | no template selection |
| Resume versioning | Not implemented | none | none | no version entity |
| Optimization history search/filter/sort | Complete | `/resumes/history` | documents list | local client filtering |
| Dashboard | Complete | `/dashboard` | master/doc list | real API-backed counts |
| Settings | UI only | `/dashboard/settings` | none | static workspace information |
| Profile | Not implemented | none | none | no route/page |
| Login/signup | Not implemented | none | none | dev bypass only |
| Authentication | Partially complete | none | dev bypass | not production auth |
| Production authorization | Partially complete | none | partial ownership checks | plan compile ownership not fully enforced |
| MatchResult persistence | Backend only/partial | none | model/migration | no verified active workflow population |
| ParseJob tracking | Backend only/partial | none | model/API | frontend does not use it |
| Background task monitoring | Partial | progress polling | Celery/Redis | no task dashboard or durable task ID UI |
| Caching | Not implemented | none | none | no Redis application cache |
| Pagination | Not implemented | none | none | list APIs return all records |
| API rate limiting | Not implemented | none | none | no middleware |

---

## 17. Technical Debt

1. Development-only authentication.
2. No frontend middleware/protected routes.
3. Mixed inline/global styling and duplicated UI markup.
4. Large client components with business logic and presentation combined.
5. No shared typed API client.
6. Inconsistent task success/failure reporting.
7. `ParseJob` model/API exists but is disconnected from active resume workflow.
8. `MatchResult` model/migration exists but is not a visible workflow dependency.
9. Master resume deletion does not remove underlying files.
10. No master resume rename/replace/download/preview endpoints.
11. Local filesystem storage is not scalable.
12. PDF compilation requires Docker and external Playwright image runtime.
13. No API pagination or server-side filtering.
14. N+1-like relationship fetching in document list.
15. No global error boundary or standardized notifications.
16. No browser test, E2E frontend suite, or Lighthouse CI.
17. No migration drift verification or production schema validation report.
18. No worker health monitoring or Celery dashboard.
19. No production deployment manifests for API/web.
20. No subscription/payment/application entities despite product planning concepts.

---

## 18. Recommended Improvements

### 1. Critical

- Implement production authentication and authorization.
- Enforce ownership for plan creation/compile/update operations.
- Correct Celery success/failure semantics.
- Make task enqueue/database state atomic or compensating.
- Add API error taxonomy and global frontend error handling.
- Validate uploaded file content/MIME and safe filenames.
- Clean local files when deleting resumes/documents.
- Add worker/API health checks and restart-safe state handling.

### 2. High priority

- Consolidate API calls into typed client modules.
- Add pagination/filtering server-side.
- Introduce durable task IDs/status records for every async operation.
- Use `ParseJob` or a unified async operation model consistently.
- Add idempotency for upload/task creation.
- Make PDF compiler a managed service or reliable local worker.
- Separate document preview/download storage from source uploads.
- Add resume management preview/download/replace/rename backend capabilities.

### 3. Medium priority

- Split large pages into workflow components.
- Standardize CSS and remove inline styles.
- Add server components for static/dashboard summaries where safe.
- Add browser E2E tests for core workflows.
- Add structured logging/tracing/APM.
- Add API pagination and caching.
- Introduce a proper resume editor and section model.
- Standardize status chips and tables.

### 4. Optional

- Add template marketplace/custom template selection.
- Add DOCX export.
- Add subscription/payment models.
- Add application tracking.
- Add vector search/semantic matching if embeddings become an actual feature.

---

## 19. Enhancv-Inspired Transformation Feasibility

### Experiences that can reuse existing functionality

- Guided upload → job → optimize → review → export flow.
- Read-only before/after comparison using tailoring plan items.
- ATS match scorecard.
- Resume library/history.
- Real PDF preview/download.
- Progress indicators for background processing.
- Grounded AI suggestions.

### Frontend-only development

- New polished editor shell and navigation.
- Resume templates gallery UI.
- Improved content review and section navigation.
- Section-level original/optimized comparison.
- Resume dashboard redesign.
- Template selection UI backed by existing one-template renderer.
- Better history filtering and responsive layouts.
- Accessibility improvements.

### Backend changes required

- Authentication and authorization.
- Master resume rename/replace/preview/download.
- Resume editing CRUD.
- Section reordering and versioning.
- Template persistence and selection.
- Plan approval/edit persistence in frontend workflow.
- Real application/job tracking.
- Robust task status and idempotency.
- Server-side search/filter/pagination.

### Database changes required

- Resume versions.
- Resume sections/entries as normalized or versioned JSON.
- Template catalog.
- User profile/preferences.
- Application tracking.
- Subscription/payment records.
- Explicit async job/task tracking.

### New infrastructure required

- Production object storage.
- Managed PDF renderer/worker.
- Auth provider/identity platform.
- Observability/APM.
- Queue monitoring.
- CDN/static asset strategy.
- Automated browser testing.
- Rate limiting and abuse protection.

---

## 20. Suggested Implementation Roadmap

### Phase 0 — Stabilize

1. Production auth.
2. Ownership checks.
3. Correct Celery success/failure semantics.
4. Durable task state.
5. File cleanup and safe upload validation.
6. API error standardization.

### Phase 1 — Foundation

1. Typed API client.
2. Shared state/error/loading primitives.
3. Server-side pagination/filtering.
4. Tests for upload → analyze → plan → compile.
5. Observability and worker health.

### Phase 2 — Resume management

1. Preview/download source resume.
2. Rename/replace.
3. Resume version history.
4. Associated optimization counts and status.

### Phase 3 — Editing experience

1. Resume section model/editor.
2. Section reordering.
3. Live preview.
4. Autosave.
5. Undo/redo.
6. Template selection.

### Phase 4 — Enhancv-style transformation

1. Guided resume workspace.
2. Section-level recommendations.
3. Rich template system.
4. Application tracking.
5. Export formats.
6. Analytics and user preferences.

### Phase 5 — Scale

1. Object storage.
2. Managed PDF worker.
3. Queue monitoring.
4. API caching/pagination.
5. Security hardening.
6. Production deployment and disaster recovery.

---

## Audit conclusion

CareerCompiler already has a meaningful AI-resume-processing backend and a usable multi-page frontend workflow. The strongest immediate opportunity is not to replace the architecture, but to stabilize task/auth/storage reliability and then build a richer resume editor and review experience on top of the existing canonical profile, tailoring plan, ATS evaluation, and compiled-document concepts.

The biggest blockers to an Enhancv-style product are:

- no interactive resume editor;
- no template catalog;
- no resume versioning;
- no production authentication;
- no durable task/status model across the full workflow;
- no source-resume preview/download;
- no managed PDF/storage infrastructure.

These are specific backend, database, or infrastructure requirements rather than cosmetic UI gaps.
