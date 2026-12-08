import type { IResolvers } from '@graphql-tools/utils';
import type {
  IAuthSessionOutput,
  IAuthUserOutput,
} from '@/modules/identity/application/dtos/types.js';
import type { GetMeUseCase } from '@/modules/identity/application/use-cases/GetMeUseCase.js';
import type { LoginUseCase } from '@/modules/identity/application/use-cases/LoginUseCase.js';
import type { LogoutUseCase } from '@/modules/identity/application/use-cases/LogoutUseCase.js';
import type { RefreshSessionUseCase } from '@/modules/identity/application/use-cases/RefreshSessionUseCase.js';
import type { RegisterUserUseCase } from '@/modules/identity/application/use-cases/RegisterUserUseCase.js';
import { InvalidRefreshTokenError } from '@/modules/identity/domain/errors/InvalidRefreshTokenError.js';
import { RefreshTokenReuseError } from '@/modules/identity/domain/errors/RefreshTokenReuseError.js';
import {
  loginInputSchema,
  registerInputSchema,
  tokenInputSchema,
} from '@/modules/identity/presentation/validators/authValidators.js';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';
import { requireAuth } from '@/shared/presentation/graphql/guards.js';

export interface IIdentityUseCases {
  register: RegisterUserUseCase;
  login: LoginUseCase;
  refresh: RefreshSessionUseCase;
  logout: LogoutUseCase;
  getMe: GetMeUseCase;
}

interface IInputArgs {
  input?: unknown;
}

interface IGraphQLAuthUser extends Omit<IAuthUserOutput, 'createdAt'> {
  createdAt: string;
}

interface IGraphQLAuthPayload {
  user: IGraphQLAuthUser;
  accessToken: string;
  refreshToken: string;
}

function toGraphQLUser(user: IAuthUserOutput): IGraphQLAuthUser {
  return { ...user, createdAt: user.createdAt.toISOString() };
}

function toGraphQLPayload(session: IAuthSessionOutput): IGraphQLAuthPayload {
  return {
    user: toGraphQLUser(session.user),
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
  };
}

export function createIdentityResolvers(
  useCases: IIdentityUseCases,
): IResolvers<unknown, IGraphQLContext> {
  const startSession = (
    context: IGraphQLContext,
    session: IAuthSessionOutput,
  ): IGraphQLAuthPayload => {
    context.setAuthCookies(session.accessToken, session.refreshToken);
    return toGraphQLPayload(session);
  };

  return {
    Query: {
      me: async (
        _parent: unknown,
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<IGraphQLAuthUser> => {
        const { userId } = requireAuth(context);
        return toGraphQLUser(await useCases.getMe.execute({ userId }));
      },
    },
    Mutation: {
      register: async (
        _parent: unknown,
        args: IInputArgs,
        context: IGraphQLContext,
      ): Promise<IGraphQLAuthPayload> => {
        const input = registerInputSchema.parse(args.input);
        return startSession(context, await useCases.register.execute(input));
      },
      login: async (
        _parent: unknown,
        args: IInputArgs,
        context: IGraphQLContext,
      ): Promise<IGraphQLAuthPayload> => {
        const input = loginInputSchema.parse(args.input);
        return startSession(context, await useCases.login.execute(input));
      },
      refreshSession: async (
        _parent: unknown,
        args: IInputArgs,
        context: IGraphQLContext,
      ): Promise<IGraphQLAuthPayload> => {
        const input = tokenInputSchema.parse(args.input);
        const refreshToken = input?.refreshToken ?? context.refreshTokenFromCookie;
        if (!refreshToken) {
          context.clearAuthCookies();
          throw new InvalidRefreshTokenError();
        }
        try {
          return startSession(context, await useCases.refresh.execute({ refreshToken }));
        } catch (error) {
          if (
            error instanceof RefreshTokenReuseError ||
            error instanceof InvalidRefreshTokenError
          ) {
            context.clearAuthCookies();
          }
          throw error;
        }
      },
      logout: async (
        _parent: unknown,
        args: IInputArgs,
        context: IGraphQLContext,
      ): Promise<boolean> => {
        const input = tokenInputSchema.parse(args.input);
        const refreshToken = input?.refreshToken ?? context.refreshTokenFromCookie;
        if (refreshToken) {
          await useCases.logout.execute({ refreshToken });
        }
        context.clearAuthCookies();
        return true;
      },
    },
  };
}
