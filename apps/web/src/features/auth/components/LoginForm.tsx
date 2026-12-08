'use client';

import { UserRole } from '@eventos/graphql';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseCard } from '@/components/atoms/BaseCard';
import { BaseInput } from '@/components/atoms/BaseInput';
import { FormField, getFieldDescribedBy } from '@/components/molecules/FormField';
import { useLoginMutation } from '@/hooks/queries/useAuthQueries';
import { extractGraphQLErrorMessage } from '@/lib/graphql/client';
import { createBem } from '@/utils/bem';
import styles from './AuthForm.module.scss';

const bem = createBem(styles, 'auth-form');

function resolveSafeNextPath(nextParam: string | null, role: UserRole): string {
  if (nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')) {
    return nextParam;
  }
  return role === UserRole.Organizer ? '/organizer' : '/';
}

export function LoginForm(): ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const loginMutation = useLoginMutation();

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const rootClassName: string = bem.block();
  const formClassName: string = bem.element('form');
  const footerClassName: string = bem.element('footer');
  const linkClassName: string = bem.element('link');

  const apiErrorMessage: string | null = loginMutation.isError
    ? extractGraphQLErrorMessage(loginMutation.error, 'Não foi possível entrar.')
    : null;
  const errorMessage: string | null = validationError ?? apiErrorMessage;
  const alertElement: ReactElement | null = errorMessage ? (
    <BaseAlert variant="danger" title="Erro ao entrar" message={errorMessage} />
  ) : null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setValidationError(null);

    if (!email.trim() || !password) {
      setValidationError('Preencha e-mail e senha.');
      return;
    }

    try {
      const result = await loginMutation.mutateAsync({
        email: email.trim(),
        password,
      });
      const target = resolveSafeNextPath(searchParams.get('next'), result.login.user.role);
      router.push(target);
    } catch {
      // Error surfaced via loginMutation.error
    }
  };

  return (
    <div className={rootClassName}>
      <BaseCard title="Entrar" subtitle="Acesse sua conta na plataforma Eventos">
        <form className={formClassName} onSubmit={handleSubmit} noValidate>
          {alertElement}
          <FormField id="login-email" label="E-mail" isRequired>
            <BaseInput
              id="login-email"
              name="email"
              type="email"
              value={email}
              placeholder="voce@exemplo.com"
              autoComplete="email"
              isRequired
              ariaDescribedBy={getFieldDescribedBy('login-email', false, false)}
              onChange={setEmail}
            />
          </FormField>
          <FormField id="login-password" label="Senha" isRequired>
            <BaseInput
              id="login-password"
              name="password"
              type="password"
              value={password}
              placeholder="Sua senha"
              autoComplete="current-password"
              isRequired
              onChange={setPassword}
            />
          </FormField>
          <BaseButton
            label="Entrar"
            type="submit"
            isFullWidth
            isLoading={loginMutation.isPending}
          />
          <p className={footerClassName}>
            Ainda não tem conta?{' '}
            <Link href="/register" className={linkClassName}>
              Criar conta
            </Link>
          </p>
        </form>
      </BaseCard>
    </div>
  );
}
