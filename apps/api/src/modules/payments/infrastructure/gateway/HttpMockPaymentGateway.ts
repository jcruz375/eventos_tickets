import type {
  ICreateChargeInput,
  ICreateChargeResult,
  IPaymentGateway,
  IRefundChargeInput,
  IRefundChargeResult,
} from '@/modules/payments/application/ports/IPaymentGateway.js';
import { PaymentGatewayError } from '@/modules/payments/domain/errors/PaymentGatewayError.js';

export class HttpMockPaymentGateway implements IPaymentGateway {
  public constructor(private readonly baseUrl: string) {}

  public async createCharge(input: ICreateChargeInput): Promise<ICreateChargeResult> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/charges`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(input),
      });
    } catch {
      throw new PaymentGatewayError('Falha ao conectar ao gateway de pagamento.');
    }

    if (!response.ok) {
      throw new PaymentGatewayError(`Gateway retornou erro HTTP ${response.status}.`);
    }

    return (await response.json()) as ICreateChargeResult;
  }

  public async refundCharge(input: IRefundChargeInput): Promise<IRefundChargeResult> {
    let response: Response;
    try {
      response = await fetch(
        `${this.baseUrl}/charges/${encodeURIComponent(input.externalId)}/refund`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            amountCents: input.amountCents,
            reason: input.reason ?? null,
          }),
        },
      );
    } catch {
      throw new PaymentGatewayError('Falha ao conectar ao gateway de pagamento para estorno.');
    }

    if (!response.ok) {
      throw new PaymentGatewayError(`Gateway retornou erro HTTP ${response.status} no estorno.`);
    }

    return (await response.json()) as IRefundChargeResult;
  }
}
