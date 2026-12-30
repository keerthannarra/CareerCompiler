# CareerCompiler — Firebase Authentication & Multi-User Isolation Audit (Phase A)

**Audit date:** 2026-12-30
**Scope:** Read-only inspection. No application code was modified.
**Repo state:** `main` @ `35da9e8` ("Update"), working tree clean.
**Prior audit:** `CAREERCOMPILER_AUDIT.md` (2026-12-29) — read. It predates the Firebase commit and is superseded here on everything auth-related.

---

## 1. Bottom line

Firebase was added in one commit (`35da9e8`) as a **Google-only frontend sign-in overlay** plus a **hand-rolled backend token verifier**. It is not wired into the product:

- There is **no login/signup page**. Authentication is a forced Google popup injected by a global `AuthGate` component in the root layout.
- The backend is still running in **dev-bypass mode** (`DEV_AUTH_BYPASS=true` in `apps/api/.env`). Anyone can impersonate the fixed dev user with a single header. Firebase verification is dead code in your local stack.
- The backend identifies users by **email**, not Firebase UID. `users.id` is a random UUID unrelated to the Firebase UID.
- The **tailoring-plans API has no authentication at all** — no `get_current_user`, no ownership check. Any authenticated or unauthenticated caller can read, create, or edit any plan by ID.
- Firestore and Firebase Storage are **not used**. Data lives in PostgreSQL and the local filesystem. There are no Firebase security rules to write because there is nothing to protect there.
- There is **no Firebase project configuration in the frontend** — `apps/web/.env.local` does not exist on disk. `firebase.ts` initialises with four `undefined` values.

The product today is functionally **single-tenant with a cosmetic login**. Multi-user isolation does not exist yet, and the gap is at the backend, not the UI.

---

## 2. What the Firebase integration actually added

Commit `35da9e8` (2026-12-30) touched 10 files. The auth-relevant additions:

| File | What it added | Assessment |
|---|---|---|
| `apps/web/src/lib/firebase.ts` (13 lines) | Firebase app + `getAuth()`, reads `NEXT_PUBLIC_FIREBASE_{API_KEY,AUTH_DOMAIN,PROJECT_ID,APP_ID}` | Config only. No `.env.local` on disk → all four values are `undefined` at runtime. |
| `apps/web/src/components/AuthGate.tsx` (62 lines) | `onAuthStateChanged` wrapper; a centered "Sign in to CareerCompiler" panel with a Google popup button; a **fixed-position "Sign out" button** floating over every authenticated page; monkey-patches `window.fetch` to add `Authorization: Bearer <token>` | The whole "extra UI" problem. See §4. |
| `apps/web/src/app/layout.tsx` | Wraps **every** route in `<AuthGate>`, including `/docs` | Global client-side gate. No Next.js middleware. |
| `apps/web/package.json` | `firebase ^11.0.0` | Client SDK only. |
| `apps/api/src/routers/auth.py` (+84) | `HTTPBearer`, cached Google x509 cert fetch via `httpx`, `jose.jwt` decode with `aud`/`iss` checks, then upsert `User` **by email** | Real signature verification, but hand-rolled and bypassed by config. See §3. |
| `apps/api/requirements.txt` | `firebase-admin>=6.5.0` | **Installed but never imported anywhere.** |
| `apps/web/next.config.ts` | rewrite already proxied `/api/*` → API | `Authorization` headers pass through the rewrite (verified: Next rewrites preserve request headers). |
| `Dockerfile` | API/worker image | No auth-related change. |

**Nothing else was added.** No login page, no signup page, no password reset, no email verification, no profile page tied to Firebase, no Firestore rules, no storage rules, no middleware, no session cookies, no account deletion.

---

## 3. Feature inventory — verified status

Legend: ✅ implemented · 🟡 partial · ❌ missing · 💥 broken/unsafe

### Authentication

