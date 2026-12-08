import { Suspense, type ReactElement } from 'react';
import { LoginForm } from '@/features/auth/components/LoginForm';

export default function LoginPage(): ReactElement {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
