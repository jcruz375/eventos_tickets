import '@eventos/design-tokens/css';
import '@/styles/globals.scss';
import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';
import { AppProviders } from '@/providers/AppProviders';

export const metadata: Metadata = {
  title: 'Eventos & Ingressos',
  description: 'Plataforma de Eventos & Ingressos (@eventos)',
};

export interface IRootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: IRootLayoutProps): ReactElement {
  return (
    <html lang="pt-BR">
      <body suppressHydrationWarning>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
