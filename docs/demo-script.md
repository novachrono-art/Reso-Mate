# Reso-Mate Demo Script

## Prerequisites

Have two browser profiles open: Giver and Requester. The API and web deployments must be reachable.

## Keyboard-only run

1. Focus the browser address bar, open the deployed web URL, and verify that Tab reveals a visible skip link.
2. Activate the skip link and tab through Landing.
3. Open Register, complete the visible labels, submit, and verify success or the next-action error.
4. Create a GIVE post and verify the exact-address trust message.
5. In the requester profile, open Feed and verify the rounded distance and post card.
6. Open the post, submit Request, and verify the PENDING state.
7. In the giver profile, open Requests and accept.
8. Open Chat in both profiles and exchange one message.
9. Verify history is retained after refresh and live messages arrive once.
10. Press Escape if a dialog is opened and verify focus returns to the trigger.

## Privacy demonstration

- Show the giver's stored exact location is never visible in the feed, post detail, API response, or browser network payload.
- Show the post location is approximate and rounded distance is described as "about X km."

## Time-box fallback

If Render is cold-starting, show the friendly wake-up loading state, wait up to 60 seconds, and retry.
If Supabase credentials are unavailable, present local builds and automated tests; do not claim a live demo.

## Explanation template

"I chose X because Y. The trade-off is Z. If W happens, I would do V next."
