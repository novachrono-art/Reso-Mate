import { RuleViolationError } from './errors.js'

export type PostState = 'AVAILABLE' | 'PENDING' | 'COMPLETED'
export type RequestState = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELED'

export function assertPostTransition(
  current: PostState,
  next: PostState,
): void {
  const allowed = current === 'AVAILABLE' && next === 'PENDING'
    || current === 'PENDING' && next === 'COMPLETED'
  if (!allowed) throw new RuleViolationError('This post cannot change to that state.')
}

export function assertRequestTransition(
  current: RequestState,
  next: RequestState,
): void {
  const allowed = current === 'PENDING'
    && (next === 'ACCEPTED' || next === 'DECLINED' || next === 'CANCELED')
  if (!allowed) throw new RuleViolationError('This request cannot change to that state.')
}
