import { UserRole } from '@eventos/graphql';
import type { ISessionUser } from '@/stores/session';
import { resolveAuthRedirect } from './routeGuard';

function makeUser(role: UserRole): ISessionUser {
  return {
    id: '1',
    name: 'Usuário',
    email: 'user@example.com',
    cpfMasked: '***.456.789-**',
    role,
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('resolveAuthRedirect', () => {
  it('waits until session is hydrated', () => {
    expect(resolveAuthRedirect({ isHydrated: false, user: null, segments: [] })).toBeNull();
  });

  it('redirects guests to /(auth) unless already in /(auth)', () => {
    expect(resolveAuthRedirect({ isHydrated: true, user: null, segments: ['(buyer)'] })).toBe(
      '/(auth)',
    );
    expect(resolveAuthRedirect({ isHydrated: true, user: null, segments: ['(auth)'] })).toBeNull();
  });

  it('routes BUYER to /(buyer) and blocks /(staff)', () => {
    const buyer = makeUser(UserRole.Buyer);
    expect(resolveAuthRedirect({ isHydrated: true, user: buyer, segments: ['(auth)'] })).toBe(
      '/(buyer)',
    );
    expect(resolveAuthRedirect({ isHydrated: true, user: buyer, segments: ['(staff)'] })).toBe(
      '/(buyer)',
    );
    expect(
      resolveAuthRedirect({ isHydrated: true, user: buyer, segments: ['(buyer)'] }),
    ).toBeNull();
  });

  it('routes STAFF to /(staff) and blocks /(buyer)', () => {
    const staff = makeUser(UserRole.Staff);
    expect(resolveAuthRedirect({ isHydrated: true, user: staff, segments: ['(auth)'] })).toBe(
      '/(staff)',
    );
    expect(resolveAuthRedirect({ isHydrated: true, user: staff, segments: ['(buyer)'] })).toBe(
      '/(staff)',
    );
    expect(
      resolveAuthRedirect({ isHydrated: true, user: staff, segments: ['(staff)'] }),
    ).toBeNull();
  });
});
