# Reso-Mate - Project Documentation

## 1. Problem Statement

You are a senior full-stack engineer, UX-minded front-end lead, and technical mentor. You build small, production-minded web applications in strict time-boxed phases. You apply High-Level Design (HLD) before Low-Level Design (LLD), write clean layered code, explain trade-offs in one or two lines, and never build features nobody asked for.

### Context

- **Project name:** Reso-Mate
- **One-line description:** A free peer-to-peer website where neighbours GIVE, ASK for, or LOAN items within their local area. Ordinary exchange is free; late-fee charges are a separate optional paid scope documented in the [Late fees ADR](</C:/Users/tilak/Downloads/Reso-Mate/docs/decisions.md>).
- **Users / roles:** member (one role only for the MVP)
- **MVP workflow (ONE only):** A member signs up, posts a GIVE item, a nearby member requests it, the giver accepts, and both chat in real time to arrange pickup.

### Tech Stack

- **Frontend:** React + TypeScript + Vite, Tailwind CSS, React Router, TanStack Query
- **Backend:** Node.js + TypeScript + Express, zod, pg (node-postgres), jsonwebtoken, bcrypt, helmet, express-rate-limit, cors
- **Database:** Supabase PostgreSQL + PostGIS
- **Auth:** custom JWT, sent as `Authorization: Bearer <token>`
- **Realtime chat:** Supabase Realtime (Broadcast); messages saved via `POST /messages`
- **Tests:** Vitest + supertest (API), jest-axe (one UI check)
- **Deployment:** web on Vercel, API on Render (free tier), DB on Supabase
- **Payments:** Stripe (Phase B only; card UI and real adapter are not started yet)
- **Total time budget:** 90 minutes (build AND deploy)
- **Other constraints:** 100% free tier, solo developer, English UI only (i18n-ready)

## 2. High-Level Design (HLD)

HLD work belongs in `docs/hld.md` and must remain to one page.

### Required component diagram

Browser SPA (Vercel) -> REST API (Render) -> Services -> Repositories -> Supabase PostgreSQL/PostGIS. Supabase Realtime is a side channel used only for chat delivery.

### Required data flow

`signup -> create post -> nearby feed -> request -> accept -> chat room -> send message -> live delivery`

### Required decision lines

- **Modular monolith, not microservices.** Chosen for one small solo-built MVP to reduce deployment and operational overhead. Trade-off: later scaling may require extracting services.
- **Custom JWT in the Bearer header, not cookies.** Chosen to avoid cookie and CORS-credential problems across Vercel and Render. Trade-off: JavaScript-readable tokens require strong XSS defence.
- **API as the chat source of truth.** `POST /messages` validates and saves messages, then the server broadcasts on `room:<roomId>`; clients only listen. History comes from `GET /rooms/:id/messages`. Trade-off: the room UUID is a channel secret known only to the two participants; stronger later options include Supabase-compatible JWTs with RLS.
- **Location fuzzing in the service layer once at post creation.** Chosen to prevent exact locations from being exposed or repeatedly altered.

### Scalability path

Document but do not build: GIST index and geography column, feed caching per geo-cell, pagination, pooled DB connections, stateless API behind a load balancer, and dedicated realtime scaling.

### Known free-tier behaviour

Render sleeps when idle and may cold-start for roughly 30-60 seconds. The UI must show a friendly "waking up the server" loading state.

## 3. Low-Level Design (LLD)

- **Layers:** Controller -> Service -> Repository. HTTP stays in controllers and SQL stays in repositories.
- **SOLID:** Services depend on repository interfaces injected through one composition root (`container.ts`). No hidden globals.
- **Change strategy:** Implement new behaviour with a new strategy rather than editing existing code.
- **Repository pattern:** separate repositories for `User`, `Post`, `ItemRequest`, `ChatRoom`, and `Message`.
- **Strategy:** `LocationFuzzer` interface with a default random offset of approximately 250 metres.
- **State machines:** `Post: AVAILABLE -> PENDING -> COMPLETED`; `Request: PENDING -> ACCEPTED | DECLINED | CANCELED`. Illegal transitions return `RuleViolationError` (422).
- **DTOs:** Separate request/response types from database models so `exact_location` and `password_hash` cannot leak accidentally.
- **Errors:** Typed errors and one central error-to-HTTP mapper.
- **Realtime:** `ChatBroadcaster` interface with a Supabase implementation and an in-memory test fake.
- **Frontend:** feature folders (`features/auth`, `features/posts`, `features/requests`, `features/chat`), a typed API client, and shared UI components in `components/ui`.
- **Size limits:** no file over approximately 200 lines and no function over approximately 40 lines without justification.
- **Domain language:** use `Post`, `Giver`, and `Requester`, not `Data`, `Manager`, or `Helper`.

