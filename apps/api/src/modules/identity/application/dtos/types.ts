import type { TUserRole } from '@/modules/identity/domain/constants.js';

export interface IAuthUserOutput {
  id: string;
  name: string;
  email: string;
  cpfMasked: string;
  role: TUserRole;
  createdAt: Date;
}

export interface IAuthSessionOutput {
  user: IAuthUserOutput;
  accessToken: string;
  refreshToken: string;
}

export interface IRegisterUserInput {
  name: string;
  email: string;
  cpf: string;
  password: string;
  role?: TUserRole;
}

export interface ILoginInput {
  email: string;
  password: string;
}

export interface IRefreshSessionInput {
  refreshToken: string;
}

export interface ILogoutInput {
  refreshToken: string;
}

export interface IGetMeInput {
  userId: string;
}
