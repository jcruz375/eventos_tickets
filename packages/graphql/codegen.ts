import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: '../../apps/api/src/**/presentation/graphql/*.graphql',
  documents: 'src/operations/**/*.graphql',
  generates: {
    'src/generated/graphql.generated.ts': {
      plugins: ['typescript', 'typescript-operations', 'typed-document-node'],
      config: {
        useTypeImports: true,
        scalars: {
          DateTime: 'string',
          UUID: 'string',
        },
      },
    },
    'src/generated/resolvers.generated.ts': {
      plugins: ['typescript', 'typescript-resolvers'],
      config: {
        useTypeImports: true,
        scalars: {
          DateTime: 'string',
          UUID: 'string',
        },
      },
    },
  },
};

export default config;
