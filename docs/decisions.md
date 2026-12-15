# Reso-Mate Decisions

## Architecture

- **I chose a modular monolith, not microservices, because** it minimizes deployment and coordination cost for one solo developer and a 90-minute MVP. **Trade-off:** later independent scaling may require extraction.
- **I chose custom JWT in a Bearer header, not cookies, because** it avoids cross-origin credential and CORS complexity between Vercel and Render. **Trade-off:** JavaScript can read the token, so XSS defence is essential.
- **I chose API-saved chat with Broadcast delivery, not direct client database writes, because** the API validates, authorizes, persists, and de-duplicates messages. **Trade-off:** room UUID secrecy is weaker than RLS; stronger hardening requires compatible JWTs later.
- **I chose one-time server-side location fuzzing, not client-provided fuzzy coordinates, because** exact location remains protected and post creation cannot alter server trust data. **Trade-off:** approximate locations are fixed rather than live.

## Future steps

Add only when requested or justified by measured need:

- image upload
- map view
- Hindi translations
- completion counters
- ratings
- notifications
- LOAN return tracking
- moderation/report tools
- refresh tokens
- Supabase RLS with minted JWTs
- AI helper for writing listings
- PWA/offline support
- feed caching and dedicated realtime scaling

## Deferred reversals

- Cancelling an ACCEPTED request is deferred because it needs a reversal rule and notification design.
- Reopening a post after cancellation of an accepted request is deferred for the same reason.
