import type { User } from '@/modules/identity/domain/entities/User.js';

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByCpfHash(cpfHash: string): Promise<User | null>;
  save(user: User): Promise<void>;
}
