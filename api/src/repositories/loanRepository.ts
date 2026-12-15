import type { Pool } from 'pg'
import type { Loan } from '../domain/types.js'
import type { LoanRepository } from './interfaces.js'

export class PostgresLoanRepository implements LoanRepository {
  constructor(private readonly pool: Pool) {}

  async create(input: {
    postId: string
    requestId: string
    lenderId: string
    borrowerId: string
  }): Promise<Loan> {
    const result = await this.pool.query(
      `INSERT INTO loans (post_id, request_id, lender_id, borrower_id)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (post_id) DO UPDATE SET post_id=EXCLUDED.post_id
       RETURNING *`,
      [input.postId, input.requestId, input.lenderId, input.borrowerId],
    )
    return this.withSnapshot(result.rows[0])
  }

  async findById(id: string): Promise<Loan | null> {
    const result = await this.pool.query(
      `SELECT l.*, r.late_fee_consent_at AS consent_at,
              r.consent_daily_fee_cents,
              r.consent_max_fee_cents,
              r.consent_max_late_days,
              u.billing_customer_token AS borrower_billing_customer_token,
              u.default_payment_method_id AS borrower_payment_method_id
       FROM loans l
       JOIN item_requests r ON r.id=l.request_id
       JOIN users u ON u.id=l.borrower_id
       WHERE l.id=$1`,
      [id],
    )
    return result.rows[0] ? this.withSnapshot(result.rows[0]) : null
  }

  async handover(id: string, lenderId: string, dueAt: Date): Promise<Loan> {
    const result = await this.pool.query(
      `UPDATE loans SET handed_over_at=now(), due_at=$3
       WHERE id=$1 AND lender_id=$2 AND handed_over_at IS NULL
       RETURNING *`,
      [id, lenderId, dueAt],
    )
    if (!result.rows[0]) throw new Error('LOAN_HANDOVER_NOT_ALLOWED')
    return this.withSnapshot(result.rows[0])
  }

  async claim(id: string, lenderId: string, amountCents: number): Promise<Loan | 'ZERO_ROWS'> {
    const result = await this.pool.query(
      `UPDATE loans
       SET fine_status='CHARGING',
           fine_claimed_at=now(),
           fine_accrued_cents=CASE
             WHEN fine_status='CHARGING' THEN fine_accrued_cents
             ELSE $3
           END,
           fine_attempts=fine_attempts +
             CASE WHEN fine_status='CHARGING' THEN 0 ELSE 1 END
       WHERE id=$1 AND lender_id=$2 AND lender_waived_fee=false
         AND (fine_status IN ('NONE','FAILED')
           OR (fine_status='CHARGING' AND fine_claimed_at < now()-interval '5 minutes'))
       RETURNING *`,
      [id, lenderId, amountCents],
    )
    return result.rows[0] ? this.withSnapshot(result.rows[0]) : 'ZERO_ROWS'
  }

  async markCharged(id: string, chargeId: string): Promise<Loan> {
    const result = await this.pool.query(
      `UPDATE loans SET fine_status='CHARGED', fine_charge_id=$2,
       fine_charged_at=now()
       WHERE id=$1 AND fine_status='CHARGING'
       RETURNING *`,
      [id, chargeId],
    )
    return this.withSnapshot(result.rows[0])
  }

  async markFailed(id: string, failureCode: string): Promise<Loan> {
    const result = await this.pool.query(
      `UPDATE loans SET fine_status='FAILED', fine_failure_code=$2
       WHERE id=$1 AND fine_status='CHARGING'
       RETURNING *`,
      [id, failureCode],
    )
    return this.withSnapshot(result.rows[0])
  }

  async leaveCharging(_id: string): Promise<void> {}

  async waive(id: string, lenderId: string): Promise<Loan> {
    const result = await this.pool.query(
      `UPDATE loans SET lender_waived_fee=true
       WHERE id=$1 AND lender_id=$2 AND fine_status IN ('NONE','FAILED')
       RETURNING *`,
      [id, lenderId],
    )
    if (!result.rows[0]) throw new Error('LOAN_WAIVE_NOT_ALLOWED')
    return this.withSnapshot(result.rows[0])
  }

  private withSnapshot(row: Record<string, unknown>): Loan {
    return row as unknown as Loan
  }
}
