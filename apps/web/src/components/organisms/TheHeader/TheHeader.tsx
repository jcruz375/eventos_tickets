'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';
import { BaseButton } from '@/components/atoms/BaseButton';
import { createBem } from '@/utils/bem';
import { HEADER_LABELS, HEADER_ROLE_LABELS, HEADER_ROUTES } from './constants';
import styles from './TheHeader.module.scss';
import type { ITheHeaderProps } from './props';

const bem = createBem(styles, 'the-header');

export function TheHeader({ user, isLoading = false, onLogout }: ITheHeaderProps): ReactElement {
  const rootClassName: string = bem.block();
  const innerClassName: string = bem.element('inner');
  const brandClassName: string = bem.element('brand');
  const navClassName: string = bem.element('nav');
  const linkClassName: string = bem.element('link');
  const sessionClassName: string = bem.element('session');
  const userClassName: string = bem.element('user');
  const roleClassName: string = bem.element('role');
  const statusClassName: string = bem.element('status');

  const handleLogout = (): void => {
    onLogout?.();
  };

  const walletLink: ReactElement | null = user ? (
    <Link href={HEADER_ROUTES.WALLET} className={linkClassName}>
      {HEADER_LABELS.WALLET}
    </Link>
  ) : null;

  const organizerLink: ReactElement | null =
    user?.role === 'ORGANIZER' ? (
      <Link href={HEADER_ROUTES.ORGANIZER} className={linkClassName}>
        {HEADER_LABELS.ORGANIZER}
      </Link>
    ) : null;

  const authenticatedSession: ReactElement | null = user ? (
    <>
      <span className={userClassName}>{user.name}</span>
      <span className={roleClassName}>{HEADER_ROLE_LABELS[user.role]}</span>
      <BaseButton label={HEADER_LABELS.LOGOUT} variant="secondary" onClick={handleLogout} />
    </>
  ) : null;

  const guestSession: ReactElement = (
    <>
      <Link href={HEADER_ROUTES.LOGIN} className={linkClassName}>
        {HEADER_LABELS.LOGIN}
      </Link>
      <Link href={HEADER_ROUTES.REGISTER} className={linkClassName}>
        {HEADER_LABELS.REGISTER}
      </Link>
    </>
  );

  const loadingSession: ReactElement = (
    <span className={statusClassName}>{HEADER_LABELS.LOADING}</span>
  );
  const sessionContent: ReactElement = isLoading
    ? loadingSession
    : (authenticatedSession ?? guestSession);

  return (
    <header className={rootClassName}>
      <div className={innerClassName}>
        <Link href={HEADER_ROUTES.HOME} className={brandClassName}>
          {HEADER_LABELS.BRAND}
        </Link>
        <nav className={navClassName} aria-label="Principal">
          <Link href={HEADER_ROUTES.HOME} className={linkClassName}>
            {HEADER_LABELS.HOME}
          </Link>
          {walletLink}
          {organizerLink}
        </nav>
        <div className={sessionClassName}>{sessionContent}</div>
      </div>
    </header>
  );
}
