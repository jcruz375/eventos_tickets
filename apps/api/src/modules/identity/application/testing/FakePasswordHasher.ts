import type { IPasswordHasher } from '@/modules/identity/application/ports/IPasswordHasher.js';

export class FakePasswordHasher implements IPasswordHasher {
  public hash(plain: string): Promise<string> {
    return Promise.resolve(`hashed:${plain}`);
  }

  public verify(hash: string, plain: string): Promise<boolean> {
    return Promise.resolve(hash === `hashed:${plain}`);
  }
}
