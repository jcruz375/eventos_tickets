import { Writable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { createLogger } from '@/shared/infrastructure/logger/logger.js';

function captureLogs(): { lines: string[]; stream: Writable } {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk: Buffer, _encoding, callback): void {
      lines.push(chunk.toString());
      callback();
    },
  });
  return { lines, stream };
}

describe('logger LGPD redaction', () => {
  it('censors sensitive fields at root and nested level', () => {
    const { lines, stream } = captureLogs();
    const log = createLogger('info', stream);

    log.info(
      {
        password: 'hunter2hunter2',
        cpf: '12345678909',
        refreshToken: 'rt-secret',
        user: { cpf: '98765432100', accessToken: 'at-secret' },
        req: { headers: { authorization: 'Bearer abc', cookie: 'eventos_access_token=xyz' } },
      },
      'test',
    );

    const output = lines.join('');
    for (const secret of [
      'hunter2hunter2',
      '12345678909',
      'rt-secret',
      '98765432100',
      'at-secret',
      'Bearer abc',
      'eventos_access_token=xyz',
    ]) {
      expect(output).not.toContain(secret);
    }
    expect(output).toContain('[REDACTED]');
  });
});
