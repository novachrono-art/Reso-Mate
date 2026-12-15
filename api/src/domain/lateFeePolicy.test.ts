import { describe, expect, it } from 'vitest'
import {
  chargeEligibility,
  computeLateFeeCents,
  type EligibilityInput,
} from './lateFeePolicy.js'

const dueAt = new Date('2026-01-01T00:00:00Z')

describe('computeLateFeeCents', () => {
  it('returns zero exactly at grace end', () => {
    expect(computeLateFeeCents({
      dueAt,
      returnedAt: new Date('2026-01-02T00:00:00Z'),
      now: new Date('2026-01-02T00:00:00Z'),
      dailyFeeCents: 500,
      maxLateDays: 7,
      replacementValueCents: 100000,
    })).toBe(0)
  })

  it('bills one day one second after grace', () => {
    expect(computeLateFeeCents({
      dueAt,
      returnedAt: null,
      now: new Date('2026-01-02T00:00:01Z'),
      dailyFeeCents: 500,
      maxLateDays: 7,
      replacementValueCents: 100000,
    })).toBe(500)
  })

  it('bills three days for 2.5 late days', () => {
    expect(computeLateFeeCents({
      dueAt,
      returnedAt: new Date('2026-01-04T12:00:00Z'),
      now: new Date('2026-01-04T12:00:00Z'),
      dailyFeeCents: 500,
      maxLateDays: 7,
      replacementValueCents: 100000,
    })).toBe(1500)
  })

  it('applies day and value caps', () => {
    expect(computeLateFeeCents({
      dueAt,
      returnedAt: new Date('2026-02-01T00:00:00Z'),
      now: new Date('2026-02-01T00:00:00Z'),
      dailyFeeCents: 100000,
      maxLateDays: 7,
      replacementValueCents: 100000,
    })).toBe(50000)
  })

  it('uses returnedAt instead of now', () => {
    expect(computeLateFeeCents({
      dueAt,
      returnedAt: new Date('2026-01-03T00:00:00Z'),
      now: new Date('2026-02-01T00:00:00Z'),
      dailyFeeCents: 500,
      maxLateDays: 7,
      replacementValueCents: 100000,
    })).toBe(500)
  })

  it('returns zero for a zero daily fee', () => {
    expect(computeLateFeeCents({
      dueAt,
      returnedAt: null,
      now: new Date('2026-02-01T00:00:00Z'),
      dailyFeeCents: 0,
      maxLateDays: 7,
      replacementValueCents: 100000,
    })).toBe(0)
  })
})

describe('chargeEligibility', () => {
  const base: EligibilityInput = {
    handedOverAt: dueAt,
    dueAt,
    returnedAt: null,
    now: new Date('2026-01-10T00:00:00Z'),
    waived: false,
    fineStatus: 'NONE',
    hasCard: true,
    consentAt: dueAt,
    dailyFeeCents: 500,
    maxLateDays: 7,
    replacementValueCents: 100000,
  }

  it.each([
    ['NOT_HANDED_OVER', { handedOverAt: null }],
    ['IN_GRACE', { now: new Date('2026-01-02T00:00:00Z') }],
    ['NO_FEE_TERMS', { dailyFeeCents: 0 }],
    ['ALREADY_WAIVED', { waived: true }],
    ['ALREADY_CHARGED', { fineStatus: 'CHARGED' as const }],
    ['NO_CARD', { hasCard: false }],
    ['NO_CONSENT', { consentAt: null }],
    ['WINDOW_CLOSED', { now: new Date('2026-03-01T00:00:00Z') }],
  ])('returns %s', (reason, override) => {
    expect(chargeEligibility({ ...base, ...override })).toEqual({
      ok: false,
      reason,
    })
  })

  it('returns ZERO_AMOUNT when no fee has accrued', () => {
    expect(chargeEligibility({
      ...base,
      now: new Date('2026-01-02T00:00:00Z'),
      handedOverAt: dueAt,
    })).toEqual({ ok: false, reason: 'IN_GRACE' })
  })
})