| Feature | Status | Evidence |
|---|---|---|
| Firebase client SDK present | 🟡 | `apps/web/package.json`, `src/lib/firebase.ts`. Unconfigured: no `.env.local`. |
| Google sign-in | 🟡 | `AuthGate.tsx` `signInWithPopup(GoogleAuthProvider)`. Only reachable via the forced gate, no dedicated page, no error handling, no popup-blocked handling. |
| Email/password login | ❌ | Not in code. Firebase provider config not in repo. |
| Registration / signup | ❌ | No route, no form. |
| Show/hide password, confirm password | ❌ | No password UI exists. |
| Forgot password / reset | ❌ | Missing entirely. |
| Email verification | ❌ | No `sendEmailVerification`, no `emailVerified` check, no verification page. |
| Logout | 🟡 | `signOut(auth)` exists but only as an unstyled fixed button overlaying the app shell. |
| Session persistence | 🟡 | Firebase's own IndexedNode persistence works across refresh; there is no server-side session. `AuthGate` shows "Checking authentication..." on every load. |
| Auth state flicker handling | 💥 | `AuthGate` renders a full-screen placeholder on every client-side navigation, because each route's layout mounts a fresh `AuthGate` with `loading = true`. Expect visible flashing between dashboard/resumes/tailor pages. |
| Protected routes | 🟡 | `AuthGate` wraps all routes client-side. No `middleware.ts`. Pages render server-side and are reachable in HTML before the gate resolves. |
| Redirect-to-destination after login | ❌ | Not implemented. |
| Session expiry / revoked token handling | 💥 | Client never checks token expiry; backend `_verify_firebase_token` does check `exp` via `jose`, but it is bypassed. No re-auth on `auth/storage-error`. |
| Disabled / deleted account handling | ❌ | Nothing. |

### Backend authentication & authorization

| Feature | Status | Evidence |
|---|---|---|
| Backend token verification exists | 🟡 | `apps/api/src/routers/auth.py:58-71` — fetches Google certs, verifies RS256, `aud`, `iss`. Correct in principle. |
| Verification actually active | 💥 | `apps/api/.env` has `DEV_AUTH_BYPASS=true`. The bypass branch (`auth.py:122-150`) is the live path: `X-Dev-User-Id` header impersonates any user, default `11111111-1111-1111-1111-111111111111`. |
| Firebase Admin SDK used | ❌ | `firebase-admin` in requirements, zero imports. |
| Identity keyed on Firebase UID | 💥 | `auth.py:112` looks up `User.email`. Email is mutable → ownership can be reassigned by changing an email. `User.id` is a fresh UUID, unrelated to the Firebase UID. `apps/api/src/config.py:54-58` reserves `firebase_private_key*` / `firebase_client_email` fields that nothing reads. |
| Service-account credential handling | 🟡 | `firebase_private_key` etc. exist in `Settings` but are unused; nothing is committed to the repo. `apps/api/.env` is gitignored (verified). |
| Firestore security rules | ❌ | Firestore is not used at all. |
| Firebase Storage rules | ❌ | Storage is the local filesystem (`uploads/{user_id}/{resume_id}/{filename}`). |
| Ownership enforcement: master resumes | ✅ | List/detail/delete filter on `user_id` (`master_resumes.py:151,187,240,275`). |
| Ownership enforcement: job descriptions | ✅ | `job_descriptions.py:30,54,70`. |
| Ownership enforcement: ParseJob polling | ✅ | `jobs.py:43` joins through `MasterResume.user_id`. |
| Ownership enforcement: compiled documents | ✅ | `documents.py:29,110,126,168,187` filter `user_id`. |
| Ownership enforcement: tailoring plans | 💥 | **`tailoring.py` never calls `get_current_user`.** `GET /tailoring-plans/{id}` returns any plan by ID (line 58). `PUT /{id}/items` edits any plan (line 80). `POST /tailoring-plans` creates a plan over **any** `job_id` + `master_resume_id` pair with zero ownership validation (lines 28-50). This is the single worst hole: it exposes another user's parsed resume content and lets a caller compile a document from their plan. |
| Ownership enforcement: compile | 💥 | `documents.py:81-88` fetches the plan by ID with no ownership check, then stamps `user_id = caller`. Cross-tenant document generation is possible. |
| Cross-tenant enumeration hardening | 🟡 | Where ownership is enforced it returns 404 rather than 403 (good). Unenforced endpoints above defeat this. |
| Authenticated API contract preserved | ✅ | Adding a bearer token does not change any existing request/response shape. |

### User model & data isolation