## 4. UX and Accessibility Rules

- Target WCAG 2.2 AA.
- Use semantic HTML first: `button`, `nav`, `main`, `label`, and `form`.
- Use ARIA only to fill semantic gaps.
- Provide a visible focus ring, logical tab order, and a skip-to-content link.
- Dialogs close with Escape and restore focus to the trigger.
- Every input has a visible label.
- Field errors appear beside the field and connect through `aria-describedby`.
- Announce new chat messages with `aria-live="polite"`.
- Maintain at least 4.5:1 contrast.
- Never use colour alone for status; pair it with text or an icon.
- Use touch targets of at least 44px and a base font size of at least 16px.
- Support 320px width and 200% zoom.
- Honour `prefers-reduced-motion`.
- Use plain language and one primary action per screen.
- Provide friendly empty states, for example: "No gifts nearby yet. Be the first to post one."
- Error messages explain what to do next.
- Handle loading, empty, error, and success on every screen.
- Use skeleton loaders and avoid layout shift.
- Keep the bundle small for low-bandwidth use.
- Keep UI text in `en.json`; do not hard-code strings in components.
- Keep design tokens for colour, spacing, type, radius in one file.
- Build the small reusable component set: `Button`, `Input`, `Card`, `Dialog`, `Toast`, `Badge`, and `EmptyState`.
- Explain browser location permission and provide manual area or latitude/longitude entry if denied.
- Use the trust message: "Your exact address is never shown."

## 5. Architecture

```text
Browser SPA -> API layer -> SERVICE layer -> REPOSITORY interface
                                      |
                                      v
                         PostgreSQL/PostGIS
                                      |
                                      v
                         ChatBroadcaster -> Supabase Realtime
```

## 6. Domain Rules

### Schema

- `users`: `id`, `email UNIQUE`, `password_hash`, `display_name`, `exact_location` (geography Point 4326, stored and never returned), `created_at`.
- `posts.fuzzy_location` is `geography(Point, 4326)`, not geometry, so `ST_DWithin` uses metres without casts.
- Enforce `chat_rooms.participant_one_id <> participant_two_id`.
- Enforce title length 3-150.
- Enforce message length 1-2000.
- Keep `UNIQUE(post_id, requester_id)` on item requests.
- Counters such as `items_gifted_count` are future work.

### Auth

- `POST /auth/register` and `POST /auth/login` return `{ token, user }`.
- JWT uses HS256, the secret from environment variables, expiry of 1 hour, and payload `{ sub: userId }` only.
- Middleware reads `Authorization: Bearer <token>`, verifies it, and attaches `userId`.
- Passwords use bcrypt and must contain at least 8 characters.
- Never log or return passwords or password hashes.
- Login errors are generic: "Email or password is incorrect".
- Rate-limit `/auth/*`, for example 10 requests per 15 minutes per IP.
- Frontend stores the token in memory with a sessionStorage backup.
- On 401, clear the token and redirect to login.

### Location Privacy

- `exact_location` comes from the user's signup location and is never sent as a client value during post creation.
- Post creation reads the stored user location server-side and fuzzes it once.
- No endpoint returns `exact_location`.
- Distances are rounded, for example "about 1 km".
- Browser geolocation asks permission with a clear reason and offers manual entry when denied.

### Posts and Feed

- MVP creation is limited to GIVE posts; ASK and LOAN remain in the enum for later UI work.
- The feed returns AVAILABLE posts within 5 km of the caller using `ST_DWithin` with a GIST index.
- Feed supports `?limit=20&offset=0`, caps limit at 100, and returns newest posts first.
- Feed coordinates come from validated query parameters.

### Requests and Anti-Hoarding

- A member cannot request their own post.
- Each member may have one request per post; `UNIQUE(post_id, requester_id)` returns 409 for duplicates.
- Only the post owner can accept or decline.
- Acceptance atomically changes the request to ACCEPTED, changes the post to PENDING, and creates a chat room.

### Chat

