import { tokens } from '@eventos/design-tokens';
import { useRouter } from 'expo-router';
import { useState, type ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseInput } from '@/components/atoms/BaseInput';
import { useLoginMutation } from '@/hooks/queries/useAuthQueries';
import { extractGraphQLErrorMessage } from '@/lib/graphql/client';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 16,
    backgroundColor: tokens.colors.surfaceBackground,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: tokens.colors.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: tokens.colors.textSecondary,
  },
});

export default function LoginScreen(): ReactElement {
  const router = useRouter();
  const loginMutation = useLoginMutation();

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const apiErrorMessage: string | null = loginMutation.isError
    ? extractGraphQLErrorMessage(loginMutation.error, 'Não foi possível entrar.')
    : null;
  const errorMessage: string | null = validationError ?? apiErrorMessage;
  const alertElement: ReactElement | null = errorMessage ? (
    <BaseAlert title="Erro ao entrar" message={errorMessage} variant="danger" />
  ) : null;
  const submitLabel: string = loginMutation.isPending ? 'Entrando...' : 'Entrar';

  const handleSubmit = async (): Promise<void> => {
    setValidationError(null);
    if (!email.trim() || !password) {
      setValidationError('Preencha e-mail e senha.');
      return;
    }

    try {
      await loginMutation.mutateAsync({
        email: email.trim(),
        password,
      });
    } catch {
      // Error surfaced via loginMutation.error
    }
  };

  const handleGoRegister = (): void => {
    router.push('/(auth)/register');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Eventos</Text>
      <Text style={styles.subtitle}>Entre com sua conta de comprador ou portaria</Text>
      {alertElement}
      <BaseInput
        label="E-mail"
        value={email}
        placeholder="voce@exemplo.com"
        keyboardType="email-address"
        onChangeText={setEmail}
      />
      <BaseInput
        label="Senha"
        value={password}
        placeholder="Sua senha"
        isSecure
        onChangeText={setPassword}
      />
      <BaseButton label={submitLabel} isDisabled={loginMutation.isPending} onPress={handleSubmit} />
      <BaseButton label="Criar conta" variant="secondary" onPress={handleGoRegister} />
    </View>
  );
}
