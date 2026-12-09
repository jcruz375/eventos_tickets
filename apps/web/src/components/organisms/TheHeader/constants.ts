import type { THeaderUserRole } from './props';

export const HEADER_ROLE_LABELS: Record<THeaderUserRole, string> = {
  BUYER: 'Comprador',
  ORGANIZER: 'Organizador',
  STAFF: 'Portaria',
};

export const HEADER_ROUTES = {
  HOME: '/',
  WALLET: '/wallet',
  ORGANIZER: '/organizer',
  LOGIN: '/login',
  REGISTER: '/register',
} as const;

export const HEADER_LABELS = {
  BRAND: 'Eventos',
  HOME: 'Eventos',
  WALLET: 'Meus Ingressos',
  ORGANIZER: 'Painel do Organizador',
  LOGIN: 'Entrar',
  REGISTER: 'Cadastrar',
  LOGOUT: 'Sair',
  LOADING: 'Carregando sessão...',
} as const;