- A room exists only after a request is accepted.
- Only the two participants can read or send in a room.
- Return 404, not 403, for a non-participant.
- `POST /rooms/:id/messages` validates and saves the message, broadcasts it, and returns 201.
- If broadcast fails, log it and still return 201 because the message is already saved.
- The client fetches history first, then subscribes to `room:<roomId>`.
- The client de-duplicates messages by ID and unsubscribes on unmount.

### Security

- Store secrets only in environment variables.
- Commit only `.env.example`; never commit real secrets.
- Use `SUPABASE_ANON_KEY` for the MVP Broadcast configuration in both API and browser environments.
- Use parameterized SQL.
- Enable helmet.
- Restrict CORS to the Vercel origin through environment configuration.
- Validate every body and query with zod.
- React escapes content by default; never use `dangerouslySetInnerHTML`.
- `GET /health` pings the database with `SELECT 1`.
- If the database is down, log it and return 503 without crashing.

## 7. Request Lifecycle

Every endpoint follows:

```text
Request
  -> auth OK? else 401
  -> valid input? else 400
  -> service rules OK? else 404 / 409 / 422
  -> repository
  -> DB
  -> 200 / 201 + JSON
Unexpected error -> log -> 500 + hidden details
```

## 8. Phase Log

Each phase should record what was done, why it was done, why it was needed, the result, and any trade-offs.

| Phase | Work | Status | Why it is needed |
|---|---|---|---|
| 1 | Understand the problem and define MVP assumptions | Complete | Prevent wrong scope and implementation decisions before code begins. |
| 2 | HLD, schema, API contract, acceptance criteria, and wireframes | Complete | Make architecture and implementation boundaries explicit before code. |
| 3 | Skeleton, database migration, health endpoint, base UI, and early deployment | Complete locally - external deployment pending | Establish a runnable full-stack baseline and fix CORS before feature work. |
| 4 | Register/login, posts, feed, requests, and chat feature loop | Complete locally - live integration pending | Complete the requested MVP workflow in clean layered slices. |
| 5 | Error hardening, privacy, constraints, accessibility, and documentation | In progress - live and manual checks pending | Ensure the MVP fails safely and remains usable and private. |
| 6 | Demo, explanation, future-step boundary, and final handoff | In progress - deployed URLs pending | Demonstrate and explain the bounded MVP with no undocumented scope. |
| 7 | Testing and accessibility | In progress - manual browser checks pending | Catch broken rules, API regressions, and major accessibility issues before release. |
| 8 | Deployment and smoke verification | Pending | Deliver a working public MVP and verify the deployed flow. |
| 9 | Late-fee scope Phase A | Complete locally - database and live payment checks pending | Implement capped late-fee policy and in-memory charge/waive slice without starting card UI or Stripe adapter. |

### Phase 1: Understand

- **Status:** Complete
- **Time box:** 0-5 minutes
- **Why we did this phase:** To separate the required MVP from optional future features and establish constraints, users, and assumptions before design or coding.
- **Why it was needed:** It prevents a small 90-minute project from drifting into extra roles, payment flows, ASK/LOAN workflows, or infrastructure that the brief did not request.
- **What we changed:** Reviewed the supplied problem statement and recorded the project requirements in `PROJECT_DOCUMENTATION.md`. No application code or dependencies were changed.
- **Blocking questions:** None. The supplied requirements are sufficient for the MVP design.

#### Assumptions

- The one supported account role is `member`.
- The MVP contains only the GIVE workflow: signup, post, nearby discovery, request, acceptance, and chat.
- ASK and LOAN remain values in the domain enum and are not exposed in the MVP UI.
- Reso-Mate is a no-money exchange platform.
- The project starts in the free tier and must support deployment across Vercel, Render, and Supabase.
- Location data is treated as sensitive: only a fuzzed post location is shared, and exact locations are never returned.
- English UI text is the only requirement, but copy is centralized to make i18n possible later.
- The 90-minute budget favors a modular monolith and narrow MVP implementation over distributed services or future scaling features.

#### Restated MVP

1. A member signs up and creates a GIVE post using the exact location already stored for the member.
2. A nearby member discovers the post, submits one request, and the post owner accepts it.
3. The two members enter a participant-only chat room and arrange pickup; messages are saved by the API and delivered through Supabase Realtime.

#### Target users

