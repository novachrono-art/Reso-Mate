# Reso-Mate

Reso-Mate is a free local GIVE-item exchange MVP. One member signs up, posts an item, another member requests it, the owner accepts or declines, and accepted participants arrange pickup through chat.

## Local setup

### Prerequisites

- Node.js 20 or newer
- npm
- A Supabase PostgreSQL project with PostGIS enabled

Open Windows PowerShell and change to the project folder:

```powershell
cd C:\Users\tilak\Downloads\Reso-Mate
```

### Install both applications

Run these once:

```powershell
cd C:\Users\tilak\Downloads\Reso-Mate\api
npm install

cd C:\Users\tilak\Downloads\Reso-Mate\web
npm install
```

### Create local environment files

In PowerShell, copy the safe examples:

```powershell
cd C:\Users\tilak\Downloads\Reso-Mate
Copy-Item api\.env.example api\.env
Copy-Item web\.env.example web\.env.local
```

Do not commit `api/.env` or `web/.env.local`.

Edit `api/.env`:

```text
PORT=4000
DATABASE_URL=postgresql://postgres.<project-ref>:<url-encoded-password>@<region>.pooler.supabase.com:5432/postgres
JWT_SECRET=<64-hex-characters>
JWT_EXPIRES_IN=1h
CORS_ORIGIN=http://127.0.0.1:5173
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<anon-or-publishable-key>
```

Edit `web/.env.local`:

```text
VITE_API_URL=http://127.0.0.1:4000
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-or-publishable-key>
```

Generate a local JWT secret:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use the generated value as `JWT_SECRET`.

### Apply database migrations

Open Supabase:

1. Open **SQL Editor**.
2. Paste and run [docs/schema.sql](docs/schema.sql).
3. Paste and run [supabase/migrations/002_late_fees.sql](supabase/migrations/002_late_fees.sql).
4. Confirm the `users`, `posts`, `item_requests`, `chat_rooms`, `messages`, and `loans` tables exist.

### API

Open Terminal 1:

```powershell
cd C:\Users\tilak\Downloads\Reso-Mate\api
npm run dev
```

Set `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`.
Use `JWT_SECRET` with at least 32 characters.

Expected API startup output:

```text
Reso-Mate API listening on port 4000
```

Open Terminal 2 and check the real database health ping:

```powershell
curl.exe -i http://127.0.0.1:4000/health
```

Expected success:

```json
{"status":"ok"}
```

If the response is `503`, verify `DATABASE_URL`, the Supabase database password, IP/network access, and that the migrations ran.

Test an invalid registration request:

```powershell
curl.exe -i -H "Content-Type: application/json" `
  -d '{\"email\":\"bad\",\"password\":\"short\"}' `
  http://127.0.0.1:4000/auth/register
```

Expected: HTTP `400` with `INVALID_INPUT`.

Test authentication protection:

```powershell
curl.exe -i "http://127.0.0.1:4000/posts/feed?lat=12.9716&lon=77.5946"
```

Expected: HTTP `401`.

### Web

Open Terminal 3:

```powershell
cd C:\Users\tilak\Downloads\Reso-Mate\web
npm run dev -- --host 127.0.0.1
```

Set `VITE_API_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` in `.env.local`.

Open:

```text
http://127.0.0.1:5173/
```

Check the page using PowerShell:

```powershell
curl.exe -I http://127.0.0.1:5173/
```

Expected: HTTP `200 OK`.

### Run both in one view

Keep three terminals open:

1. Supabase migrations and configuration.
2. Terminal 1: API on `127.0.0.1:4000`.
3. Terminal 2: frontend on `127.0.0.1:5173`.

Press `Ctrl+C` in the API and frontend terminals to stop local servers.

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
cd C:\Users\tilak\Downloads\Reso-Mate\api
npx tsc -p tsconfig.json --noEmit
npm run build
npm test

cd C:\Users\tilak\Downloads\Reso-Mate\web
npx tsc -b --pretty false --noEmit
npm run build
npm test
```

The API suite covers invalid input, protected routes, database outage health behavior, privacy DTOs, chat broadcast, and non-participant chat access.
The UI suite includes one axe check on the landing route.

## Troubleshooting

### Health returns 503

- Confirm `DATABASE_URL` is the Supabase pooled PostgreSQL URL.
- URL-encode special characters in the database password.
- Confirm the Supabase project is reachable.
- Apply `docs/schema.sql` and `supabase/migrations/002_late_fees.sql`.

### Browser says blocked by CORS

- Set `CORS_ORIGIN=http://127.0.0.1:5173` in `api/.env`.
- Restart `npm run dev` after changing `api/.env`.

### Frontend says API unavailable

- Confirm `VITE_API_URL=http://127.0.0.1:4000` in `web/.env.local`.
- Restart Vite after changing `web/.env.local`.
- Check `curl.exe http://127.0.0.1:4000/health`.

### Vite says another process is running

Use a separate port:

```powershell
cd C:\Users\tilak\Downloads\Reso-Mate\web
npm run dev -- --host 127.0.0.1 --port 5174
```

Then open `http://127.0.0.1:5174/` and set local CORS to `http://127.0.0.1:5174`.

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
