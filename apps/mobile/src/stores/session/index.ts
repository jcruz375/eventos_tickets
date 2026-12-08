import { create } from 'zustand';
import type { ISessionStoreState, ISessionUser } from './types';

export const useSessionStore = create<ISessionStoreState>((set) => ({
  USER: null,
  IS_AUTHENTICATED: false,
  IS_HYDRATED: false,

  SET_SESSION: (user: ISessionUser): void => {
    set({
      USER: user,
      IS_AUTHENTICATED: true,
      IS_HYDRATED: true,
    });
  },

  CLEAR_SESSION: (): void => {
    set({
      USER: null,
      IS_AUTHENTICATED: false,
      IS_HYDRATED: true,
    });
  },

  SET_HYDRATED: (isHydrated: boolean): void => {
    set({ IS_HYDRATED: isHydrated });
  },
}));

export type { ISessionStoreState, ISessionUser } from './types';
