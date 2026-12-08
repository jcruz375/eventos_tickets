'use client';

import { UserRole } from '@eventos/graphql';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseCard } from '@/components/atoms/BaseCard';
import { BaseInput } from '@/components/atoms/BaseInput';
import { FormField } from '@/components/molecules/FormField';
import { useRegisterMutation } from '@/hooks/queries/useAuthQueries';
import { extractGraphQLErrorMessage } from '@/lib/graphql/client';
import { createBem } from '@/utils/bem';
import styles from './AuthForm.module.scss';

const bem = createBem(styles, 'auth-form');
const MIN_PASSWORD_LENGTH = 8;

export function RegisterForm(): ReactElement {
  const router = useRouter();
  const registerMutation = useRegisterMutation();

  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [cpf, setCpf] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [role, setRole] = useState<UserRole>(UserRole.Buyer);
  const [validationError, setValidationError] = useState<string | null>(null);

  const rootClassName: string = bem.block();
  const formClassName: string = bem.element('form');
  const rolesClassName: string = bem.element('roles');
  const footerClassName: string = bem.element('footer');
  const linkClassName: string = bem.element('link');

  const buyerVariant: 'primary' | 'secondary' = role === UserRole.Buyer ? 'primary' : 'secondary';
  const organizerVariant: 'primary' | 'secondary' =
    role === UserRole.Organizer ? 'primary' : 'secondary';

  const apiErrorMessage: string | null = registerMutation.isError
    ? extractGraphQLErrorMessage(registerMutation.error, 'Não foi possível criar sua conta.')
    : null;
  const errorMessage: string | null = validationError ?? apiErrorMessage;
  const alertElement: ReactElement | null = errorMessage ? (
    <BaseAlert variant="danger" title="Erro no cadastro" message={errorMessage} />
  ) : null;

  const handleSelectBuyer = (): void => {
    setRole(UserRole.Buyer);
  };

  const handleSelectOrganizer = (): void => {
    setRole(UserRole.Organizer);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setValidationError(null);

    if (name.trim().length < 2) {
      setValidationError('Informe seu nome completo.');
      return;
    }
    if (!email.trim().includes('@')) {
      setValidationError('Informe um e-mail válido.');
      return;
    }
    if (cpf.replace(/\D/g, '').length !== 11) {
      setValidationError('Informe um CPF com 11 dígitos.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setValidationError('A senha deve ter pelo menos 8 caracteres.');
      return;
    }

    try {
      const result = await registerMutation.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        cpf: cpf.trim(),
        password,
        role,
      });
      const destination = result.register.user.role === UserRole.Organizer ? '/organizer' : '/';
      router.push(destination);
    } catch {
      // Error surfaced via registerMutation.error
    }
  };

  return (
    <div className={rootClassName}>
      <BaseCard
        title="Criar conta"
        subtitle="Cadastre-se para comprar ingressos ou organizar eventos"
      >
        <form className={formClassName} onSubmit={handleSubmit} noValidate>
          {alertElement}
          <FormField id="reg-name" label="Nome completo" isRequired>
            <BaseInput
              id="reg-name"
              name="name"
              value={name}
              placeholder="Maria Silva"
              autoComplete="name"
              isRequired
              onChange={setName}
            />
          </FormField>
          <FormField id="reg-email" label="E-mail" isRequired>
            <BaseInput
              id="reg-email"
              name="email"
              type="email"
              value={email}
              placeholder="voce@exemplo.com"
              autoComplete="email"
              isRequired
              onChange={setEmail}
            />
          </FormField>
          <FormField id="reg-cpf" label="CPF" hint="Somente números ou 000.000.000-00" isRequired>
            <BaseInput
              id="reg-cpf"
              name="cpf"
              value={cpf}
              placeholder="000.000.000-00"
              isRequired
              onChange={setCpf}
            />
          </FormField>
          <FormField id="reg-password" label="Senha" hint="Mínimo de 8 caracteres" isRequired>
            <BaseInput
              id="reg-password"
              name="password"
              type="password"
              value={password}
              placeholder="********"
              autoComplete="new-password"
              isRequired
              onChange={setPassword}
            />
          </FormField>
          <FormField id="reg-role" label="Perfil">
            <div id="reg-role" className={rolesClassName} role="group" aria-label="Perfil da conta">
              <BaseButton label="Comprador" variant={buyerVariant} onClick={handleSelectBuyer} />
              <BaseButton
                label="Organizador"
                variant={organizerVariant}
                onClick={handleSelectOrganizer}
              />
            </div>
          </FormField>
          <BaseButton
            label="Criar conta"
            type="submit"
            isFullWidth
            isLoading={registerMutation.isPending}
          />
          <p className={footerClassName}>
            Já possui conta?{' '}
            <Link href="/login" className={linkClassName}>
              Entrar
            </Link>
          </p>
        </form>
      </BaseCard>
    </div>
  );
}