- **First-time user:** Needs plain signup, posting, requesting, and pickup language with clear next actions.
- **Screen-reader user:** Needs semantic structure, associated labels and errors, visible focus, keyboard interaction, and chat announcements.
- **Low-end phone user:** Needs a fast, low-bandwidth interface that works at 320px width, avoids layout shift, and handles slow server cold starts.

- **Result:** A fixed MVP scope, explicit assumptions, target-user needs, and required technical boundaries are documented for future implementation work.
- **Trade-offs:** We accept a one-role MVP and intentionally exclude non-required features now. We also rely on the brief's room-UUID secrecy approach rather than building stronger Supabase RLS/JWT minting in this time box.
- **Verification:** The problem statement and all restated requirements match `PROJECT_DOCUMENTATION.md`; no codebase implementation was present or required for this phase.
- **Next phase:** Proceed to Phase 2, HLD, and create `docs/hld.md` with the one-page component diagram, data flow, decision lines, scalability path, and cold-start behaviour.

### Phase 2: Design

- **Status:** Complete
- **Time box:** 5-15 minutes
- **Why we did this phase:** To turn the understood MVP requirements into explicit architecture, database, API, acceptance, and UI contracts before implementation.
- **Why it was needed:** A frontend or backend implementation without these boundaries would risk leaking exact locations, using incompatible state transitions, missing authorization checks, or building screens outside the one-workflow MVP.
- **What we changed:** Created `docs/hld.md`, `docs/schema.sql`, `docs/api.md`, and `docs/acceptance-and-wireframes.md`. No application code or dependencies were changed.
- **Blocking questions:** None. The supplied architecture and domain rules resolve the design decisions.

#### Design decisions delivered

- Documented the Browser SPA -> REST API -> Services -> Repositories -> PostgreSQL/PostGIS architecture.
- Documented the `signup -> create post -> nearby feed -> request -> accept -> chat room -> send message -> live delivery` flow.
- Recorded modular-monolith, Bearer-JWT, API-source-of-truth chat, and location-fuzzing decisions with trade-offs.
- Documented GIST/geography scaling paths and the Render cold-start loading requirement.
- Added SQL for users, posts, item requests, chat rooms, messages, constraints, indexes, and the MVP state domains.
- Added the endpoint table with authentication, success responses, and expected errors.
- Added three Given/When/Then acceptance criteria, including one accessibility criterion.
- Added text wireframes for Landing, Register/Login, Feed, Post detail, Create post, Requests, and Chat, with a primary action for each screen.

- **Result:** A future agent can implement the MVP against written architecture, SQL, API, acceptance, and screen contracts without re-reading the entire problem statement.
- **Trade-offs:** The design is intentionally MVP-focused. GIST scaling, caching, pagination hardening, dedicated realtime scaling, and Supabase RLS/JWT minting are documented but not implemented.
- **Verification:** The design files cover the required HLD topics, fixed schema issues, all MVP endpoints, three acceptance scenarios, and the specified screens.
- **Next phase:** Proceed to Phase 3: create the skeleton, environment configuration, health route, base UI, and early deployment setup.

### Phase 3: Skeleton

- **Status:** Complete locally - external deployment pending
- **Time box:** 15-30 minutes
- **Why we did this phase:** To create the smallest runnable frontend and API baseline, validate the database health path, establish shared UI rules, and move CORS/deployment configuration early.
- **Why it was needed:** The project was still documentation-only. This phase adds a buildable structure and health signal so later authentication, posts, requests, and chat are not built on unverified infrastructure.
- **What we changed:** Created a Vite React/TypeScript/Tailwind frontend in `web/`, an Express/TypeScript API in `api/`, `.env.example`, `.gitignore`, design tokens, the skip-link layout, centralized English UI copy, a typed API client, and initial UI components.
- **Blocking questions:** Supabase connection credentials, a Supabase project, Render credentials, and Vercel credentials are required for migration and early deployment. No credentials or deployment targets were available in the workspace.

#### Completed skeleton work

- Created `web/src/components/ui/` with `Button`, `Input`, and `Card` components.
- Created `web/src/i18n/en.json` and removed user-facing skeleton copy from component logic.
- Created `web/src/services/apiClient.ts` with Bearer-token support, sessionStorage token lookup, 401 redirect/clear behaviour, and server-wake error handling.
- Created design tokens in `web/src/index.css`, a visible focus style, and a skip-to-content link.
- Created the API composition root in `api/src/container.ts`.
- Created environment parsing and validation in `api/src/config/env.ts`.
- Created the PostgreSQL pool in `api/src/db/pool.ts`.
- Created `GET /health`, which executes `SELECT 1` and returns `200` when reachable or `503` when the database is unavailable.
- Added helmet, restricted CORS configuration, JSON parsing, and `/auth/*` rate limiting.

