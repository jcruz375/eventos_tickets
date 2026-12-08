export type THeaderUserRole = 'BUYER' | 'ORGANIZER' | 'STAFF';

export interface IHeaderUser {
  name: string;
  role: THeaderUserRole;
}

export interface ITheHeaderProps {
  user: IHeaderUser | null;
  isLoading?: boolean;
  onLogout?: () => void;
}
