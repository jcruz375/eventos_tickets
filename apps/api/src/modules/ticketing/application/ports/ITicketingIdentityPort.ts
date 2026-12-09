import type { IUserIdentitySummary } from '@/modules/identity/index.js';

export type { IUserIdentitySummary };

export interface ITicketingIdentityPort {
  findUserIdentityById(userId: string): Promise<IUserIdentitySummary | null>;
  findUserIdentityByEmail(email: string): Promise<IUserIdentitySummary | null>;
  findUserIdentityByCpfHash(cpfHash: string): Promise<IUserIdentitySummary | null>;
}