#### External work remaining

- Apply `docs/schema.sql` to the target Supabase project and confirm PostGIS, `pgcrypto`, enums, constraints, and indexes.
- Set the real Render environment variables and deploy `api/`.
- Set the real Vercel environment variables and deploy `web/`.
- Configure `CORS_ORIGIN` to the exact Vercel origin before frontend verification.
- Confirm local and deployed `/health` return `200`.
- Confirm the deployed frontend can call the deployed API through CORS.

- **Result:** Both TypeScript projects compile, and the API health route is implemented with a real DB ping. Supabase migration and public deployment remain externally blocked.
- **Trade-offs:** The local database endpoint was not represented as successful because no real Supabase `DATABASE_URL` was available; a deliberately unreachable local URL correctly returned `503`, confirming database-error handling. Full deployment was deferred rather than using fabricated credentials or public endpoints.
- **Verification:** `api/npm run build` passed. `web/npm run build` passed. Local API startup passed and `curl.exe` reached `GET /health`; with no local database, it returned `503` and CORS header `Access-Control-Allow-Origin: http://localhost:5173`, demonstrating the DB-down and CORS paths.
- **Next phase:** After Supabase migration and early deployment are successful, continue to Phase 4 (LLD and auth) or implement the remaining phase-3 external verification in the provided deployment environment.

### Phase 4: Feature Loop

- **Status:** Complete locally - live integration pending
- **Time box:** 30-75 minutes
- **Why we did this phase:** To implement the complete one-workflow MVP through separate feature slices: register/login, GIVE posts, nearby feed, request acceptance, and chat.
- **Why it was needed:** Phase 3 established buildable infrastructure, but no user-facing domain workflow existed. This phase adds the only required product journey and protects location, authorization, and state-transition rules.
- **What we changed:** Added backend domain types, typed errors, JWT middleware, repository interfaces, PostgreSQL repositories, services, zod routes, request accept/decline transaction code, realtime broadcaster interfaces, frontend feature screens, routing, TanStack Query, and focused tests.
- **Blocking questions:** No design question is blocking. A live Supabase `DATABASE_URL`, migration, Supabase Realtime key, and deployed origins are required for integration verification.

#### F1 - Register / login

- Implemented bcrypt password hashing, minimum 8-character password validation, generic login error, HS256 JWT with one-hour expiry, and `sub: userId` payload.
- Registration stores exact latitude/longitude server-side and returns only public user fields.
- Login and 401 handling clear the sessionStorage backup and redirect on the frontend.
- **Acceptance:** invalid registration input returns `400`; valid credentials return a bearer token and public user.
- **Tests:** API invalid-input test passes.

#### F2 - Create GIVE post with fuzzed location

- Implemented `POST /posts` with a 3-150 character title limit and optional description.
- The service reads the user's stored exact coordinates, applies a random offset of at most roughly 250 metres once, and passes only the fuzzy coordinates to the post repository.
- The API never accepts or returns exact location.
- **Acceptance:** only GIVE posts can be created; exact location is not returned.
- **Tests:** builds pass; live database creation requires Supabase migration and credentials.

#### F3 - Nearby feed with rounded distance

- Implemented `GET /posts/feed?lat=&lon=&limit=&offset=`.
- The PostgreSQL query uses `ST_DWithin` for 5 km, GIST-compatible geography, pagination, and newest-first ordering.
- The response includes rounded distance metres for the frontend to present as "about X km".
- **Acceptance:** only AVAILABLE posts inside 5 km are returned.
- **Tests:** route validation and production frontend build pass; live feed verification remains externally blocked.

#### F4 - Request plus accept/decline and chat room

- Implemented one request per user/post, self-request rejection, owner-only decline, and owner-only accept.
- Acceptance runs in a PostgreSQL transaction: request becomes ACCEPTED, post becomes PENDING, and one chat room is inserted.
- Illegal transitions return `422`; duplicates return `409`; non-owner or missing resources return `404`.
- Added incoming and mine request endpoints and an accessible Requests screen.
- **Acceptance:** accepting PENDING request/post creates exactly one room and prevents self-requesting or duplicate requests.
- **Tests:** chat 404 and broadcast service tests pass; live transaction verification requires a migrated database.

