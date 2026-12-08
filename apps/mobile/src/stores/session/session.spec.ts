import { UserRole } from '@eventos/graphql';
import { useSessionStore } from './index';
import type { ISessionUser } from './types';

const SAMPLE_USER: ISessionUser = {
  id: 'user-mobile-1',
  name: 'Carlos Portaria',
  email: 'carlos@example.com',
  cpfMasked: '***.456.789-**',
  role: UserRole.Staff,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('useSessionStore (mobile)', () => {
  beforeEach(() => {
    useSessionStore.setState({
      USER: null,
      IS_AUTHENTICATED: false,
      IS_HYDRATED: false,
    });
  });

  it('sets and clears session with SCREAMING_SNAKE_CASE keys', () => {
    useSessionStore.getState().SET_SESSION(SAMPLE_USER);
    expect(useSessionStore.getState().USER).toEqual(SAMPLE_USER);
    expect(useSessionStore.getState().IS_AUTHENTICATED).toBe(true);
    expect(useSessionStore.getState().IS_HYDRATED).toBe(true);

    useSessionStore.getState().CLEAR_SESSION();
    expect(useSessionStore.getState().USER).toBeNull();
    expect(useSessionStore.getState().IS_AUTHENTICATED).toBe(false);
    expect(useSessionStore.getState().IS_HYDRATED).toBe(true);
  });
});
