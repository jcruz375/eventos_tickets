import Link from 'next/link';
import type { ReactElement } from 'react';
import { BaseButton } from '@/components/atoms/BaseButton';
import { createBem } from '@/utils/bem';
import styles from './page.module.scss';

const bem = createBem(styles, 'buyer-home');

interface IApiHealthPayload {
  status: string;
  service: string;
}

async function getApiHealthStatus(): Promise<string> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
  try {
    const response = await fetch(`${apiUrl}/health`, { cache: 'no-store' });
    if (!response.ok) {
      return 'API indisponível';
    }
    const data = (await response.json()) as IApiHealthPayload;
    return `${data.service}: ${data.status}`;
  } catch {
    return 'API offline (inicie @eventos/api na porta 4000)';
  }
}

export default async function BuyerHomePage(): Promise<ReactElement> {
  const healthLabel: string = await getApiHealthStatus();
  const rootClassName: string = bem.block();
  const titleClassName: string = bem.element('title');
  const statusClassName: string = bem.element('status');
  const actionsClassName: string = bem.element('actions');

  return (
    <section className={rootClassName}>
      <h1 className={titleClassName}>Eventos — Experiência do Comprador</h1>
      <p className={statusClassName}>Status do Núcleo Central: {healthLabel}</p>
      <div className={actionsClassName}>
        <BaseButton label="Sistema Online" variant="primary" />
        <Link href="/organizer">Ir para Painel do Organizador</Link>
      </div>
    </section>
  );
}
