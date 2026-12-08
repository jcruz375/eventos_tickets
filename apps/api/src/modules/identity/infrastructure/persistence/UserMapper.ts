import { USER_ROLE_VALUES, type TUserRole } from '@/modules/identity/domain/constants.js';
import { User } from '@/modules/identity/domain/entities/User.js';
import { Email } from '@/modules/identity/domain/value-objects/Email.js';
import type { TNewUserRow, TUserRow } from './schema.js';

function toRole(value: string): TUserRole {
  const role = USER_ROLE_VALUES.find((candidate) => candidate === value);
  if (!role) {
    throw new Error(`Role inv�lida no banco: ${value}`);
  }
  return role;
}

export const UserMapper = {
  toDomain(row: TUserRow): User {
    return User.reconstitute(
      {
        name: row.name,
        email: Email.create(row.email),
        cpfEncrypted: row.cpfEncrypted,
        cpfHash: row.cpfHash,
        cpfMasked: row.cpfMasked,
        passwordHash: row.passwordHash,
        role: toRole(row.role),
        createdAt: row.createdAt,
      },
      row.id,
    );
  },

  toPersistence(user: User): TNewUserRow {
    return {
      id: user.id,
      name: user.name,
      email: user.email.value,
      cpfEncrypted: user.cpfEncrypted,
      cpfHash: user.cpfHash,
      cpfMasked: user.cpfMasked,
      passwordHash: user.passwordHash,
      role: user.role,
      createdAt: user.createdAt,
    };
  },
};
