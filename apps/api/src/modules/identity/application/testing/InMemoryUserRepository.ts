import type { User } from '@/modules/identity/domain/entities/User.js';
import type { IUserRepository } from '@/modules/identity/domain/repositories/IUserRepository.js';

export class InMemoryUserRepository implements IUserRepository {
  public readonly items = new Map<string, User>();

  public findById(id: string): Promise<User | null> {
    return Promise.resolve(this.items.get(id) ?? null);
  }

  public findByEmail(email: string): Promise<User | null> {
    const found = [...this.items.values()].find((user) => user.email.value === email);
    return Promise.resolve(found ?? null);
  }

  public findByCpfHash(cpfHash: string): Promise<User | null> {
    const found = [...this.items.values()].find((user) => user.cpfHash === cpfHash);
    return Promise.resolve(found ?? null);
  }

  public save(user: User): Promise<void> {
    this.items.set(user.id, user);
    return Promise.resolve();
  }
}
