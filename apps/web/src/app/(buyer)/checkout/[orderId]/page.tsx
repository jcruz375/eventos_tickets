import type { ReactElement } from 'react';
import { CheckoutWorkspace } from '@/features/checkout/components/CheckoutWorkspace';

interface ICheckoutPageProps {
  params: Promise<{ orderId: string }>;
}

export default async function CheckoutPage({ params }: ICheckoutPageProps): Promise<ReactElement> {
  const { orderId } = await params;
  return <CheckoutWorkspace orderId={orderId} />;
}
