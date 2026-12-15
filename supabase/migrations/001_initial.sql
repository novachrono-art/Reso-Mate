CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE post_type AS ENUM ('GIVE', 'ASK', 'LOAN');
CREATE TYPE post_status AS ENUM ('AVAILABLE', 'PENDING', 'COMPLETED');
CREATE TYPE request_status AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELED');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  exact_location geography(Point, 4326) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  giver_id UUID NOT NULL REFERENCES users(id),
  type post_type NOT NULL,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 150),
  description TEXT,
  fuzzy_location geography(Point, 4326) NOT NULL,
  status post_status NOT NULL DEFAULT 'AVAILABLE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX posts_available_location_idx
  ON posts USING GIST (fuzzy_location)
  WHERE status = 'AVAILABLE';

CREATE INDEX posts_created_at_idx ON posts(created_at DESC);

CREATE TABLE item_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES posts(id),
  requester_id UUID NOT NULL REFERENCES users(id),
  status request_status NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(post_id, requester_id)
);

CREATE INDEX item_requests_post_idx ON item_requests(post_id);

CREATE TABLE chat_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL UNIQUE REFERENCES posts(id),
  request_id UUID NOT NULL UNIQUE REFERENCES item_requests(id),
  participant_one_id UUID NOT NULL REFERENCES users(id),
  participant_two_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (participant_one_id <> participant_two_id)
);

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES chat_rooms(id),
  sender_id UUID NOT NULL REFERENCES users(id),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX messages_room_created_idx ON messages(room_id, created_at);
