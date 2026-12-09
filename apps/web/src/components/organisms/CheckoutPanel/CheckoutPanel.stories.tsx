import { PaymentMethod, PaymentStatus } from '@eventos/graphql';
import type { Meta, StoryObj } from '@storybook/react';
import { CheckoutPanel } from './CheckoutPanel';

const meta: Meta<typeof CheckoutPanel> = {
  title: 'Organisms/CheckoutPanel',
  component: CheckoutPanel,
};

export default meta;
type TStory = StoryObj<typeof CheckoutPanel>;

const baseOrder = {
  id: 'order-1',
  totalCents: 15000,
  expiresAt: new Date(Date.now() + 500_000).toISOString(),
  itemCount: 2,
};

export const Default: TStory = {
  args: {
    order: baseOrder,
    payment: null,
    onSubmitPayment: () => undefined,
    onReservationExpire: () => undefined,
  },
};

export const PixPending: TStory = {
  args: {
    order: baseOrder,
    payment: {
      id: 'pay-1',
      method: PaymentMethod.Pix,
      status: PaymentStatus.Pending,
      amountCents: 15000,
      pixCopyPaste: '00020126580014BR.GOV.BCB.PIX0136gw_123456',
      pixQrPayload: 'PIX:gw_123456:15000',
      cardLast4: null,
      cardBrand: null,
      failureReason: null,
    },
    onSubmitPayment: () => undefined,
    onReservationExpire: () => undefined,
  },
};

export const Approved: TStory = {
  args: {
    order: baseOrder,
    payment: {
      id: 'pay-2',
      method: PaymentMethod.Pix,
      status: PaymentStatus.Approved,
      amountCents: 15000,
      pixCopyPaste: null,
      pixQrPayload: null,
      cardLast4: null,
      cardBrand: null,
      failureReason: null,
    },
    onSubmitPayment: () => undefined,
    onReservationExpire: () => undefined,
    onGoToWallet: () => undefined,
  },
};
