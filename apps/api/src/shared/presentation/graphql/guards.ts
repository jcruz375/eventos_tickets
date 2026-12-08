import type { TUserRole } from '@/modules/identity/domain/constants.js';
import { ForbiddenError } from '@/modules/identity/domain/errors/ForbiddenError.js';
import { UnauthenticatedError } from '@/modules/identity/domain/errors/UnauthenticatedError.js';
import type { IAuthenticatedUser, IGraphQLContext } from '@/shared/presentation/graphql/context.js';

export function requireAuth(context: Pick<IGraphQLContext, 'user'>): IAuthenticatedUser {
  if (!context.user) {
    throw new UnauthenticatedError();
  }
  return context.user;
}

export function requireRole(
  context: Pick<IGraphQLContext, 'user'>,
  allowedRoles: readonly TUserRole[],
): IAuthenticatedUser {
  const user = requireAuth(context);
  if (!allowedRoles.includes(user.role)) {
    throw new ForbiddenError();
  }
  return user;
}