| Feature | Status | Evidence |
|---|---|---|
| `users` table | ✅ | `id UUID, email unique, name, role, created_at` (`models/user.py`). |
| Firebase UID column | ❌ | Absent. No `firebase_uid` column or index. No migration exists for one. |
| `last_login_at` | ❌ | Absent. |
| Email-verified / account-status fields | ❌ | Absent. |
| Profile photo | ❌ | Absent (`photo_url` never read). |
| User preferences | ❌ | Absent; `/dashboard/settings` is static copy. |
| Profile API | 🟡 | `GET /api/v1/users/me` exists (`routers/users.py`), returns id/name/email/role only. |
| Resume / file ownership on disk | ✅ | Already partitioned `uploads/{user_id}/...`; the dev tree contains `uploads/11111111-…/`. Existing data will re-key cleanly once `User.id` is stable. |
| Celery ownership context | 🟡 | `task_parse_resume(resume_id, user_id, filename)` and `task_analyze_job(job_id, user_id)` carry `user_id`. `task_generate_tailoring_plan(plan_id)` and `task_compile_latex(document_id)` do **not** — they re-read the owning record from the DB, which is safe, but only because ownership is enforced at creation. Compile inherits a plan that was never ownership-checked, so a poisoned plan propagates. |
| Account deletion (Firebase + DB + files) | ❌ | Nothing. `users` has no delete endpoint; deleting a user would rely on cascade to `master_resumes`, and files are already left behind on resume delete. |
| Role-based access | ❌ | `role` column exists (`individual`/`coach`) with no enforcement anywhere. |

---

## 4. UI / navigation state — what is actually inconsistent

Good news first: **the shell you want already exists and is consistent.** `AppShell.tsx` is mounted by the layouts of `/dashboard`, `/resumes`, `/jobs`, `/tailor`, `/templates`, `/profile`, with sidebar (Home / Resumes / Templates / Optimize / History + Account section: Profile / Settings), route-aware active state, page title breadcrumb, and a working mobile drawer. Sidebar order matches your target exactly.

**What does not exist:** `/` (the Optimize workspace) has **no layout of its own** — it renders bare under `AuthGate` only, with no sidebar. That is a real shell gap.

The Firebase-specific UI debt is four things:

1. **`AuthGate`'s inline sign-in screen** — unstyled, hard-coded inline CSS, "Continue with Google" only. No CareerCompiler branding, no email/password, no forgot-password, no link to signup.
2. **The fixed-position "Sign out" button** (`AuthGate.tsx:53-58`) floating at top-right over the app shell, colliding with `AppShell`'s own header actions.
3. **`AuthGate`'s "Checking authentication..." full-screen `<main>`** — a second, non-branded layout stacked on top of `AppShell`, and it re-fires per route.
4. **No avatar/profile menu.** `AppShell` currently renders two dead placeholders: `<span class="app-header-avatar">CC</span>` with a `title` tooltip and `<span class="app-sidebar-avatar">CC</span>`. Your requested My Profile / Account Settings / Sign Out menu has to be built, not just restyled.

Nothing in the repo contains a "Firebase Login", "Firebase Register", "Authentication Dashboard" or "Firebase Profile" nav item — I grepped. **The redundant navigation you saw is the `AuthGate` chrome itself**, plus `AppShell`'s Account section duplicating Profile/Settings as sidebar nav rather than as a profile menu.

Two smaller notes:
- `/docs` is currently gated behind sign-in and renders inside `AuthGate` with no shell.
- There is **no auth CSS** in `globals.css` (4,406 lines) — no `.auth-*` classes exist. Every auth page must be new-but-on-system: reuse `--color-primary #635BFF`, `Button`, `.glass-panel`, existing breakpoints (860px / 720px).

---

## 5. Constraints that shape the fix

1. **Ownership must move to Firebase UID without breaking existing rows.** Existing Postgres rows reference `users.id`. The safe move is **not** to change how `user_id` columns work — it is to make `users.id` **equal to the Firebase UID** for new accounts and add a `firebase_uid` column for lookup. Existing rows keep their `users.id` and get linked to a Firebase account on first sign-in (linking by verified email), rather than being reassigned arbitrarily. This satisfies "do not arbitrarily assign existing records to users".
2. **Existing tests hard-code the dev user** (`tests/test_master_resumes.py:46,133`, `test_job_descriptions.py:10`, `test_e2e.py:11`, all sending `X-Dev-User-Id: 11111111-…`). Turning off the bypass breaks them unless dev-mode bypass stays available for tests, or the fixtures get a fake-token dependency.
3. **`CompiledResume.user_id` is `String`, not `UUID`** (`models/compiled_resume.py:16`), compared as `== str(user.id)`. Changing user ID semantics touches this. It is already string-safe for a UID.
4. **`TailoringPlan` has no `user_id` column at all.** Enforcing plan ownership needs either a migration adding `user_id` or a join through `MasterResume`/`JobDescription` (both of which are already owned). The join route needs **no schema change** — that is the backward-compatible option.
5. **`firebase-admin` is already installed** but unused. Using it (cert fetch + revocation check) is cheaper and safer than the current hand-rolled cert cache, which has no kid-rotation grace, no `sub` presence check, and no revocation check.
6. **Firebase project config lives outside the repo.** `apps/web/.env.local` does not exist on disk. Your Firebase project itself is invisible to this audit — sign-in providers enabled, and whether the web app is registered, are unknown and must come from you.

