ALTER TABLE posts
  ADD COLUMN daily_late_fee_cents INT NOT NULL DEFAULT 0
    CHECK (daily_late_fee_cents BETWEEN 0 AND 100000),
  ADD COLUMN max_late_fee_days INT NOT NULL DEFAULT 7
    CHECK (max_late_fee_days BETWEEN 1 AND 14),
  ADD COLUMN replacement_value_cents INT NULL
    CHECK (replacement_value_cents IS NULL OR replacement_value_cents > 0),
  ADD CONSTRAINT posts_late_fee_requires_replacement
    CHECK (daily_late_fee_cents = 0 OR replacement_value_cents IS NOT NULL);

ALTER TABLE users
  ADD COLUMN billing_customer_token VARCHAR(255) NULL,
  ADD COLUMN default_payment_method_id VARCHAR(255) NULL;

ALTER TABLE item_requests
  ADD COLUMN late_fee_consent_at TIMESTAMPTZ NULL,
  ADD COLUMN consent_daily_fee_cents INT NULL,
  ADD COLUMN consent_max_fee_cents INT NULL,
  ADD COLUMN consent_max_late_days INT NULL
    CHECK (consent_max_late_days IS NULL OR consent_max_late_days BETWEEN 1 AND 14);

CREATE TABLE loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL UNIQUE REFERENCES posts(id),
  request_id UUID NOT NULL UNIQUE REFERENCES item_requests(id),
  lender_id UUID NOT NULL REFERENCES users(id),
  borrower_id UUID NOT NULL REFERENCES users(id),
  handed_over_at TIMESTAMPTZ NULL,
  due_at TIMESTAMPTZ NULL,
  returned_at TIMESTAMPTZ NULL,
  loan_status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE'
    CHECK (loan_status IN ('ACTIVE', 'RETURNED')),
  fine_status VARCHAR(16) NOT NULL DEFAULT 'NONE'
    CHECK (fine_status IN ('NONE','CHARGING','CHARGED','FAILED')),
  fine_attempts INT NOT NULL DEFAULT 0,
  fine_accrued_cents INT NULL
    CHECK (fine_accrued_cents IS NULL OR fine_accrued_cents >= 0),
  fine_charge_id VARCHAR(255) NULL,
  fine_claimed_at TIMESTAMPTZ NULL,
  fine_charged_at TIMESTAMPTZ NULL,
  fine_failure_code VARCHAR(64) NULL,
  lender_waived_fee BOOLEAN NOT NULL DEFAULT FALSE,
  CHECK (NOT (lender_waived_fee AND fine_status IN ('CHARGING','CHARGED')))
);

CREATE INDEX loans_lender_open_fines_idx
  ON loans(lender_id)
  WHERE fine_status IN ('NONE','FAILED','CHARGING');
