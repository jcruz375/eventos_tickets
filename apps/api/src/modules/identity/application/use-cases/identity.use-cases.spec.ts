import { describe, expect, it } from 'vitest';
import {
  makeIdentityHarness,
  OTHER_VALID_CPF,
  VALID_CPF,
} from '@/modules/identity/application/testing/makeIdentityHarness.js';
import { CpfAlreadyInUseError } from '@/modules/identity/domain/errors/CpfAlreadyInUseError.js';
import { EmailAlreadyInUseError } from '@/modules/identity/domain/errors/EmailAlreadyInUseError.js';
import { InvalidCpfError } from '@/modules/identity/domain/errors/InvalidCpfError.js';
import { InvalidCredentialsError } from '@/modules/identity/domain/errors/InvalidCredentialsError.js';
import { InvalidRefreshTokenError } from '@/modules/identity/domain/errors/InvalidRefreshTokenError.js';
import { RefreshTokenReuseError } from '@/modules/identity/domain/errors/RefreshTokenReuseError.js';
import { UserNotFoundError } from '@/modules/identity/domain/errors/UserNotFoundError.js';
import { WeakPasswordError } from '@/modules/identity/domain/errors/WeakPasswordError.js';

const registerInput = {
  name: 'Maria Silva',
  email: 'maria@example.com',
  cpf: VALID_CPF,
  password: 'senha-forte-123',
};

describe('RegisterUserUseCase', () => {
  it('registers a user, hides CPF and returns a session', async () => {
    const h = makeIdentityHarness();
    const session = await h.register.execute(registerInput);

    expect(session.user.role).toBe('BUYER');
    expect(session.user.cpfMasked).toBe('***.982.247-**');
    expect(JSON.stringify(session)).not.toContain(VALID_CPF);
    expect(h.userRepository.items.size).toBe(1);
    expect(h.refreshTokenStore.families.size).toBe(1);
  });

  it('rejects duplicate e-mail and duplicate CPF', async () => {
    const h = makeIdentityHarness();
    await h.register.execute(registerInput);
    await expect(h.register.execute({ ...registerInput, cpf: OTHER_VALID_CPF })).rejects.toThrow(
      EmailAlreadyInUseError,
    );
    await expect(
      h.register.execute({ ...registerInput, email: 'outra@example.com' }),
    ).rejects.toThrow(CpfAlreadyInUseError);
  });

  it('rejects invalid CPF and weak password', async () => {
    const h = makeIdentityHarness();
    await expect(h.register.execute({ ...registerInput, cpf: '11111111111' })).rejects.toThrow(
      InvalidCpfError,
    );
    await expect(h.register.execute({ ...registerInput, password: '123' })).rejects.toThrow(
      WeakPasswordError,
    );
  });
});

describe('LoginUseCase', () => {
  it('logs in with correct credentials (case-insensitive e-mail)', async () => {
    const h = makeIdentityHarness();
    await h.register.execute(registerInput);
    const session = await h.login.execute({
      email: 'MARIA@example.com',
      password: registerInput.password,
    });
    expect(session.user.email).toBe('maria@example.com');
  });

  it('does not reveal whether the e-mail exists', async () => {
    const h = makeIdentityHarness();
    await h.register.execute(registerInput);
    await expect(
      h.login.execute({ email: 'x@example.com', password: 'whatever123' }),
    ).rejects.toThrow(InvalidCredentialsError);
    await expect(
      h.login.execute({ email: registerInput.email, password: 'wrong-pass' }),
    ).rejects.toThrow(InvalidCredentialsError);
    await expect(
      h.login.execute({ email: 'not-an-email', password: 'whatever123' }),
    ).rejects.toThrow(InvalidCredentialsError);
  });
});

describe('RefreshSessionUseCase', () => {
  it('rotates the refresh token', async () => {
    const h = makeIdentityHarness();
    const first = await h.register.execute(registerInput);
    const second = await h.refresh.execute({ refreshToken: first.refreshToken });
    expect(second.refreshToken).not.toBe(first.refreshToken);
    const third = await h.refresh.execute({ refreshToken: second.refreshToken });
    expect(third.accessToken).toBeTruthy();
  });

  it('revokes the whole family when an old token is reused', async () => {
    const h = makeIdentityHarness();
    const first = await h.register.execute(registerInput);
    const second = await h.refresh.execute({ refreshToken: first.refreshToken });

    await expect(h.refresh.execute({ refreshToken: first.refreshToken })).rejects.toThrow(
      RefreshTokenReuseError,
    );
    expect(h.warnings).toHaveLength(1);
    expect(JSON.stringify(h.warnings)).not.toContain(first.refreshToken);

    await expect(h.refresh.execute({ refreshToken: second.refreshToken })).rejects.toThrow(
      InvalidRefreshTokenError,
    );
  });

  it('rejects garbage tokens', async () => {
    const h = makeIdentityHarness();
    await expect(h.refresh.execute({ refreshToken: 'garbage' })).rejects.toThrow(
      InvalidRefreshTokenError,
    );
  });
});

describe('LogoutUseCase', () => {
  it('revokes the family so refresh no longer works', async () => {
    const h = makeIdentityHarness();
    const session = await h.register.execute(registerInput);
    await h.logout.execute({ refreshToken: session.refreshToken });
    await expect(h.refresh.execute({ refreshToken: session.refreshToken })).rejects.toThrow(
      InvalidRefreshTokenError,
    );
  });

  it('is idempotent for invalid tokens', async () => {
    const h = makeIdentityHarness();
    await expect(h.logout.execute({ refreshToken: 'garbage' })).resolves.toBeUndefined();
  });
});

describe('GetMeUseCase', () => {
  it('returns the user or throws', async () => {
    const h = makeIdentityHarness();
    const session = await h.register.execute(registerInput);
    await expect(h.getMe.execute({ userId: session.user.id })).resolves.toMatchObject({
      email: 'maria@example.com',
    });
    await expect(h.getMe.execute({ userId: 'missing' })).rejects.toThrow(UserNotFoundError);
  });
});
