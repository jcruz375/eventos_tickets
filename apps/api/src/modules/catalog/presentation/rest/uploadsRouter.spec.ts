import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FakeObjectStorageService } from '@/modules/catalog/application/testing/FakeObjectStorageService.js';
import { CreateCoverUploadPresignUseCase } from '@/modules/catalog/application/use-cases/CreateCoverUploadPresignUseCase.js';
import type { IAccessTokenVerifier } from '@/shared/presentation/graphql/context.js';
import { createUploadsRouter } from './uploadsRouter.js';

describe('POST /uploads/presign', () => {
  let server: Server;
  let baseUrl: string;

  const verifier: IAccessTokenVerifier = {
    verifyAccessToken: (token: string) => {
      if (token === 'organizer-token') {
        return { userId: 'org-123', role: 'ORGANIZER' };
      }
      if (token === 'buyer-token') {
        return { userId: 'buyer-123', role: 'BUYER' };
      }
      return null;
    },
  };

  beforeAll(async () => {
    const app = express();
    app.use(
      '/uploads',
      createUploadsRouter({
        accessTokenVerifier: verifier,
        createCoverUploadPresign: new CreateCoverUploadPresignUseCase(
          new FakeObjectStorageService(),
        ),
      }),
    );

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  it('returns 401 when unauthenticated', async () => {
    const res = await fetch(`${baseUrl}/uploads/presign`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ filename: 'capa.jpg', contentType: 'image/jpeg', sizeBytes: 1024 }),
    });
    expect(res.status).toBe(401);
  });

  it('returns 403 when user is not ORGANIZER', async () => {
    const res = await fetch(`${baseUrl}/uploads/presign`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer buyer-token',
      },
      body: JSON.stringify({ filename: 'capa.jpg', contentType: 'image/jpeg', sizeBytes: 1024 }),
    });
    expect(res.status).toBe(403);
  });

  it('returns 400 for unsupported MIME type or size > 5MB', async () => {
    const badMime = await fetch(`${baseUrl}/uploads/presign`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer organizer-token',
      },
      body: JSON.stringify({
        filename: 'doc.pdf',
        contentType: 'application/pdf',
        sizeBytes: 1024,
      }),
    });
    expect(badMime.status).toBe(400);

    const tooLarge = await fetch(`${baseUrl}/uploads/presign`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer organizer-token',
      },
      body: JSON.stringify({
        filename: 'big.png',
        contentType: 'image/png',
        sizeBytes: 6 * 1024 * 1024,
      }),
    });
    expect(tooLarge.status).toBe(400);
  });

  it('returns presigned upload URL and safe covers key for ORGANIZER', async () => {
    const res = await fetch(`${baseUrl}/uploads/presign`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer organizer-token',
      },
      body: JSON.stringify({
        filename: '../../etc/passwd.webp',
        contentType: 'image/webp',
        sizeBytes: 2048,
      }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      uploadUrl: string;
      publicUrl: string;
      key: string;
      expiresAt: string;
    };
    expect(body.key).toMatch(/^covers\/org-123\/[0-9a-f-]+\.webp$/);
    expect(body.uploadUrl).toContain(body.key);
    expect(body.publicUrl).toContain(body.key);
    expect(body.expiresAt).toBeTruthy();
  });
});
