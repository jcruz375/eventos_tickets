import { describe, expect, it } from 'vitest';
import { USER_ROLES } from '@/modules/identity/domain/constants.js';
import { User } from '@/modules/identity/domain/entities/User.js';
import { InvalidNameError } from '@/modules/identity/domain/errors/InvalidNameError.js';
import { Email } from '@/modules/identity/domain/value-objects/Email.js';

const baseProps = {
  name: '  Maria Silva ',
  email: Email.create('maria@example.com'),
  cpfEncrypted: 'enc',
  cpfHash: 'hash',
  cpfMasked: '***.456.789-**',
  passwordHash: '$argon2id$x',
  role: USER_ROLES.BUYER,
};

describe('User', () => {
  it('creates, trims name and emits user.registered without PII', () => {
    const user = User.create(baseProps);
    expect(user.name).toBe('Maria Silva');
    const events = user.pullDomainEvents();
    expect(events).toHaveLength(1);
    expect(events[0]?.eventType).toBe('user.registered');
    expect(JSON.stringify(events[0]?.payload)).not.toContain('maria@example.com');
  });

  it('rejects short names', () => {
    expect(() => User.create({ ...baseProps, name: ' a ' })).toThrow(InvalidNameError);
  });

  it('reconstitutes without events', () => {
    const created = User.create(baseProps);
    const user = User.reconstitute(
      {
        name: created.name,
        email: created.email,
        cpfEncrypted: created.cpfEncrypted,
        cpfHash: created.cpfHash,
        cpfMasked: created.cpfMasked,
        passwordHash: created.passwordHash,
        role: created.role,
        createdAt: created.createdAt,
      },
      created.id,
    );
    expect(user.pullDomainEvents()).toHaveLength(0);
    expect(user.id).toBe(created.id);
  });
});
