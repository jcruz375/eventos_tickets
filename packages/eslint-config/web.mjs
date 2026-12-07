import globals from 'globals';
import storybook from 'eslint-plugin-storybook';
import tseslint from 'typescript-eslint';
import baseConfig from './base.mjs';

export default tseslint.config(
  {
    ignores: ['next-env.d.ts'],
  },
  ...baseConfig,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
  ...storybook.configs['flat/recommended'],
);
