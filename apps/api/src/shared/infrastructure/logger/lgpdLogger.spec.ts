import { Writable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { createLgpdLogger, hashCpf, maskCpf } from '@/shared/infrastructure/logger/lgpdLogger.js';

describe('lgpdLogger', () => {
  it('redacts sensitive fields and never leaks plaintext cpf', () => {
    const chunks: string[] = [];
    const stream = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(chunk.toString());
        callback();
      },
    });

    const logger = createLgpdLogger(stream);
    logger.info(
      {
        cpf: '12345678901',
        password: 'secret',
        cpfHash: hashCpf('123.456.789-01', 'pepper'),
        cpfMasked: maskCpf('12345678901'),
      },
      'user action',
    );

    const output = chunks.join('');
    expect(output).not.toContain('12345678901');
    expect(output).not.toContain('secret');
    expect(output).toContain('[REDACTED]');
    expect(output).toContain('***.456.789-**');
  });
});