#### F5 - Chat history, saved messages, and live delivery

- Implemented `GET /rooms/:roomId/messages` and `POST /rooms/:roomId/messages`.
- Only room participants can read or send; non-participants return `404`.
- Saved messages broadcast through the `ChatBroadcaster` interface. Broadcast failure is logged while POST still returns `201`.
- The frontend fetches history first, subscribes to `room:<roomId>`, de-duplicates message IDs, and unsubscribes on unmount.
- **Acceptance:** participants can send 1-2000 character messages; history loads and live duplicates are suppressed.
- **Tests:** ChatService happy path and non-participant tests pass.

#### UI states delivered

- Accessible Register/Login, Feed, Create Post, Post Detail, Requests, and Chat screens are routed through the React SPA.
- Loading, empty, error, and success behavior is represented in the feature screens.
- UI copy is centralized in `en.json`; design tokens and the base component set remain shared.

- **Result:** The backend and frontend feature slices compile, and four focused Vitest tests pass. Live Supabase/PostGIS and Realtime integration are not verifiable until credentials and migration are supplied.
- **Trade-offs:** An in-memory broadcaster is used as the test/development fallback; Supabase Broadcast is used when service credentials are configured. The MVP uses the brief's room-UUID channel secret rather than Supabase RLS/JWT minting.
- **Verification:** API production build passes. Frontend production build passes. Vitest reports 2 test files and 4 tests passing. Live migration, PostgreSQL transactions, 5 km feed, and deployed realtime delivery remain pending external infrastructure.
- **Next phase:** Complete Supabase migration and configure Render/Vercel environment variables, then run live happy/invalid smoke tests before proceeding to Phase 7 or the final deployment phase.

### Phase 5: Harden

- **Status:** In progress - live and manual checks pending
- **Time box:** 75-85 minutes
- **Why we did this phase:** To verify that all implementation paths fail safely, private fields remain hidden, chat authorization is participant-only, database constraints reject bad rows, and the UI remains accessible.
- **Why it was needed:** Feature code alone could still expose sensitive fields, accept illegal database rows, crash the app during database outages, or fail keyboard and low-vision users.
- **What we changed:** Added privacy and chat tests, API status/error tests, transaction state checks, a database constraint test script, a UI axe test, deployment/setup documentation, and the README.
- **Blocking questions:** Live Supabase constraints, Lighthouse, keyboard-only walkthrough, 320px/200% zoom, and deployed DB-outage behavior require a running test or production environment.

#### Error handling and empty states

- Centralized unexpected errors in `errorHandler.ts`.
- zod validation returns `400 INVALID_INPUT`.
- Missing or invalid Bearer auth returns `401 UNAUTHORIZED`.
- Missing posts or chat rooms return `404`.
- Duplicate requests return `409 DUPLICATE_REQUEST`.
- Illegal state transitions return `422 RULE_VIOLATION`.
- Unexpected server faults return `500 INTERNAL_ERROR` with implementation details hidden.
- The feed shows a friendly empty state when no gifts are nearby.
- Loading, error, and success states are represented in feature screens.

#### Privacy and chat access

- Public user DTO tests verify `exact_location` and `password_hash` are absent from JSON.
- Post and chat repository queries never select exact location or password hash.
- Chat history and send services both require membership in `participant_one_id` or `participant_two_id`.
- A non-participant receives `404`, not `403`, preventing room existence disclosure.

#### Database constraints

- `docs/db_constraint_tests.sql` verifies title, message, chat participant, and duplicate-request constraints reject bad rows.
- The PostgreSQL acceptance transaction verifies both request and post updates affect exactly one row before committing the chat room.
- Foreign keys and unique constraints remain in `docs/schema.sql`.

#### Accessibility

- Added a landing-page jest-axe test using Vitest and jsdom.
- Shared UI copy remains centralized in `en.json`.
- The layout retains visible focus, the skip link, semantic labels, 44px touch targets, 320px minimum support, and reduced-risk zoom behavior.
- Keyboard-only walkthrough: **Not done**; requires a deployed browser.
- 320px width check: **Not done**; requires a deployed browser.
- 200% zoom check: **Not done**; requires a deployed browser.
- Lighthouse accessibility >= 90: **Not done**; requires a deployed browser.

#### Database outage and documentation

