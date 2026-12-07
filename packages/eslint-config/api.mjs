import globals from 'globals';
import tseslint from 'typescript-eslint';
import baseConfig from './base.mjs';

export default tseslint.config(
  ...baseConfig,
  {
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
  {
    files: ['src/modules/*/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['../../../*'],
              message: "Proibido import relativo longo (../../../). Use o alias '@/'.",
            },
          ],
          paths: [
            { name: 'express', message: 'domain/ não pode importar express.' },
            { name: 'graphql-yoga', message: 'domain/ não pode importar graphql-yoga.' },
            { name: 'drizzle-orm', message: 'domain/ não pode importar drizzle-orm.' },
            { name: 'ioredis', message: 'domain/ não pode importar ioredis.' },
            { name: 'amqplib', message: 'domain/ não pode importar amqplib.' },
            { name: 'zod', message: 'domain/ não pode importar zod.' },
            { name: 'pino', message: 'domain/ não pode importar pino.' },
            { name: 'pg', message: 'domain/ não pode importar pg.' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/modules/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['../../../*'],
              message: "Proibido import relativo longo (../../../). Use o alias '@/'.",
            },
            {
              group: ['@/modules/*/infrastructure/*'],
              message: 'Proibido importar infrastructure/ de outro módulo. Use Facade/Port.',
            },
          ],
        },
      ],
    },
  },
);
