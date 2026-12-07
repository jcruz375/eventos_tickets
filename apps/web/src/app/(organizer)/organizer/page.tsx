import Link from 'next/link';
import type { ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import styles from './page.module.scss';

const bem = createBem(styles, 'organizer-home');

export default function OrganizerHomePage(): ReactElement {
  const rootClassName: string = bem.block();
  const titleClassName: string = bem.element('title');
  const subtitleClassName: string = bem.element('subtitle');

  return (
    <section className={rootClassName}>
      <h1 className={titleClassName}>Eventos — Painel do Organizador</h1>
      <p className={subtitleClassName}>
        Estrutura inicial pronta para gestão de eventos, setores, lotes e monitoramento ao vivo.
      </p>
      <Link href="/">Voltar para Experiência do Comprador</Link>
    </section>
  );
}
