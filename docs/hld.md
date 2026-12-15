# Reso-Mate HLD

## Component Diagram

```text
Browser SPA (Vercel)
  -> REST API (Render)
  -> Services
  -> Repositories
  -> Supabase PostgreSQL/PostGIS

API -> ChatBroadcaster -> Supabase Realtime Broadcast
Browser <- room:<roomId> live chat channel
```

Supabase Realtime is only a chat delivery side channel. The API is the source of truth for message validation and history.

## MVP Data Flow

```text
signup -> create post -> nearby feed -> request -> accept -> chat room -> send message -> live delivery
```

## State transitions

```text
Post: AVAILABLE -> PENDING -> COMPLETED
Request: PENDING -> ACCEPTED | DECLINED | CANCELED
```

Accepting a request changes every other PENDING request for the post to DECLINED and creates the room in the same transaction.

## Decisions

- **I chose a modular monolith, not microservices.** It minimizes deployment and operational work for one solo developer in a 90-minute MVP build. **Trade-off:** later scale may require extracting modules.
- **I chose custom JWT in the Bearer header, not cookies.** It avoids credential and CORS problems across Vercel and Render. **Trade-off:** JavaScript-readable tokens require strong XSS defence.
- **I chose the API as the chat source of truth.** `POST /messages` validates and saves, then broadcasts on `room:<roomId>`; clients listen only. History comes from `GET /rooms/:id/messages`. **Trade-off:** the room UUID is a channel secret known only to participants; stronger later protection is Supabase-compatible JWT minting with RLS.
- **I chose location fuzzing once in the service layer at post creation.** It keeps exact location out of posts and prevents repeated client-controlled offsets. **Trade-off:** each post stores a fixed approximate location rather than live position.

## Scalability Path

Future work only: add a GIST index and geography column, cache feeds by geo-cell, add pagination, pool DB connections, place the stateless API behind a load balancer, and dedicate realtime infrastructure as usage grows.

## Free-Tier Behaviour

Render may sleep when idle, with a roughly 30-60 second cold start. The UI must show a friendly "Waking up the server..." loading state and retain no false success state.
