export const GRACE_HOURS = 24
export const CHARGE_WINDOW_DAYS = 30
export const VALUE_CAP_PERCENT = 50
export const DAILY_FEE_CEILING_CENTS = 100_000
export const DEFAULT_MAX_LATE_DAYS = 7

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

export interface LateFeeInput {
  dueAt: Date
  returnedAt: Date | null
  now: Date
  dailyFeeCents: number
  maxLateDays: number
  replacementValueCents: number | null
}

export function computeLateFeeCents(input: LateFeeInput): number {
  if (input.dailyFeeCents <= 0) return 0
  if (input.replacementValueCents === null) return 0

  const lateStart = input.dueAt.getTime() + GRACE_HOURS * HOUR_MS
  const endAt = (input.returnedAt ?? input.now).getTime()
  if (endAt <= lateStart) return 0

  const daysLate = Math.ceil((endAt - lateStart) / DAY_MS)
  const billable = Math.min(daysLate, input.maxLateDays)
  const capByValue = Math.floor(
    input.replacementValueCents * VALUE_CAP_PERCENT / 100,
  )
  return Math.min(
    billable * input.dailyFeeCents,
    capByValue,
  )
}

export type EligibilityReason =
  | 'NOT_HANDED_OVER'
  | 'IN_GRACE'
  | 'NO_FEE_TERMS'
  | 'ALREADY_WAIVED'
  | 'ALREADY_CHARGED'
  | 'NO_CARD'
  | 'NO_CONSENT'
  | 'WINDOW_CLOSED'
  | 'ZERO_AMOUNT'

export interface EligibilityInput {
  handedOverAt: Date | null
  dueAt: Date | null
  returnedAt: Date | null
  now: Date
  waived: boolean
  fineStatus: 'NONE' | 'CHARGING' | 'CHARGED' | 'FAILED'
  hasCard: boolean
  consentAt: Date | null
  dailyFeeCents: number
  maxLateDays: number
  replacementValueCents: number | null
}

export type ChargeEligibility =
  | { ok: true }
  | { ok: false; reason: EligibilityReason }

export function chargeEligibility(input: EligibilityInput): ChargeEligibility {
  if (!input.handedOverAt || !input.dueAt) {
    return { ok: false, reason: 'NOT_HANDED_OVER' }
  }
  if (input.dailyFeeCents <= 0 || input.replacementValueCents === null) {
    return { ok: false, reason: 'NO_FEE_TERMS' }
  }
  if (input.waived) return { ok: false, reason: 'ALREADY_WAIVED' }
  if (input.fineStatus === 'CHARGED') {
    return { ok: false, reason: 'ALREADY_CHARGED' }
  }
  if (!input.hasCard) return { ok: false, reason: 'NO_CARD' }
  if (!input.consentAt) return { ok: false, reason: 'NO_CONSENT' }

  const lateStart = input.dueAt.getTime() + GRACE_HOURS * HOUR_MS
  const endAt = (input.returnedAt ?? input.now).getTime()
  if (endAt <= lateStart) return { ok: false, reason: 'IN_GRACE' }
  if (input.now.getTime() - input.dueAt.getTime()
    > CHARGE_WINDOW_DAYS * DAY_MS) {
    return { ok: false, reason: 'WINDOW_CLOSED' }
  }

  const amount = computeLateFeeCents({
    dueAt: input.dueAt,
    returnedAt: input.returnedAt,
    now: input.now,
    dailyFeeCents: input.dailyFeeCents,
    maxLateDays: input.maxLateDays,
    replacementValueCents: input.replacementValueCents,
  })
  if (amount <= 0) return { ok: false, reason: 'ZERO_AMOUNT' }
  return { ok: true }
}