---

## 6. Risk ranking

| # | Issue | Severity | Why it matters |
|---|---|---|---|
| 1 | `DEV_AUTH_BYPASS=true` is the live auth path | Critical | Local API accepts any identity via one header. Any deploy that forgets to flip it is fully open. |
| 2 | Tailoring-plan endpoints are unauthenticated | Critical | Read another user's parsed resume and edit their plan by guessing an ID. |
| 3 | `/documents/compile` accepts an unowned plan ID | Critical | Generate a PDF from another user's resume content. |
| 4 | Identity keyed on email, no `firebase_uid` | High | Changing or reusing an email silently transfers ownership. |
| 5 | `AuthGate` re-mounts per route and repaints | High | Constant auth flicker; makes the app feel broken after login. |
| 6 | No login/signup/reset/verify pages | High | No email/password product path; Google popup is the only door and has no error handling. |
| 7 | `firebase-admin` unused, hand-rolled cert verification | Medium | No revocation check, no kid rotation grace period, extra failure surface. |
| 8 | `/` outside the shell, dead avatar placeholders | Medium | Navigation looks inconsistent between Optimize and every other page. |
| 9 | Account deletion does not exist | Medium | Cannot satisfy a delete-account requirement without a new flow. |
| 10 | Resume delete leaves files on disk (pre-existing) | Medium | Account deletion would leak files unless fixed in the same sweep. |

---

## 7. Implementation plan

Scope discipline: this is **auth + isolation + shell consistency + account management**. It is not resume editing, templates persistence, pagination, or Celery reliability fixes. Those stay out.

### Phase B — Layout & navigation unification
- Move `AuthGate` out of `app/layout.tsx` into the **authenticated group only**; add a public layout for `/login`, `/signup`, `/forgot-password`.
- Give `/` its own layout so Optimize gets the shell.
- Replace the fixed Sign-out button and the sidebar "Account" nav group with a real **avatar → menu (My Profile / Account Settings / Sign Out)** in `AppShell`'s header.
- Delete the inline gate CSS; add auth styles to `globals.css` on existing tokens.
- **Files:** `app/layout.tsx`, `components/AuthGate.tsx`, `components/AppShell.tsx`, new `(auth)/` group layouts, `app/globals.css`.

### Phase C — Authentication flows (Google-only)
- One branded sign-in page `/login` (CareerCompiler branding, Google button, error states). No signup, forgot-password, or verification pages — see §8.
- Mount **one** auth subscription once above the authenticated tree (context provider), so no route re-renders "Checking authentication…".
- Friendly mapping for the errors that can actually occur: `auth/popup-blocked`, `auth/popup-closed-by-user`, `auth/unauthorized-domain`, `auth/network-request-failed`, `auth/operation-not-allowed`, `auth/account-exists-with-different-credential`, `auth/user-disabled`.
- Preserve destination after sign-in; redirect signed-in users away from `/login`.
- **Files:** new `app/login/`, new `components/AuthProvider.tsx`, `components/SigninCard.tsx`, `lib/firebase.ts`, `app/globals.css`.

### Phase D — Identity & multi-user ownership (backend)
- Alembic migration: add `users.firebase_uid` (unique, nullable → backfilled) + `last_login_at`.
- Resolve users by Firebase UID; link pre-existing accounts to a Firebase UID **only** on verified-email first sign-in. No bulk reassignment.
- Keep `users.id` as the FK everything already uses — no re-keying of `master_resumes`, `job_descriptions`, `compiled_resumes`.
- Enforce plan ownership. Preferred no-schema-change route: join `TailoringPlan → MasterResume.user_id` (and `JobDescription.user_id`) in `tailoring.py` and `documents.py:81`.
- **Files:** `alembic/versions/*`, `models/user.py`, `routers/auth.py`, `routers/tailoring.py`, `routers/documents.py`.

### Phase E — Backend auth hardening
- Replace hand-rolled cert verification with `firebase_admin.auth.verify_id_token` (revocation + kid rotation handled); add `sub` (UID) as the identity, not `email`.
- Make `DEV_AUTH_BYPASS` an explicit opt-in for local/test only, with a loud startup warning when it is on outside `development`.
- Update `tests/` to the new auth path (fake-verify dependency in dev mode).
- **Files:** `routers/auth.py`, `config.py`, `tests/conftest.py`, existing test files.

