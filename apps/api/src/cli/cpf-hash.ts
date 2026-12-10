import { hashCpf, maskCpf } from '@/shared/infrastructure/logger/lgpdLogger.js';

const cpf = process.argv[2];
if (!cpf) {
  console.error('Usage: pnpm --filter @eventos/api cpf:hash <cpf>');
  process.exit(1);
}

const pepper = process.env.CPF_HASH_PEPPER ?? 'dev-cpf-pepper-change-in-production';
console.log(
  JSON.stringify(
    {
      cpfMasked: maskCpf(cpf),
      cpfHash: hashCpf(cpf, pepper),
    },
    null,
    2,
  ),
);
