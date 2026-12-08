import { describe, expect, it } from 'vitest';
import { ForbiddenError } from '@/modules/identity/domain/errors/ForbiddenError.js';
import { UnauthenticatedError } from '@/modules/identity/domain/errors/UnauthenticatedError.js';
import { requireAuth, requireRole } from '@/shared/presentation/graphql/guards.js';

describe('guards', () => {
  it('requireAuth throws UNAUTHENTICATED without user', () => {
    expect(() => requireAuth({ user: null })).toThrow(UnauthenticatedError);
  });

  it('requireAuth returns the user', () => {
    expect(requireAuth({ user: { userId: '1', role: 'BUYER' } }).userId).toBe('1');
  });

  it('requireRole allows matching role and rejects others', () => {
    const buyer = { user: { userId: '1', role: 'BUYER' as const } };
    expect(requireRole(buyer, ['BUYER', 'STAFF']).role).toBe('BUYER');
    expect(() => requireRole(buyer, ['ORGANIZER'])).toThrow(ForbiddenError);
    expect(() => requireRole({ user: null }, ['ORGANIZER'])).toThrow(UnauthenticatedError);
  });
});
