import express, { type Request, type Response, type Router } from 'express';
import { z } from 'zod';
import type { CreateCoverUploadPresignUseCase } from '@/modules/catalog/application/use-cases/CreateCoverUploadPresignUseCase.js';
import { DomainError } from '@/shared/domain/DomainError.js';
import type { IAccessTokenVerifier } from '@/shared/presentation/graphql/context.js';
import { ACCESS_COOKIE_NAME, parseCookies } from '@/shared/presentation/graphql/cookies.js';

const presignRequestSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  contentType: z.string().trim().min(1).max(120),
  sizeBytes: z.number().int().positive(),
});

const BEARER_PREFIX = 'Bearer ';

function extractAccessToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith(BEARER_PREFIX)) {
    const token = authHeader.slice(BEARER_PREFIX.length).trim();
    if (token.length > 0) {
      return token;
    }
  }
  const cookies = parseCookies(req.headers.cookie ?? null);
  return cookies[ACCESS_COOKIE_NAME] ?? null;
}

export interface ICreateUploadsRouterDeps {
  accessTokenVerifier: IAccessTokenVerifier;
  createCoverUploadPresign: CreateCoverUploadPresignUseCase;
}

export function createUploadsRouter(deps: ICreateUploadsRouterDeps): Router {
  const router = express.Router();
  router.use(express.json({ limit: '64kb' }));

  router.post('/presign', async (req: Request, res: Response): Promise<void> => {
    const token = extractAccessToken(req);
    const user = token ? deps.accessTokenVerifier.verifyAccessToken(token) : null;
    if (!user) {
      res.status(401).json({ code: 'UNAUTHENTICATED', message: 'Autenticação necessária.' });
      return;
    }
    if (user.role !== 'ORGANIZER') {
      res.status(403).json({
        code: 'FORBIDDEN',
        message: 'Apenas organizadores podem enviar capas de eventos.',
      });
      return;
    }

    const parsed = presignRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        code: 'BAD_USER_INPUT',
        message: 'Dados inválidos para upload.',
        fields: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }

    try {
      const result = await deps.createCoverUploadPresign.execute({
        organizerId: user.userId,
        filename: parsed.data.filename,
        contentType: parsed.data.contentType,
        sizeBytes: parsed.data.sizeBytes,
      });
      res.status(200).json(result);
    } catch (error: unknown) {
      if (error instanceof DomainError) {
        res.status(error.httpStatus).json({
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        });
        return;
      }
      res
        .status(500)
        .json({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro interno ao gerar URL.' });
    }
  });

  return router;
}
