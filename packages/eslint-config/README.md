# `@eventos/eslint-config`

Configurações **ESLint 9 (flat config)** compartilhadas pelo monorepo.

## Presets Exportados

- `@eventos/eslint-config/base` — `no-explicit-any: error`, `explicit-function-return-type: error`, `consistent-type-imports`, proibição de imports relativos longos (`../../../`).
- `@eventos/eslint-config/api` — estende `base` com globals Node e **fronteiras DDD** (proíbe libs de infra em `domain/` e imports cruzados de `infrastructure/` entre módulos).
- `@eventos/eslint-config/web` — estende `base` com globals Browser/Node e `eslint-plugin-storybook`.
- `@eventos/eslint-config/mobile` — estende `base` com globals Browser/Node.
