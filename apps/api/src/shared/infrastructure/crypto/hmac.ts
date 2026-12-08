import { createHash, createHmac } from 'node:crypto';

export function hashCpf(digits: string, pepper: string): string {
  return createHmac('sha256', pepper).update(digits).digest('hex');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