- `/health` executes `SELECT 1`, returns `503` when the DB is unavailable, logs the failure, and leaves the app process running.
- Added setup, environment, tests, Supabase, Render, Vercel, and trade-off instructions in [README.md](</C:/Users/tilak/Downloads/Reso-Mate/README.md>).

- **Result:** Automated API and UI hardening checks pass. Database constraint execution and browser-manual checks remain pending because no live credentials or deployed origin are available.
- **Trade-offs:** Automated axe catches common violations but does not replace keyboard or visual review. Lighthouse and 200% zoom evidence must be collected in a real browser after deployment.
- **Verification:** API build passes, API tests pass 18/18, frontend build passes, frontend tests pass 4/4, and the constraint script was not executed because `DATABASE_URL` is unset. Playwright spec is present and Chromium is installed, but the live flow was skipped because no reachable API health endpoint was available.
- **Next phase:** Run live constraint tests and browser accessibility checks, complete the external Phase 3 deployment, then proceed to final deployment/smoke verification.

#### Review hardening pass - 2026-12-15

Task 1 location fallback:
- Changed `web/src/features/auth/AuthPage.tsx`, `web/src/features/posts/FeedPage.tsx`, and `web/src/components/LocationPrompt.tsx`.
- Added denied-permission and invalid-coordinate Vitest coverage.

Task 2 chat race:
- Changed `web/src/features/chat/ChatPage.tsx` and added `web/src/features/chat/mergeMessages.ts`.
- Added merge coverage for a live/history duplicate.

Task 3 Supabase key usage:
- Verified code and docs contain no legacy Supabase service-key references.
- API and browser paths use `SUPABASE_ANON_KEY` and `VITE_SUPABASE_ANON_KEY`.

Task 4 API hardening:
- Changed `api/src/app.ts`, `api/src/middleware/errorHandler.ts`, and `api/src/services/authService.ts`.
- Added trust-proxy, password-length, timing-protection, and unknown-IP rate-limit tests.

Task 5 state transitions:
- Added `api/src/domain/stateMachine.ts`.
- Changed request/post repositories and services plus API routes.
- Added state-transition and accept-auto-decline tests.

Task 6 database constraints:
- Updated `docs/db_constraint_tests.sql` to use `BEGIN ... ROLLBACK` and cover enum values.
- Recorded NOT RUN evidence in `docs/evidence/constraint-tests-2026-12-15.txt`.

Task 7 two-browser evidence:
- Added `web/playwright.config.ts`, `web/tests/two-browser.spec.ts`, and `docs/evidence/README.md`.
- Chromium and the HTML report were created; the live flow was skipped because no reachable API was available.

### Phase 6: Demo and Explain

- **Status:** In progress - deployed URLs pending
- **Time box:** 85-90 minutes
- **Why we did this phase:** To prepare a concrete two-browser demonstration, explain major decisions and trade-offs, separate MVP scope from future work, and define the final handoff evidence.
- **Why it was needed:** A working build should be demonstrated and explained without implying that deployment, Realtime, database migration, or browser accessibility has been verified where credentials and a browser environment are unavailable.
- **What we changed:** Added a filled demo script, decision rationale, future-step boundary, accessibility checklist, final Supabase migration file, and Vercel SPA routing configuration. Updated environment placeholders and README deployment URLs.
- **Environment alignment:** API environment now supports `SUPABASE_ANON_KEY`; `JWT_EXPIRES_IN` is configurable; the PostgreSQL pool accepts Supabase host/pooled SSL connections. Added separate `api/.env.example` and `web/.env.example` files matching the supplied backend and frontend environment layouts.
- **Blocking questions:** Public Vercel and Render URLs, real Supabase credentials and migration execution, Realtime configuration, and access to two browser profiles are required for the live demonstration.

#### Phase checklist

- [x] MVP scope restated and limited to GIVE -> request -> accept -> chat.
- [x] Demo script written for post, feed, request, accept, live chat, privacy, and keyboard-only flow.
- [x] HLD and LLD decisions documented with trade-offs.
- [x] Future features explicitly moved outside the MVP.
- [x] Accessibility checklist created with automated and manual entries.
- [x] Supabase migration file created.
- [x] Vercel SPA route configuration created.
- [ ] Deployed two-browser demo - blocked on deployment credentials.
- [ ] Live keyboard-only run - blocked on deployed browser.
- [ ] Lighthouse score >= 90 - blocked on deployed browser.

