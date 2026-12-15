import { AppError, RuleViolationError } from '../domain/errors.js'
import { chargeEligibility } from '../domain/lateFeePolicy.js'
import type { Loan } from '../domain/types.js'
import type { LoanRepository } from '../repositories/interfaces.js'
import type { PaymentGateway } from './ports/PaymentGateway.js'
import {
  PaymentAuthRequiredError,
  PaymentDeclinedError,
  PaymentUnavailableError,
} from './ports/PaymentGateway.js'

export class LateFeeService {
  constructor(
    private readonly loans: LoanRepository,
    private readonly payments: PaymentGateway,
  ) {}

  async handover(loanId: string, lenderId: string, loanPeriodDays: number): Promise<Loan> {
    if (loanPeriodDays < 1 || loanPeriodDays > 7) {
      throw new RuleViolationError('Loan period must be between 1 and 7 days.')
    }
    const loan = await this.loans.findById(loanId)
    if (!loan || loan.lender_id !== lenderId) {
      throw new AppError(404, 'LOAN_NOT_FOUND', 'Loan not found.')
    }
    if (loan.handed_over_at) {
      throw new RuleViolationError('The loan has already been handed over.')
    }
    const handedOverAt = new Date()
    const dueAt = new Date(handedOverAt)
    dueAt.setUTCDate(dueAt.getUTCDate() + loanPeriodDays)
    return this.loans.handover(loanId, lenderId, dueAt)
  }

  async charge(loanId: string, lenderId: string): Promise<{ amountCents: number }> {
    const loan = await this.loans.findById(loanId)
    if (!loan || loan.lender_id !== lenderId) {
      throw new AppError(404, 'LOAN_NOT_FOUND', 'Loan not found.')
    }

    const now = new Date()
    const eligibility = chargeEligibility({
      handedOverAt: loan.handed_over_at ? new Date(loan.handed_over_at) : null,
      dueAt: loan.due_at ? new Date(loan.due_at) : null,
      returnedAt: loan.returned_at ? new Date(loan.returned_at) : null,
      now,
      waived: loan.lender_waived_fee,
      fineStatus: loan.fine_status,
      hasCard: Boolean(
        loan.borrower_billing_customer_token
        && loan.borrower_payment_method_id,
      ),
      consentAt: loan.consent_at ? new Date(loan.consent_at) : null,
      dailyFeeCents: loan.consent_daily_fee_cents ?? 0,
      maxLateDays: loan.consent_max_late_days ?? 7,
      replacementValueCents: loan.consent_max_fee_cents,
    })
    if (!eligibility.ok) throw new RuleViolationError(this.reasonMessage(eligibility.reason))

    const amountCents = this.snapshotAmount(loan, now)
    const claimed = await this.loans.claim(loanId, lenderId, amountCents)
    if (claimed === 'ZERO_ROWS') {
      const reread = await this.loans.findById(loanId)
      if (reread?.fine_status === 'CHARGING') {
        throw new AppError(409, 'FINE_CLAIM_CONFLICT', 'This fee is already being charged.')
      }
      throw new RuleViolationError('This late fee cannot be charged.')
    }

    const attempts = claimed.fine_attempts
    try {
      const result = await this.payments.chargeOffSession({
        customerId: claimed.borrower_billing_customer_token ?? '',
        paymentMethodId: claimed.borrower_payment_method_id ?? '',
        amountCents: claimed.fine_accrued_cents ?? amountCents,
        currency: 'inr',
        idempotencyKey: `late-fee:${loanId}:${attempts}`,
        metadata: { loanId, lenderId },
      })
      await this.loans.markCharged(loanId, result.chargeId)
      return { amountCents: claimed.fine_accrued_cents ?? amountCents }
    } catch (error) {
      if (error instanceof PaymentDeclinedError) {
        await this.loans.markFailed(loanId, 'CARD_DECLINED')
        throw new RuleViolationError("The borrower's card was declined. Ask them to update their card.")
      }
      if (error instanceof PaymentAuthRequiredError) {
        await this.loans.markFailed(loanId, 'AUTH_REQUIRED')
        throw new RuleViolationError("The borrower must approve this card payment.")
      }
      if (error instanceof PaymentUnavailableError || error instanceof Error) {
        throw new AppError(503, 'PAYMENT_UNAVAILABLE',
          'Payment service unavailable. Try again in a few minutes.')
      }
      throw error
    }
  }

  async waive(loanId: string, lenderId: string): Promise<Loan> {
    const loan = await this.loans.findById(loanId)
    if (!loan || loan.lender_id !== lenderId) {
      throw new AppError(404, 'LOAN_NOT_FOUND', 'Loan not found.')
    }
    try {
      return await this.loans.waive(loanId, lenderId)
    } catch {
      throw new RuleViolationError('This late fee cannot be waived.')
    }
  }

  private snapshotAmount(loan: Loan, now: Date): number {
    if (!loan.due_at) return 0
    const lateStart = new Date(loan.due_at).getTime()
      + 24 * 60 * 60 * 1000
    const endAt = loan.returned_at
      ? new Date(loan.returned_at).getTime()
      : now.getTime()
    if (endAt <= lateStart) return 0
    const daysLate = Math.ceil((endAt - lateStart) / (24 * 60 * 60 * 1000))
    const billable = Math.min(
      daysLate,
      loan.consent_max_late_days ?? 7,
    )
    return Math.min(
      billable * (loan.consent_daily_fee_cents ?? 0),
      loan.consent_max_fee_cents ?? 0,
    )
  }

  private reasonMessage(reason: string): string {
    const messages: Record<string, string> = {
      NOT_HANDED_OVER: 'The item has not been handed over.',
      IN_GRACE: 'The fee is still in the 24-hour grace period.',
      NO_FEE_TERMS: 'The late-fee terms are not available.',
      ALREADY_WAIVED: 'The late fee has already been waived.',
      ALREADY_CHARGED: 'The late fee has already been charged.',
      NO_CARD: 'The borrower has no card saved. Ask them to add a card.',
      NO_CONSENT: 'The borrower has not agreed to the late-fee terms.',
      WINDOW_CLOSED: 'The 30-day charge window has closed.',
      ZERO_AMOUNT: 'No late fee is due.',
    }
    return messages[reason] ?? 'This late fee cannot be charged.'
  }
}
