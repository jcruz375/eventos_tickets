import { UserRole } from '@eventos/graphql';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSessionStore } from './index';
import type { ISessionUser } from './types';

const SAMPLE_USER: ISessionUser = {
  id: 'user-1',
  name: 'Maria Silva',
  email: 'maria@example.com',
  cpfMasked: '***.456.789-**',
  role: UserRole.Buyer,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('useSessionStore (web)', () => {
  beforeEach(() => {
    useSessionStore.setState({
      USER: null,
      IS_AUTHENTICATED: false,
      IS_HYDRATED: false,
    });
  });

  it('starts unauthenticated and unhydrated', () => {
    const state = useSessionStore.getState();
    expect(state.USER).toBeNull();
    expect(state.IS_AUTHENTICATED).toBe(false);
    expect(state.IS_HYDRATED).toBe(false);
  });

  it('sets and clears public user session without storing tokens', () => {
    useSessionStore.getState().SET_SESSION(SAMPLE_USER);
    expect(useSessionStore.getState().USER).toEqual(SAMPLE_USER);
    expect(useSessionStore.getState().IS_AUTHENTICATED).toBe(true);
    expect(useSessionStore.getState().IS_HYDRATED).toBe(true);

    useSessionStore.getState().CLEAR_SESSION();
    expect(useSessionStore.getState().USER).toBeNull();
    expect(useSessionStore.getState().IS_AUTHENTICATED).toBe(false);
    expect(useSessionStore.getState().IS_HYDRATED).toBe(true);
  });

  it('updates hydration state independently', () => {
    useSessionStore.getState().SET_HYDRATED(true);
    expect(useSessionStore.getState().IS_HYDRATED).toBe(true);
    expect(useSessionStore.getState().IS_AUTHENTICATED).toBe(false);
  });
});
