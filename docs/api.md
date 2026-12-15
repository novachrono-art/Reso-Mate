# Reso-Mate API Contract

| Method | Path | Auth | Success | Errors |
|---|---|---|---|---|
| GET | `/health` | No | `200 { status: "ok" }`; DB down: `503` | `500` unexpected |
| POST | `/auth/register` | No | `201 { token, user }` | `400` invalid input; `409` email exists; `429` rate limited |
| POST | `/auth/login` | No | `200 { token, user }` | `400` invalid input; `401` incorrect credentials; `429` rate limited |
| POST | `/posts` | Bearer JWT | `201 { post }` | `400` invalid input; `401` unauthenticated; `422` rule violation |
| GET | `/posts/feed?lat=<number>&lon=<number>&limit=20&offset=0` | Bearer JWT | `200 { posts, limit, offset }` | `400` invalid query; `401` unauthenticated |
| GET | `/posts/:postId` | Bearer JWT | `200 { post }` | `401` unauthenticated; `404` post absent |
| POST | `/posts/:postId/requests` | Bearer JWT | `201 { request }` | `400` invalid input; `401` unauthenticated; `404` post absent; `409` duplicate or already handled; `422` self-request |
| PATCH | `/requests/:requestId` | Bearer JWT | `200 { request, room? }` | `400` invalid input; `401` unauthenticated; `404` request absent or not owner; `409` already handled; `422` illegal transition |
| POST | `/requests/:id/cancel` | Bearer JWT | `200 { request }` | `400` invalid UUID; `401` unauthenticated; `404` requester mismatch; `422` non-PENDING |
| POST | `/posts/:id/complete` | Bearer JWT | `200 { post }` | `400` invalid UUID; `401` unauthenticated; `404` owner mismatch; `422` non-PENDING |
| POST | `/loans/:id/handover` | Bearer JWT | `200 { loan }` | `400` invalid input/UUID; `401` unauthenticated; `404` lender mismatch; `422` invalid period or duplicate handover |
| POST | `/loans/:id/late-fee/charge` | Bearer JWT | `200 { amountCents }` | `401` unauthenticated; `404` lender mismatch; `409` fresh claim; `422` policy/waive/card issue; `503` payment unavailable |
| POST | `/loans/:id/late-fee/waive` | Bearer JWT | `200 { loan }` | `401` unauthenticated; `404` lender mismatch; `422` already charged or other invalid state |
| GET | `/requests/incoming` | Bearer JWT | `200 { requests }` | `401` unauthenticated |
| GET | `/requests/mine` | Bearer JWT | `200 { requests }` | `401` unauthenticated |
| GET | `/rooms/:roomId/messages` | Bearer JWT | `200 { messages }` | `401` unauthenticated; `404` room unavailable or non-participant |
| POST | `/rooms/:roomId/messages` | Bearer JWT | `201 { message }` | `400` invalid input; `401` unauthenticated; `404` room unavailable or non-participant |

## Response and Error Rules

- Authentication middleware returns `401` for missing or invalid Bearer tokens.
- zod validates every body and query.
- `404`, not `403`, is returned when a caller cannot access a chat room.
- Duplicate item requests return `409`.
- Illegal state-machine transitions return `422` with `RuleViolationError`.
- Unexpected errors are logged server-side and return `500` with hidden implementation details.
- POST message requests remain `201` after a successful save even if realtime broadcast fails; broadcast failure is logged.
