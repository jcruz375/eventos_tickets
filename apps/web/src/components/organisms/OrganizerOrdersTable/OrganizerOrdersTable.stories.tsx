import { OrderStatus, PaymentMethod, PaymentStatus } from '@eventos/graphql';
import type { Meta, StoryObj } from '@storybook/react';
import { OrganizerOrdersTable } from './OrganizerOrdersTable';

const meta: Meta<typeof OrganizerOrdersTable> = {
  title: 'Organisms/OrganizerOrdersTable',
  component: OrganizerOrdersTable,
};

export default meta;
type TStory = StoryObj<typeof OrganizerOrdersTable>;

export const Default: TStory = {
  args: {
    orders: [
      {
        id: 'order-1',
        buyerName: 'Ana Paula',
        buyerCpfMasked: '***.456.789-**',
        status: OrderStatus.Paid,
        totalCents: 20000,
        itemCount: 2,
        paymentMethod: PaymentMethod.Pix,
        paymentStatus: PaymentStatus.Approved,
        createdAt: '2026-06-01T14:00:00.000Z',
      },
      {
        id: 'order-2',
        buyerName: 'Carlos Eduardo',
        buyerCpfMasked: '***.111.222-**',
        status: OrderStatus.Refunded,
        totalCents: 10000,
        itemCount: 1,
        paymentMethod: PaymentMethod.Card,
        paymentStatus: PaymentStatus.Refunded,
        createdAt: '2026-06-01T13:00:00.000Z',
      },
    ],
    onRequestRefund: () => undefined,
  },
};
