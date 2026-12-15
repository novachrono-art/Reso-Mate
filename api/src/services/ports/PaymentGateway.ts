export interface PaymentGateway {
  ensureCustomer(userId: string, existingToken?: string): Promise<{ customerId: string }>
  createSetupIntent(customerId: string): Promise<{ id: string; clientSecret: string }>
  retrieveSetupIntent(id: string): Promise<{
    status: string
    customerId: string
    paymentMethodId: string
  }>
  chargeOffSession(input: {
    customerId: string
    paymentMethodId: string
    amountCents: number
    currency: 'inr'
    idempotencyKey: string
    metadata: Record<string, string>
  }): Promise<{ chargeId: string }>
}

export class PaymentDeclinedError extends Error {}
export class PaymentAuthRequiredError extends Error {}
export class PaymentUnavailableError extends Error {}
