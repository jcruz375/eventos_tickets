---
name: frontend-react-bem
description: >-
  Guides web frontend development in apps/web using Next.js App Router (RSC +
  Client Components), TypeScript strict, Atomic Design, SCSS Modules with BEM
  and createBem helper, Radix UI headless primitives, Storybook, Zustand
  (SCREAMING_SNAKE_CASE), and TanStack Query with graphql-request. Use this
  skill when creating or editing web pages, UI components, styles, stories,
  design tokens, stores, query hooks, or the 2-level SVG seat map.
---

# Frontend Web — Next.js, Atomic Design, BEM & Estado (`apps/web`)

## Next.js App Router (Híbrido)
- Todo componente em `src/app/` é **Server Component (RSC)** por padrão (ótimo para SEO e zero JS extra no browser).
- Adicionar `'use client'` **apenas** nas folhas/ilhas interativas (estado local, eventos, Zustand, TanStack Query client, SSE, Radix interativo).
- **Route Groups:**
  - `src/app/(buyer)/` — descoberta (SSR), evento, sala de espera/fila, mapa de assentos, checkout, carteira, transferências.
  - `src/app/(organizer)/` — painel protegido (`role === 'ORGANIZER'`), eventos/setores/lotes, mapa configurável, dashboard ao vivo (SSE), avisos da fila, pedidos suspeitos e estornos.

## Atomic Design & Estrutura de Pasta

Níveis em `src/components/`: `atoms/`, `molecules/`, `organisms/`, `templates/`.
- `atoms`: prefixo **`Base*`** (`BaseButton`, `BaseInput`, `BaseBadge`). HTML nativo semântico.
- Layout único: prefixo **`The*`** (`TheHeader`, `TheSidebar`).
- Componentes complexos (`Dialog`, `Select`, `DropdownMenu`, `Tabs`, `Tooltip`, `Toast`): usar **Radix UI Primitives (headless, zero CSS)** estilizados 100% com **SCSS Modules BEM**.

```text
src/components/atoms/BaseButton/
├── BaseButton.tsx           # Componente enxuto (apresentação + delegação)
├── BaseButton.module.scss   # BEM + tokens (@eventos/design-tokens)
├── BaseButton.stories.tsx   # Storybook (autodocs + variantes)
├── BaseButton.spec.tsx      # Vitest + React Testing Library
├── props.ts                 # export interface IBaseButtonProps
├── constants.ts             # Constantes/enums (quando aplicável)
└── index.ts                 # Barrel APENAS deste componente
```

> **Regra crítica do Next.js:** **proibido** criar mega-barrel por camada (`src/components/atoms/index.ts`). Importe sempre do componente: `import { BaseButton } from '@/components/atoms/BaseButton'`.

## Ordem fixa dentro do componente React

1. `imports` (`import type` separado para tipos)
2. Assinatura do componente com *destructuring* e *default props*
3. Stores Zustand (via **selectors granulares**) / hooks TanStack Query / custom hooks
4. `useState` / `useRef`
5. Valores derivados (`bem`, classes computadas, `useMemo`)
6. Handlers (`handle*`)
7. `useEffect` (quando estritamente necessário)
8. `return (JSX)` — **ZERO lógica/expressões complexas inline no JSX** (sem ternários aninhados, sem `.filter().map()` inline, sem concatenação de classes).

## CSS — SCSS Modules + BEM + `createBem`

- O bloco BEM é o nome do componente em `kebab-case` (`BaseButton` → `.base-button`).
- **Aninhamento SCSS permitido apenas para `&__elemento` e `&--modificador`.**
- **Proibido** cores, espaçamentos, raios ou fontes hardcoded — usar sempre tokens CSS/SCSS de `@eventos/design-tokens` (`var(--color-primary)`, etc.).

### Exemplo de referência

`src/components/atoms/BaseButton/props.ts`
```ts
import type { MouseEvent } from 'react';

export type TBaseButtonVariant = 'primary' | 'secondary' | 'danger';

export interface IBaseButtonProps {
  label: string;
  variant?: TBaseButtonVariant;
  isDisabled?: boolean;
  isLoading?: boolean;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
}
```

`src/components/atoms/BaseButton/BaseButton.module.scss`
```scss
.base-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-2);
  padding: var(--spacing-3) var(--spacing-5);
  border-radius: var(--radius-md);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;

  &__label {
    font-size: var(--font-size-sm);
  }

  &--primary {
    background-color: var(--color-brand-primary);
    color: var(--color-text-inverse);
  }

  &--secondary {
    background-color: var(--color-surface-muted);
    color: var(--color-text-primary);
  }

  &--danger {
    background-color: var(--color-feedback-danger);
    color: var(--color-text-inverse);
  }

  &--disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}
```

