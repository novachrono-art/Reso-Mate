BEGIN;

-- Run in a disposable or test Supabase database.
-- Each bad insert must raise an exception.

DO $$
DECLARE
  giver_id uuid;
  requester_id uuid;
  post_id uuid;
  request_id uuid;
  room_id uuid;
  loan_id uuid;
  rejected boolean;
BEGIN
  rejected := false;
  INSERT INTO users (email, password_hash, display_name, exact_location)
  VALUES ('giver@example.com', 'test', 'Giver',
          ST_SetSRID(ST_MakePoint(77.5946, 12.9716), 4326)::geography)
  RETURNING id INTO giver_id;

  INSERT INTO users (email, password_hash, display_name, exact_location)
  VALUES ('requester@example.com', 'test', 'Requester',
          ST_SetSRID(ST_MakePoint(77.5950, 12.9720), 4326)::geography)
  RETURNING id INTO requester_id;

  INSERT INTO posts (giver_id, type, title, fuzzy_location)
  VALUES (giver_id, 'GIVE', 'Desk',
          ST_SetSRID(ST_MakePoint(77.5946, 12.9716), 4326)::geography)
  RETURNING id INTO post_id;

  rejected := false;
  BEGIN
    INSERT INTO posts (giver_id, type, title, fuzzy_location)
    VALUES (giver_id, 'GIVE', 'X',
            ST_SetSRID(ST_MakePoint(77.5946, 12.9716), 4326)::geography);
    RAISE EXCEPTION 'TITLE_CHECK_FAILED';
  EXCEPTION WHEN check_violation THEN
    rejected := true;
  END;
  IF rejected IS DISTINCT FROM true THEN RAISE EXCEPTION 'Title CHECK did not reject bad row'; END;

  INSERT INTO item_requests (post_id, requester_id)
  VALUES (post_id, requester_id)
  RETURNING id INTO request_id;

  rejected := false;
  BEGIN
    INSERT INTO item_requests (post_id, requester_id)
    VALUES (post_id, requester_id);
    RAISE EXCEPTION 'UNIQUE_REQUEST_FAILED';
  EXCEPTION WHEN unique_violation THEN
    rejected := true;
  END;
  IF rejected IS DISTINCT FROM true THEN RAISE EXCEPTION 'Request UNIQUE did not reject duplicate'; END;

  INSERT INTO chat_rooms (post_id, request_id, participant_one_id, participant_two_id)
  VALUES (post_id, request_id, giver_id, requester_id)
  RETURNING id INTO room_id;

  INSERT INTO loans (post_id, request_id, lender_id, borrower_id)
  VALUES (post_id, request_id, giver_id, requester_id)
  RETURNING id INTO loan_id;

  rejected := false;
  BEGIN
    INSERT INTO chat_rooms (post_id, request_id, participant_one_id, participant_two_id)
    VALUES (post_id, request_id, giver_id, giver_id);
    RAISE EXCEPTION 'CHAT_PARTICIPANT_CHECK_FAILED';
  EXCEPTION WHEN check_violation THEN
    rejected := true;
  END;
  IF rejected IS DISTINCT FROM true THEN RAISE EXCEPTION 'Participant CHECK did not reject bad row'; END;

  rejected := false;
  BEGIN
    INSERT INTO messages (room_id, sender_id, body)
    VALUES (room_id, giver_id, '');
    RAISE EXCEPTION 'MESSAGE_CHECK_FAILED';
  EXCEPTION WHEN check_violation THEN
    rejected := true;
  END;
  IF rejected IS DISTINCT FROM true THEN RAISE EXCEPTION 'Message CHECK did not reject bad row'; END;

  rejected := false;
  BEGIN
    INSERT INTO item_requests (post_id, requester_id, status)
    VALUES (post_id, requester_id, 'INVALID_REQUEST_STATE');
    RAISE EXCEPTION 'REQUEST_ENUM_CHECK_FAILED';
  EXCEPTION WHEN invalid_text_representation OR data_exception THEN
    rejected := true;
  END;
  IF rejected IS DISTINCT FROM true THEN RAISE EXCEPTION 'Request enum did not reject bad row'; END;

  rejected := false;
  BEGIN
    INSERT INTO posts (giver_id, type, title, fuzzy_location, status)
    VALUES (giver_id, 'GIVE', 'Enum test',
            ST_SetSRID(ST_MakePoint(77.5946, 12.9716), 4326)::geography,
            'INVALID_POST_STATE');
    RAISE EXCEPTION 'POST_ENUM_CHECK_FAILED';
  EXCEPTION WHEN invalid_text_representation OR data_exception THEN
    rejected := true;
  END;
  IF rejected IS DISTINCT FROM true THEN RAISE EXCEPTION 'Post enum did not reject bad row'; END;

  rejected := false;
  BEGIN
    UPDATE posts SET daily_late_fee_cents=100001
    WHERE id=post_id;
    RAISE EXCEPTION 'DAILY_FEE_CEILING_CHECK_FAILED';
  EXCEPTION WHEN check_violation THEN
    rejected := true;
  END;
  IF rejected IS DISTINCT FROM true THEN RAISE EXCEPTION 'Daily fee ceiling did not reject bad row'; END;

  rejected := false;
  BEGIN
    UPDATE posts SET daily_late_fee_cents=500,
                    replacement_value_cents=NULL
    WHERE id=post_id;
    RAISE EXCEPTION 'FEE_REPLACEMENT_CHECK_FAILED';
  EXCEPTION WHEN check_violation THEN
    rejected := true;
  END;
  IF rejected IS DISTINCT FROM true THEN RAISE EXCEPTION 'Fee/replacement check did not reject bad row'; END;

  rejected := false;
  BEGIN
    UPDATE posts SET max_late_fee_days=15
    WHERE id=post_id;
    RAISE EXCEPTION 'MAX_LATE_DAYS_CHECK_FAILED';
  EXCEPTION WHEN check_violation THEN
    rejected := true;
  END;
  IF rejected IS DISTINCT FROM true THEN RAISE EXCEPTION 'Max late days did not reject bad row'; END;

  rejected := false;
  BEGIN
    UPDATE loans SET lender_waived_fee=true, fine_status='CHARGED'
    WHERE id=loan_id;
    RAISE EXCEPTION 'WAIVED_CHARGED_CHECK_FAILED';
  EXCEPTION WHEN check_violation THEN
    rejected := true;
  END;
  IF rejected IS DISTINCT FROM true THEN RAISE EXCEPTION 'Waived/charged check did not reject bad row'; END;

  RAISE NOTICE 'Constraint assertions passed';
END $$;

ROLLBACK;
