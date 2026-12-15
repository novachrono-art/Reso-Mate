import type { PaymentGateway } from '../ports/PaymentGateway.js'

export class InMemoryPaymentGateway implements PaymentGateway {
  readonly charges: Array<{ amountCents: number; idempotencyKey: string }> = []
  chargeResult: 'success' | 'declined' | 'auth' | 'unavailable' = 'success'

  async ensureCustomer(userId: string, existingToken?: string) {
    return { customerId: existingToken ?? `customer:${userId}` }
  }

  async createSetupIntent(customerId: string) {
    return { id: `setup:${customerId}`, clientSecret: `secret:${customerId}` }
  }

  async retrieveSetupIntent(id: string) {
    return {
      status: 'succeeded',
      customerId: id.replace('setup:', ''),
      paymentMethodId: 'payment-method:test',
    }
  }

  async chargeOffSession(input: {
    customerId: string
    paymentMethodId: string
    amountCents: number
    currency: 'inr'
    idempotencyKey: string
    metadata: Record<string, string>
  }) {
    this.charges.push({
      amountCents: input.amountCents,
      idempotencyKey: input.idempotencyKey,
    })
    if (this.chargeResult === 'declined') {
      const { PaymentDeclinedError } = await import('../ports/PaymentGateway.js')
      throw new PaymentDeclinedError('declined')
    }
    if (this.chargeResult === 'auth') {
      const { PaymentAuthRequiredError } = await import('../ports/PaymentGateway.js')
      throw new PaymentAuthRequiredError('auth required')
    }
    if (this.chargeResult === 'unavailable') {
      const { PaymentUnavailableError } = await import('../ports/PaymentGateway.js')
      throw new PaymentUnavailableError('unavailable')
    }
    return { chargeId: `charge:${input.idempotencyKey}` }
  }
}
