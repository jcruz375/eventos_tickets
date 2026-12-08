import {
  LoginDocument,
  LogoutDocument,
  MeDocument,
  RegisterDocument,
  type LoginInput,
  type LoginMutation,
  type LogoutMutation,
  type MeQuery,
  type RegisterInput,
  type RegisterMutation,
} from '@eventos/graphql';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { secureTokenStorage } from '@/lib/auth/tokenStorage';
import { mobileGraphQLClient } from '@/lib/graphql/client';
import { useSessionStore, type ISessionUser } from '@/stores/session';

export const AUTH_QUERY_KEYS = {
  ME: ['auth', 'me'] as const,
};

export function useMeQuery(isEnabled = true): UseQueryResult<ISessionUser, Error> {
  return useQuery<MeQuery, Error, ISessionUser>({
    queryKey: AUTH_QUERY_KEYS.ME,
    queryFn: (): Promise<MeQuery> => mobileGraphQLClient.execute(MeDocument),
    select: (data: MeQuery): ISessionUser => data.me,
    enabled: isEnabled,
    retry: false,
  });
}

export function useLoginMutation(): UseMutationResult<LoginMutation, Error, LoginInput> {
  const queryClient = useQueryClient();
  const setSession = useSessionStore((state) => state.SET_SESSION);

  return useMutation<LoginMutation, Error, LoginInput>({
    mutationFn: async (input: LoginInput): Promise<LoginMutation> => {
      const data = await mobileGraphQLClient.execute(
        LoginDocument,
        { input },
        { skipRefresh: true },
      );
      await secureTokenStorage.setTokens({
        accessToken: data.login.accessToken,
        refreshToken: data.login.refreshToken,
      });
      return data;
    },
    onSuccess: (data: LoginMutation): void => {
      setSession(data.login.user);
      queryClient.setQueryData<MeQuery>(AUTH_QUERY_KEYS.ME, { me: data.login.user });
    },
  });
}

export function useRegisterMutation(): UseMutationResult<RegisterMutation, Error, RegisterInput> {
  const queryClient = useQueryClient();
  const setSession = useSessionStore((state) => state.SET_SESSION);

  return useMutation<RegisterMutation, Error, RegisterInput>({
    mutationFn: async (input: RegisterInput): Promise<RegisterMutation> => {
      const data = await mobileGraphQLClient.execute(
        RegisterDocument,
        { input },
        { skipRefresh: true },
      );
      await secureTokenStorage.setTokens({
        accessToken: data.register.accessToken,
        refreshToken: data.register.refreshToken,
      });
      return data;
    },
    onSuccess: (data: RegisterMutation): void => {
      setSession(data.register.user);
      queryClient.setQueryData<MeQuery>(AUTH_QUERY_KEYS.ME, { me: data.register.user });
    },
  });
}

export function useLogoutMutation(): UseMutationResult<LogoutMutation, Error, void> {
  const queryClient = useQueryClient();
  const clearSession = useSessionStore((state) => state.CLEAR_SESSION);

  return useMutation<LogoutMutation, Error, void>({
    mutationFn: async (): Promise<LogoutMutation> => {
      const tokens = await secureTokenStorage.getTokens();
      try {
        if (!tokens?.refreshToken) {
          return { logout: true };
        }
        return await mobileGraphQLClient.execute(
          LogoutDocument,
          { input: { refreshToken: tokens.refreshToken } },
          { skipRefresh: true },
        );
      } finally {
        await secureTokenStorage.clearTokens();
      }
    },
    onSettled: (): void => {
      clearSession();
      queryClient.removeQueries({ queryKey: AUTH_QUERY_KEYS.ME });
    },
  });
}
