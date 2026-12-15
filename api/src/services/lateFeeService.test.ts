import { describe, expect, it, vi } from 'vitest'
import { LateFeeService } from './lateFeeService.js'
import { InMemoryPaymentGateway } from './adapters/InMemoryPaymentGateway.js'
import type { Loan } from '../domain/types.js'
import type { LoanRepository } from '../repositories/interfaces.js'

function loan(overrides: Partial<Loan> = {}): Loan {
  const now = Date.now()
  const handedOverAt = new Date(now - 5 * 24 * 60 * 60 * 1000)
  const dueAt = new Date(now - 4 * 24 * 60 * 60 * 1000)
  return {
    id: 'loan-1',
    post_id: 'post-1',
    request_id: 'request-1',
    lender_id: 'lender-1',
    borrower_id: 'borrower-1',
    handed_over_at: handedOverAt.toISOString(),
    due_at: dueAt.toISOString(),
    returned_at: null,
    loan_status: 'ACTIVE',
    fine_status: 'NONE',
    fine_attempts: 0,
    fine_accrued_cents: null,
    fine_charge_id: null,
    fine_claimed_at: null,
    fine_charged_at: null,
    fine_failure_code: null,
    lender_waived_fee: false,
    consent_at: '2026-01-01T00:00:00Z',
    consent_daily_fee_cents: 500,
    consent_max_fee_cents: 50000,
    consent_max_late_days: 7,
    borrower_billing_customer_token: 'customer-1',
    borrower_payment_method_id: 'payment-1',
    ...overrides,
  }
}

describe('LateFeeService', () => {
  it('rejects a non-lender', async () => {
    const repository = {
      findById: vi.fn(async () => loan()),
    } as unknown as LoanRepository
    const service = new LateFeeService(repository, new InMemoryPaymentGateway())
    await expect(service.charge('loan-1', 'other')).rejects.toMatchObject({ status: 404 })
  })

  it('calls gateway once across concurrent claims', async () => {
    const gateway = new InMemoryPaymentGateway()
    let claimCount = 0
    const repository = {
      findById: vi.fn(async () => loan()),
      claim: vi.fn(async () => {
        claimCount += 1
        return claimCount === 1
          ? { ...loan(), fine_status: 'CHARGING', fine_attempts: 1 }
          : 'ZERO_ROWS'
      }),
      markCharged: vi.fn(async () => loan({ fine_status: 'CHARGED' })),
    } as unknown as LoanRepository
    const service = new LateFeeService(repository, gateway)
    const results = await Promise.allSettled([
      service.charge('loan-1', 'lender-1'),
      service.charge('loan-1', 'lender-1'),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(gateway.charges).toHaveLength(1)
  })

  it('sets FAILED on decline and uses a new retry key', async () => {
    const gateway = new InMemoryPaymentGateway()
    gateway.chargeResult = 'declined'
    const repository = {
      findById: vi.fn(async () => loan()),
      claim: vi.fn(async () => ({
        ...loan(),
        fine_status: 'CHARGING',
        fine_attempts: 2,
        fine_accrued_cents: 1000,
      })),
      markFailed: vi.fn(async () => loan({ fine_status: 'FAILED' })),
    } as unknown as LoanRepository
    const service = new LateFeeService(repository, gateway)
    await expect(service.charge('loan-1', 'lender-1')).rejects.toMatchObject({ status: 422 })
    expect(gateway.charges[0].idempotencyKey).toBe('late-fee:loan-1:2')
  })

  it('leaves CHARGING on unavailable payment', async () => {
    const gateway = new InMemoryPaymentGateway()
    gateway.chargeResult = 'unavailable'
    const repository = {
      findById: vi.fn(async () => loan()),
      claim: vi.fn(async () => ({
        ...loan(),
        fine_status: 'CHARGING',
        fine_attempts: 1,
        fine_accrued_cents: 1000,
      })),
    } as unknown as LoanRepository
    const service = new LateFeeService(repository, gateway)
    await expect(service.charge('loan-1', 'lender-1')).rejects.toMatchObject({ status: 503 })
  })

  it('rejects waive after charge and charge after waive', async () => {
    const gateway = new InMemoryPaymentGateway()
    const repository = {
      findById: vi.fn(async () => loan({ fine_status: 'CHARGED' })),
      waive: vi.fn(async () => {
        throw new Error('LOAN_WAIVE_NOT_ALLOWED')
      }),
    } as unknown as LoanRepository
    const service = new LateFeeService(repository, gateway)
    await expect(service.waive('loan-1', 'lender-1')).rejects.toMatchObject({ status: 422 })
    await expect(service.charge('loan-1', 'lender-1')).rejects.toMatchObject({ status: 422 })
  })

  it('rejects charge when consent or card is missing', async () => {
    const gateway = new InMemoryPaymentGateway()
    const noConsent = {
      findById: vi.fn(async () => loan({ consent_at: null })),
    } as unknown as LoanRepository
    const noCard = {
      findById: vi.fn(async () => loan({
        borrower_billing_customer_token: null,
        borrower_payment_method_id: null,
      })),
    } as unknown as LoanRepository
    await expect(
      new LateFeeService(noConsent, gateway).charge('loan-1', 'lender-1'),
    ).rejects.toMatchObject({ status: 422 })
    await expect(
      new LateFeeService(noCard, gateway).charge('loan-1', 'lender-1'),
    ).rejects.toMatchObject({ status: 422 })
  })

  it('sets FAILED when payment requires authentication', async () => {
    const gateway = new InMemoryPaymentGateway()
    gateway.chargeResult = 'auth'
    const repository = {
      findById: vi.fn(async () => loan()),
      claim: vi.fn(async () => ({
        ...loan(),
        fine_status: 'CHARGING',
        fine_attempts: 1,
        fine_accrued_cents: 1000,
      })),
      markFailed: vi.fn(async () => loan({ fine_status: 'FAILED' })),
    } as unknown as LoanRepository
    const service = new LateFeeService(repository, gateway)
    await expect(service.charge('loan-1', 'lender-1')).rejects.toMatchObject({ status: 422 })
  })
})