### Phase F — Profile, settings, account deletion
- Profile page backed by `/users/me` + Firebase profile: photo, name, email, account created date. (Google accounts arrive verified, so the verified badge is always on but shown.)
- Settings page: sign out everywhere, **delete account** with typed confirmation. No change-password control — a Google account's password is changed at Google, not here.
- Backend `DELETE /users/me`: Firebase user delete + DB cascade + file cleanup under `uploads/{user_id}/`.
- Guard background tasks against deleted users (verify the owning record still exists before writing).
- **Files:** `app/profile/`, `app/dashboard/settings/`, `routers/users.py`, `services/file_storage.py`.

### Phase G — Testing
- Backend pytest for two-user isolation: User B gets 404 for A's resume / job / plan / document / download / delete; unauthenticated requests rejected; plan-compile cross-tenant attempt rejected.
- Manual/UI checklist: sidebar identical on all authenticated routes incl. `/`; login/signup branded; avatar menu; sign-out; mobile drawer; refresh keeps session; no flicker.
- **Files:** `tests/test_auth_isolation.py`, `tests/conftest.py`.

**Suggested commit order:** B → C → D → E → F → G. D and E are the security core; B and C are independent of them and can ship first for the UI win.

---

## 8. Decisions (owner's calls, 2026-12-30)

These three answers set the scope. They cut roughly half of the originally requested page list.

1. **Authentication provider: Google only.** No email/password provider is enabled in the Firebase console, and none will be added.
   - Login and signup collapse into **one branded sign-in page** with the Google button. There is no separate `/signup`, no full-name/password/confirm-password form (Google supplies name and email), no password validation, and no forgot-password/reset flow — Google's own account recovery handles that.
   - **Email verification is out of scope.** A Google sign-in always arrives with `email_verified: true` in the ID token, so there is no unverified state to render, resend, or gate on. If email/password is ever enabled, this becomes a real requirement again.
   - "Existing account / weak password / invalid email" error states are out too. The live set is: `auth/popup-blocked`, `auth/popup-closed-by-user`, `auth/unauthorized-domain`, `auth/network-request-failed`, `auth/operation-not-allowed`, `account-exists-with-different-credential`, `auth/user-disabled`.
2. **Session model: bearer ID token to the API through the existing `/api` rewrite.** No Next.js middleware, no session cookie. All enforcement lives in FastAPI.
   - Consequence worth stating plainly: a middleware guard on a client-readable cookie is only a UI convenience — a caller can bypass it and hit the API directly. The security requirement ("do not rely exclusively on hiding records in the frontend") is met entirely by Phase D/E, which is where the real holes are.
   - The auth-flicker fix therefore has to come from **one auth subscription mounted once** above the route tree, not from per-layout gates.
3. **Legacy data: link on sign-in.** `users.id` stays the foreign key every table already uses. A new `users.firebase_uid` column (unique, indexed) is attached to an existing row when a Google sign-in's **verified** email matches that row's email. No bulk reassignment, no re-keying of `master_resumes` / `job_descriptions` / `compiled_resumes`, no touching `uploads/{user_id}/`. Accounts whose email matches nothing get a fresh `users` row keyed by their Firebase UID.

### Scope that this removes

Signup form, password rules, confirm-password, forgot-password, reset-password, email-verification pages, Firebase Storage rules, Firestore rules. None of these are built. They would be 5 pages and 2 rule files protecting a provider and a storage system this app does not use.

## 9. Verification performed / not performed

**Verified by reading:** all `apps/web` source files, `AppShell`, `AuthGate`, `firebase.ts`, all route layouts, `next.config.ts`, `apps/web/package.json`, `apps/api` auth/user/main/config routers, `tailoring.py`, `documents.py`, `jobs.py`, ownership greps across `routers/`, `celery_app.py` task signatures, `models/compiled_resume.py`, alembic history, `Dockerfile`, `apps/api/.env` key names and `DEV_AUTH_BYPASS` value, `.gitignore` coverage of `.env*`, commit `35da9e8` diffstat, uploads tree, absence of `middleware.ts`, absence of Firestore/Storage usage, absence of `.env.local`, absence of auth CSS.

**Not verified:** the live Firebase console (providers enabled, authorized domains, whether email/password is on); the runtime Postgres contents (row counts, whether more than the dev user exists); whether a Firebase service account is configured anywhere outside the repo; whether `firebase-admin` is installed in the current Python environment; a live browser run of the current sign-in flow.
