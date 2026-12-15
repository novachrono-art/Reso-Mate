# Reso-Mate

Reso-Mate is a free local GIVE-item exchange MVP. One member signs up, posts an item, another member requests it, the owner accepts or declines, and accepted participants arrange pickup through chat.

## Local setup

### Prerequisites

- Node.js 20 or newer
- npm
- A Supabase PostgreSQL project with PostGIS enabled

### API

```powershell
cd api
npm install
Copy-Item .env.example .env
npm run dev
```

Set `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`.
Use `JWT_SECRET` with at least 32 characters.

Apply the database migration:

```sql
-- Run docs/schema.sql in the Supabase SQL editor.
-- Optionally run docs/db_constraint_tests.sql in a disposable test database.
```

The API runs at `http://localhost:4000`. `GET /health` uses `SELECT 1` and returns `503` when the database is unavailable.

### Web

```powershell
cd web
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set `VITE_API_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` in `.env.local`.

## Environment variables

| Variable | Location | Purpose |
|---|---|---|
| `DATABASE_URL` | API | PostgreSQL/Supabase connection string |
| `JWT_SECRET` | API | HS256 signing secret; at least 32 characters |
| `JWT_EXPIRES_IN` | API | JWT lifetime, default `1h` |
| `CORS_ORIGIN` | API | Exact Vercel origin, for example `https://resomate.vercel.app` |
| `SUPABASE_URL` | API | Supabase project URL for Broadcast |
| `SUPABASE_ANON_KEY` | API | Publishable/anon Realtime key; Browser key is not a secret |
| `PORT` | API | Listening port; Render usually supplies this |
| `VITE_API_URL` | Web | Render API URL |
| `VITE_SUPABASE_URL` | Web | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Web | Browser anon key only |

Keep real secrets out of Git. Commit only `.env.example`.

## Deployed URLs

- Web: _Pending Vercel deployment_
- API: _Pending Render deployment_
- Health: _Pending deployed API health URL_

## Tests

```powershell
cd api
npm test
npm run build

cd ..\web
npm test
npm run build
```

The API suite covers invalid input, protected routes, database outage health behavior, privacy DTOs, chat broadcast, and non-participant chat access.
The UI suite includes one axe check on the landing route.

Manual release checks:

1. Run the main keyboard-only flow at 320px and with 200% browser zoom.
2. Run a Lighthouse accessibility audit and require a score of at least 90.
3. Apply the constraint test SQL in a disposable database.
4. Confirm no API response contains `exact_location` or `password_hash`.
5. Confirm chat history and send both return `404` to a non-participant.

## Deployment

### Supabase

1. Create the project and enable PostGIS.
2. Run `docs/schema.sql` in the SQL editor.
3. Run constraint tests in a disposable test database before production data.
4. Create a Realtime Broadcast channel policy appropriate to the MVP.

### Render

1. Create a Web Service from `api/`.
2. Set build command `npm install && npm run build`.
3. Set start command `npm start`.
4. Add `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`.
5. Confirm the deployed `GET /health` returns `200`.

### Vercel

1. Import the repository and set root directory to `web`.
2. Set `VITE_API_URL` to the Render URL.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Deploy and confirm the frontend loads and calls the API.

Set `CORS_ORIGIN` only after the Vercel origin is known, with no wildcard or trailing slash mismatch.

## Trade-offs

- A modular monolith is simpler for the solo 90-minute MVP than microservices.
- Bearer JWT avoids cross-origin cookie/CORS complexity, but JavaScript-readable tokens require strict XSS defence.
- The API validates and saves chat messages; Supabase Broadcast is only delivery.
- The room UUID is the MVP channel secret. Future hardening can use Supabase-compatible JWTs and RLS.
- Exact location is stored server-side and each post gets a one-time approximate location.