`src/components/atoms/BaseButton/BaseButton.tsx`
```tsx
'use client';

import type { MouseEvent, ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import styles from './BaseButton.module.scss';
import type { IBaseButtonProps } from './props';

const bem = createBem(styles, 'base-button');

export function BaseButton({
  label,
  variant = 'primary',
  isDisabled = false,
  isLoading = false,
  onClick,
}: IBaseButtonProps): ReactElement {
  const isInteractiveDisabled: boolean = isDisabled || isLoading;
  const buttonClassName: string = bem.block({
    [variant]: true,
    disabled: isInteractiveDisabled,
  });
  const labelClassName: string = bem.element('label');
  const displayLabel: string = isLoading ? 'Carregando...' : label;

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    if (isInteractiveDisabled) {
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      type="button"
      className={buttonClassName}
      disabled={isInteractiveDisabled}
      aria-busy={isLoading}
      onClick={handleClick}
    >
      <span className={labelClassName}>{displayLabel}</span>
    </button>
  );
}
```

## Estado: Zustand (Client) vs TanStack Query (Server)

- Componentes **nunca** chamam `fetch` ou `graphql-request` diretamente.
- **Zustand (`src/stores/<dominio>/index.ts` + `types.ts`):** apenas *client state* (assentos selecionados antes do lock, filtros, drawers/modais, portão/preferências).
  - **Tudo em `SNAKE_CASE` maiúsculo** (`SELECTED_SEAT_IDS`, `IS_DRAWER_OPEN`, `TOGGLE_SEAT`, `CLEAR_SELECTION`).
  - Sempre consumir com **selector granular** (`const isOpen = useCartStore((s) => s.IS_DRAWER_OPEN);`) para evitar re-renders desnecessários (padrão BLoC).
  - Nunca vazar estado Zustand global entre requisições no SSR; usar apenas em Client Components (ou `createStore` + Context quando precisar de escopo por subárvore).
- **TanStack Query (`src/hooks/queries/`):** todo *server state* (queries e mutations usando `@eventos/graphql`). Hooks em **`camelCase`** (`useEventDetailQuery`, `useReserveSeatsMutation`). Em páginas SSR, usar `prefetchQuery` + `HydrationBoundary`.

```ts
// src/stores/cart/types.ts
export interface ICartStoreState {
  SELECTED_SEAT_IDS: string[];
  IS_SUMMARY_OPEN: boolean;
  TOGGLE_SEAT: (seatId: string) => void;
  CLEAR_SELECTION: () => void;
}
```

```ts
// src/stores/cart/index.ts
import { create } from 'zustand';
import type { ICartStoreState } from './types';

export const useCartStore = create<ICartStoreState>((set) => ({
  SELECTED_SEAT_IDS: [],
  IS_SUMMARY_OPEN: false,

  TOGGLE_SEAT: (seatId: string): void => {
    set((state) => {
      const hasSeat: boolean = state.SELECTED_SEAT_IDS.includes(seatId);
      const nextIds: string[] = hasSeat
        ? state.SELECTED_SEAT_IDS.filter((id) => id !== seatId)
        : [...state.SELECTED_SEAT_IDS, seatId];
      return { SELECTED_SEAT_IDS: nextIds };
    });
  },

  CLEAR_SELECTION: (): void => {
    set({ SELECTED_SEAT_IDS: [], IS_SUMMARY_OPEN: false });
  },
}));
```

## Mapa de Assentos em 2 Níveis
1. **Nível 1 — Visão de setores (SVG):** renderiza `svg_shape_json` dos setores com cor por disponibilidade (`available`, `low`, `sold-out`), zoom/pan e seleção acessível via teclado (`role="button"`, `tabIndex`, `aria-label`).
2. **Nível 2 — Grade de assentos:** renderiza `grid_config_json` (fileiras `A–Z`, colunas `1–N`, corredores/bloqueados) com status ao vivo (`AVAILABLE`, `RESERVED`, `SELECTED_BY_ME`, `SOLD`, `BLOCKED`) alimentado via SSE (`pubsub:seats:{eventId}:{sectorId}`).

## Verificação
- Todo componente novo em `src/components/` deve ter `*.stories.tsx` e `*.spec.tsx`.
- Rodar:
  - `pnpm --filter @eventos/web typecheck`
  - `pnpm --filter @eventos/web lint`
  - `pnpm --filter @eventos/web lint:styles` (Stylelint BEM)
  - `pnpm --filter @eventos/web test`
  - `pnpm --filter @eventos/web build-storybook` (quando alterar componentes/tokens)
