import type { UserRole } from '@eventos/graphql';

export interface ISessionUser {
  id: string;
  name: string;
  email: string;
  cpfMasked: string;
  role: UserRole;
  createdAt: string;
}

export interface ISessionStoreState {
  USER: ISessionUser | null;
  IS_AUTHENTICATED: boolean;
  IS_HYDRATED: boolean;
  SET_SESSION: (user: ISessionUser) => void;
  CLEAR_SESSION: () => void;
  SET_HYDRATED: (isHydrated: boolean) => void;
}
