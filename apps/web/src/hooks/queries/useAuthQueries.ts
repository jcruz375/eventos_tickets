'use client';

import {
  LoginDocument,
  LogoutDocument,
  MeDocument,
  RefreshSessionDocument,
  RegisterDocument,
  type LoginInput,
  type LoginMutation,
  type LogoutMutation,
  type MeQuery,
  type RefreshSessionMutation,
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
import { executeGraphQL } from '@/lib/graphql/client';
import { useSessionStore, type ISessionUser } from '@/stores/session';

export const AUTH_QUERY_KEYS = {
  ME: ['auth', 'me'] as const,
};

export function useMeQuery(isEnabled = true): UseQueryResult<ISessionUser, Error> {
  return useQuery<MeQuery, Error, ISessionUser>({
    queryKey: AUTH_QUERY_KEYS.ME,
    queryFn: (): Promise<MeQuery> => executeGraphQL(MeDocument),
    select: (data: MeQuery): ISessionUser => data.me,
    enabled: isEnabled,
    retry: false,
  });
}

export function useLoginMutation(): UseMutationResult<LoginMutation, Error, LoginInput> {
  const queryClient = useQueryClient();
  const setSession = useSessionStore((state) => state.SET_SESSION);

  return useMutation<LoginMutation, Error, LoginInput>({
    mutationFn: (input: LoginInput): Promise<LoginMutation> =>
      executeGraphQL(LoginDocument, { input }, { skipRefresh: true }),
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
    mutationFn: (input: RegisterInput): Promise<RegisterMutation> =>
      executeGraphQL(RegisterDocument, { input }, { skipRefresh: true }),
    onSuccess: (data: RegisterMutation): void => {
      setSession(data.register.user);
      queryClient.setQueryData<MeQuery>(AUTH_QUERY_KEYS.ME, { me: data.register.user });
    },
  });
}

export function useRefreshSessionMutation(): UseMutationResult<
  RefreshSessionMutation,
  Error,
  void
> {
  const queryClient = useQueryClient();
  const setSession = useSessionStore((state) => state.SET_SESSION);
  const clearSession = useSessionStore((state) => state.CLEAR_SESSION);

  return useMutation<RefreshSessionMutation, Error, void>({
    mutationFn: (): Promise<RefreshSessionMutation> =>
      executeGraphQL(RefreshSessionDocument, {}, { skipRefresh: true }),
    onSuccess: (data: RefreshSessionMutation): void => {
      setSession(data.refreshSession.user);
      queryClient.setQueryData<MeQuery>(AUTH_QUERY_KEYS.ME, { me: data.refreshSession.user });
    },
    onError: (): void => {
      clearSession();
      queryClient.removeQueries({ queryKey: AUTH_QUERY_KEYS.ME });
    },
  });
}

export function useLogoutMutation(): UseMutationResult<LogoutMutation, Error, void> {
  const queryClient = useQueryClient();
  const clearSession = useSessionStore((state) => state.CLEAR_SESSION);

  return useMutation<LogoutMutation, Error, void>({
    mutationFn: (): Promise<LogoutMutation> =>
      executeGraphQL(LogoutDocument, {}, { skipRefresh: true }),
    onSettled: (): void => {
      clearSession();
      queryClient.removeQueries({ queryKey: AUTH_QUERY_KEYS.ME });
    },
  });
}
