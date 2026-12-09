import { randomUUID } from 'node:crypto';
import type {
  ICreateChargeInput,
  ICreateChargeResult,
  IPaymentGateway,
  IRefundChargeInput,
  IRefundChargeResult,
} from '@/modules/payments/application/ports/IPaymentGateway.js';

export class FakePaymentGateway implements IPaymentGateway {
  public readonly charges: Array<ICreateChargeInput & { externalId: string }> = [];
  public readonly refunds: IRefundChargeInput[] = [];

  public async createCharge(input: ICreateChargeInput): Promise<ICreateChargeResult> {
    const externalId = `gw_fake_${randomUUID()}`;
    this.charges.push({ ...input, externalId });

    if (input.method === 'PIX') {
      return {
        externalId,
        pixCopyPaste: `00020126580014BR.GOV.BCB.PIX0136${externalId}5204000053039865802BR`,
        pixQrPayload: `PIX:${externalId}:${input.amountCents}`,
        cardLast4: null,
        cardBrand: null,
      };
    }

    return {
      externalId,
      pixCopyPaste: null,
      pixQrPayload: null,
      cardLast4: input.cardLast4 ?? '4242',
      cardBrand: input.cardBrand ?? 'VISA',
    };
  }

  public async refundCharge(input: IRefundChargeInput): Promise<IRefundChargeResult> {
    this.refunds.push(input);
    return {
      refundId: `re_fake_${randomUUID()}`,
      status: 'REFUNDED',
    };
  }
}
