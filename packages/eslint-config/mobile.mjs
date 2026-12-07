import globals from 'globals';
import tseslint from 'typescript-eslint';
import baseConfig from './base.mjs';

export default tseslint.config(
  ...baseConfig,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
);
