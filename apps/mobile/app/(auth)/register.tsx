import { tokens } from '@eventos/design-tokens';
import { UserRole } from '@eventos/graphql';
import { useRouter } from 'expo-router';
import { useState, type ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseInput } from '@/components/atoms/BaseInput';
import { useRegisterMutation } from '@/hooks/queries/useAuthQueries';
import { extractGraphQLErrorMessage } from '@/lib/graphql/client';

const MIN_PASSWORD_LENGTH = 8;

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: tokens.colors.surfaceBackground,
  },
  container: {
    padding: 24,
    gap: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: tokens.colors.textPrimary,
  },
  roleLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: tokens.colors.textPrimary,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 12,
  },
  roleItem: {
    flex: 1,
  },
});

export default function RegisterScreen(): ReactElement {
  const router = useRouter();
  const registerMutation = useRegisterMutation();

  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [cpf, setCpf] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [role, setRole] = useState<UserRole>(UserRole.Buyer);
  const [validationError, setValidationError] = useState<string | null>(null);

  const buyerVariant: 'primary' | 'secondary' = role === UserRole.Buyer ? 'primary' : 'secondary';
  const staffVariant: 'primary' | 'secondary' = role === UserRole.Staff ? 'primary' : 'secondary';

  const apiErrorMessage: string | null = registerMutation.isError
    ? extractGraphQLErrorMessage(registerMutation.error, 'Não foi possível criar a conta.')
    : null;
  const errorMessage: string | null = validationError ?? apiErrorMessage;
  const alertElement: ReactElement | null = errorMessage ? (
    <BaseAlert title="Erro no cadastro" message={errorMessage} variant="danger" />
  ) : null;
  const submitLabel: string = registerMutation.isPending ? 'Cadastrando...' : 'Criar conta';

  const handleSelectBuyer = (): void => {
    setRole(UserRole.Buyer);
  };

  const handleSelectStaff = (): void => {
    setRole(UserRole.Staff);
  };

  const handleSubmit = async (): Promise<void> => {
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
      await registerMutation.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        cpf: cpf.trim(),
        password,
        role,
      });
    } catch {
      // Error surfaced via registerMutation.error
    }
  };

  const handleBackToLogin = (): void => {
    router.back();
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <Text style={styles.title}>Criar conta</Text>
      {alertElement}
      <BaseInput
        label="Nome completo"
        value={name}
        placeholder="Maria Silva"
        autoCapitalize="words"
        onChangeText={setName}
      />
      <BaseInput
        label="E-mail"
        value={email}
        placeholder="voce@exemplo.com"
        keyboardType="email-address"
        onChangeText={setEmail}
      />
      <BaseInput
        label="CPF"
        value={cpf}
        placeholder="000.000.000-00"
        keyboardType="numeric"
        onChangeText={setCpf}
      />
      <BaseInput
        label="Senha"
        value={password}
        placeholder="Mínimo 8 caracteres"
        isSecure
        onChangeText={setPassword}
      />
      <Text style={styles.roleLabel}>Perfil</Text>
      <View style={styles.roleRow}>
        <View style={styles.roleItem}>
          <BaseButton label="Comprador" variant={buyerVariant} onPress={handleSelectBuyer} />
        </View>
        <View style={styles.roleItem}>
          <BaseButton label="Portaria" variant={staffVariant} onPress={handleSelectStaff} />
        </View>
      </View>
      <BaseButton
        label={submitLabel}
        isDisabled={registerMutation.isPending}
        onPress={handleSubmit}
      />
      <BaseButton label="Voltar para login" variant="secondary" onPress={handleBackToLogin} />
    </ScrollView>
  );
}
