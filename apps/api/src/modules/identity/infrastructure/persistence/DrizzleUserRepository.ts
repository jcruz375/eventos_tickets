import { eq } from 'drizzle-orm';
import { CpfAlreadyInUseError } from '@/modules/identity/domain/errors/CpfAlreadyInUseError.js';
import { EmailAlreadyInUseError } from '@/modules/identity/domain/errors/EmailAlreadyInUseError.js';
import type { IUserRepository } from '@/modules/identity/domain/repositories/IUserRepository.js';
import type { User } from '@/modules/identity/domain/entities/User.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';
import { users } from './schema.js';
import { UserMapper } from './UserMapper.js';

const UNIQUE_VIOLATION = '23505';

interface IPgError {
  code?: string;
  constraint?: string;
  cause?: unknown;
}

function findPgError(error: unknown): IPgError | null {
  let current: unknown = error;
  while (typeof current === 'object' && current !== null) {
    const candidate: IPgError = current;
    if (candidate.code === UNIQUE_VIOLATION) {
      return candidate;
    }
    current = candidate.cause;
  }
  return null;
}

export class DrizzleUserRepository implements IUserRepository {
  public constructor(private readonly db: TDrizzleDb) {}

  public async findById(id: string): Promise<User | null> {
    const rows = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    const row = rows[0];
    return row ? UserMapper.toDomain(row) : null;
  }

  public async findByEmail(email: string): Promise<User | null> {
    const rows = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    const row = rows[0];
    return row ? UserMapper.toDomain(row) : null;
  }

  public async findByCpfHash(cpfHash: string): Promise<User | null> {
    const rows = await this.db.select().from(users).where(eq(users.cpfHash, cpfHash)).limit(1);
    const row = rows[0];
    return row ? UserMapper.toDomain(row) : null;
  }

  public async save(user: User): Promise<void> {
    const row = UserMapper.toPersistence(user);
    try {
      await this.db
        .insert(users)
        .values(row)
        .onConflictDoUpdate({
          target: users.id,
          set: { name: row.name, passwordHash: row.passwordHash, role: row.role },
        });
    } catch (error) {
      const pgError = findPgError(error);
      if (pgError?.constraint?.includes('cpf_hash')) {
        throw new CpfAlreadyInUseError();
      }
      if (pgError?.constraint?.includes('email')) {
        throw new EmailAlreadyInUseError();
      }
      throw error;
    }
  }
}
