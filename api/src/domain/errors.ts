export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

export class RuleViolationError extends AppError {
  constructor(message: string) {
    super(422, 'RULE_VIOLATION', message)
  }
}