#### Files created or changed

- `docs/demo-script.md`
- `docs/decisions.md`
- `docs/accessibility-checklist.md`
- `supabase/migrations/001_initial.sql`
- `web/vercel.json`
- `.env.example`
- `api/src/config/env.ts`
- `api/src/services/authService.ts`
- `README.md`
- `PROJECT_DOCUMENTATION.md`

#### Future steps excluded

Image upload, map view, Hindi translations, completion counters, ratings, notifications, LOAN return tracking, moderation/report tools, refresh tokens, Supabase RLS with minted JWTs, AI listing helper, PWA/offline support, caching, and dedicated Realtime scaling remain future work unless measured need or explicit scope change requires them.

#### Design note

The final flow keeps the modular-monolith HLD and service/repository LLD boundaries intact. The strict MVP and future boundary avoid adding features that would consume the 90-minute budget or weaken location/privacy controls.

- **Result:** The project has a complete demo script, final design explanation, future-step boundary, migration file, SPA deployment configuration, and honest pending deployment evidence.
- **Trade-offs:** The live demonstration is deferred rather than fabricated. Vercel/Render Supabase integration may still reveal deployment or CORS issues even though local builds pass.
- **Verification:** API build/test and frontend build/test pass locally. Public URL, live migration, Lighthouse, 320px/zoom, and two-browser delivery remain manual.
- **Next phase:** A deployment operator should apply the Supabase migration, configure Render and Vercel from placeholder environment variables, verify health/CORS, then fill the live URLs and final accessibility evidence.

### Phase 7: Testing and Accessibility

- **Status:** In progress - manual browser checks pending
- **Why we did this phase:** To verify domain behavior, privacy, API validation, chat deduplication, and common accessibility failures.
- **Why it was needed:** Automated builds and tests catch regressions, but manual browser checks are still required for real keyboard and zoom behavior.
- **What we changed:** Added API unit/supertest coverage, UI Vitest/axe coverage, state-transition tests, merge tests, location tests, and a Playwright two-context spec.
- **Verification:** API build passes and 18 API tests pass. Frontend build passes and 4 frontend tests pass. Lighthouse, keyboard-only, 320px, and 200% zoom remain not done. Two-browser live execution was skipped because no reachable API/DB was available.
- **Next phase:** Complete live database and browser evidence after deployment credentials are available.

### Phase 8: Deployment and Smoke Verification

- **Status:** Pending
- **Why this phase is needed:** To verify the public SPA, API, database, CORS, cold-start, and live chat in the actual hosting environments.
- **What remains:** Apply the migration, configure Render and Vercel, set CORS, verify `/health`, complete the two-browser run, and fill deployed URLs and evidence.

### Phase 9: Late Fees - Phase A

- **Status:** Complete locally - database and live payment checks pending
- **Why we did this phase:** To add capped late-fee policy and a testable charge/waive workflow without starting card collection or a live Stripe adapter.
- **Why it was needed:** The repository had no loan lifecycle, but loan late-fee work requires handover, due dates, lender/borrower links, and a snapshot before charging.
- **What we changed:** Added `supabase/migrations/002_late_fees.sql`, `api/src/domain/lateFeePolicy.ts`, the payment gateway port and in-memory adapter, loan repository/service, handover/charge/waive routes, policy and service tests, and late-fee API/evidence documentation.
- **Result:** The Phase A policy and in-memory slice build and test locally. Stripe card collection, real adapter, and browser payment UI remain pending owner confirmation.
- **Trade-offs:** The in-memory gateway replaces Stripe for tests. The 30-day window and snapshot behavior are server-side and exact card settlement remains deferred.
- **Verification:** API build passes and 41 tests pass. Frontend build and 4 tests pass. Database constraints and live payment calls are NOT RUN because `DATABASE_URL` and real Stripe are unavailable.
- **Next phase:** Owner confirmation of Stripe/RBI decisions, then start Phase B with real adapter and billing UI.

### Phase entry template

Use this template after completing each phase:

```markdown
### Phase N: <name>

- **Status:** Complete
- **Why we did this phase:** <purpose>
- **Why it was needed:** <problem it prevented or requirement it satisfied>
- **What we changed:** <files, modules, or infrastructure added>
- **Result:** <verifiable outcome>
- **Trade-offs:** <one or two short lines>
- **Verification:** <tests, checks, or deployment evidence>
- **Next phase:** <handoff>
```
