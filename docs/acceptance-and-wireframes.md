# Acceptance Criteria

## AC1 - Request and accept flow

**Given** an authenticated giver has an AVAILABLE GIVE post and another authenticated member is nearby,
**When** the requester submits one request and the giver accepts it,
**Then** the request is ACCEPTED, the post is PENDING, and exactly one chat room is created for those two participants.

## AC2 - Nearby private feed

**Given** an authenticated member supplies valid latitude and longitude,
**When** the member opens the nearby feed with the default pagination,
**Then** only AVAILABLE posts within 5 km are shown newest first and no exact_location or password_hash is exposed.

## AC3 - Accessible keyboard flow

**Given** a keyboard-only user is on a supported 320px-wide or 200%-zoom viewport,
**When** the user navigates forms and the chat screen,
**Then** every input has a visible label and linked error, focus is visible and logical, dialogs close with Escape and restore focus, and new messages are announced politely.

# Text Wireframes

## Landing

```text
[Reso-Mate]
"Give what you can. Ask for what you need."
[Create an account]  [Log in]
Nearby items, no money exchanged.
```

**Primary action:** Create an account

## Register / Login

```text
Register / Log in
Display name (register only) [________]
Email [________________]
Password [________________]
"Your exact address is never shown." (register)
[Continue]
Field errors appear directly below fields.
```

**Primary action:** Continue

## Feed

```text
Nearby gifts
[Create GIVE post]
Card: title / "about X km away" / status
[Open post]
[EmptyState if none]
"Waking up the server..." only during an API cold start
```

**Primary action:** Open a post

## Post Detail

```text
Title
Description
"about X km away"
[Request this item]
Owner only: [Accept] [Decline]
```

**Primary action:** Request this item, or Accept/Decline for the owner

## Create Post

```text
Create a GIVE post
Title [________________]
Description [________________]
"Your exact address is never shown."
[Publish post]
```

**Primary action:** Publish post

## Requests

```text
Incoming requests
Requester / post title / PENDING
[Accept] [Decline]

My requests
Post title / PENDING or ACCEPTED
[Open chat] (accepted only)
```

**Primary action:** Accept or open chat

## Chat

```text
Chat - Post title
[Saved message history]
[Live message]
[Live message]
Type a message [________________] [Send]
```

**Primary action:** Send
