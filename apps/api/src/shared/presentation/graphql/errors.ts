import { GraphQLError } from 'graphql';
import { ZodError } from 'zod';
import { DomainError } from '@/shared/domain/DomainError.js';
import { logger } from '@/shared/infrastructure/logger/logger.js';

interface IGraphQLErrorLike extends Error {
  originalError?: unknown;
}

// Duck-typing: o graphql carregado por Yoga pode ser outra inst�ncia do pacote (ESM/CJS).
function asGraphQLErrorLike(error: unknown): IGraphQLErrorLike | null {
  if (error instanceof Error && error.constructor.name === 'GraphQLError') {
    return error;
  }
  return null;
}

export function maskGraphQLError(error: unknown, message: string): Error {
  const wrapper = asGraphQLErrorLike(error);
  const original: unknown = wrapper?.originalError ?? error;

  if (original instanceof DomainError) {
    return new GraphQLError(original.message, {
      extensions: {
        code: original.code,
        ...(original.details ? { details: original.details } : {}),
      },
    });
  }

  if (original instanceof ZodError) {
    return new GraphQLError('Dados de entrada inv�lidos.', {
      extensions: {
        code: 'BAD_USER_INPUT',
        fields: original.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
  }

  if (wrapper && !wrapper.originalError) {
    return wrapper;
  }

  logger.error({ err: original }, 'Unexpected GraphQL error');
  return new GraphQLError(message, { extensions: { code: 'INTERNAL_SERVER_ERROR' } });
}
