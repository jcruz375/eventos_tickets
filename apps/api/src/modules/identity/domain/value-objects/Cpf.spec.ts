import { describe, expect, it } from 'vitest';
import { InvalidCpfError } from '@/modules/identity/domain/errors/InvalidCpfError.js';
import { Cpf } from '@/modules/identity/domain/value-objects/Cpf.js';

describe('Cpf', () => {
  it('accepts valid CPF with or without punctuation', () => {
    expect(Cpf.create('529.982.247-25').digits).toBe('52998224725');
    expect(Cpf.create('52998224725').digits).toBe('52998224725');
  });

  it('masks as ***.456.789-**', () => {
    expect(Cpf.create('12345678909').masked).toBe('***.456.789-**');
  });

  it('never leaks digits through toString/JSON', () => {
    const cpf = Cpf.create('12345678909');
    expect(String(cpf)).toBe('***.456.789-**');
    expect(JSON.stringify({ cpf })).not.toContain('12345678909');
  });

  it.each(['', '123', '11111111111', '00000000000', '12345678900', '52998224724', 'abcdefghijk'])(
    'rejects %j',
    (raw) => {
      expect(() => Cpf.create(raw)).toThrow(InvalidCpfError);
    },
  );
});
