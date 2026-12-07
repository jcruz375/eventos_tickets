---
name: mobile-expo
description: >-
  Guides React Native development in apps/mobile using Expo, Expo Router,
  TypeScript strict, Atomic Design, StyleSheet.create with shared
  @eventos/design-tokens, expo-secure-store JWT auth, offline dynamic TOTP QR
  wallet, and offline-first staff gate scanner backed by encrypted SQLite. Use
  this skill when working inside apps/mobile.
---

# Mobile — Expo, Carteira TOTP & Portaria Offline-First (`apps/mobile`)

## Estrutura & Route Groups (1 app, 2 experiências por perfil)
- `app/(auth)/` — login e cadastro.
- `app/(buyer)/` — descoberta, fila virtual (SSE), mapa (`react-native-svg`) / reserva / checkout, **carteira digital (QR TOTP)**, transferência nominal.
- `app/(staff)/` — seleção de evento e portão, download/status da base offline, **scanner de alta velocidade**, fila de sync e alertas de conflito.
- Proteção de rota no `_layout.tsx` redirecionando conforme `user.role` (`BUYER` vs `STAFF`).

## Componentes & Estilo
- **Atomic Design** (`src/components/atoms|molecules|organisms|templates`) com `Base*` e `The*`.
- **Storybook fica somente no Web** (não criar `*.stories.tsx` no mobile).
- Estrutura por componente: `BaseButton.tsx`, `styles.ts` (`StyleSheet.create`), `props.ts` (`IBaseButtonProps`), `BaseButton.spec.tsx`, `index.ts` (barrel apenas do componente).
- **Sem valores hardcoded:** consumir cores, espaçamentos, tipografia e raios de `@eventos/design-tokens`.
- Mesmas convenções do Web: ordem fixa no componente, **zero lógica complexa inline no JSX**, Zustand em **`SNAKE_CASE` maiúsculo** (com selectors granulares) e TanStack Query em **`camelCase`**.

## Monorepo pnpm + Metro
- Configurar `metro.config.js` com `watchFolders` incluindo a raiz do monorepo e resolução de `node_modules` para importar `@eventos/design-tokens` e `@eventos/graphql` sem duplicar React/React Native.

## Autenticação (`expo-secure-store`)
- Salvar `accessToken` e `refreshToken` exclusivamente no **`expo-secure-store`** (nunca em `AsyncStorage`).
- Enviar `Authorization: Bearer <accessToken>` em todas as requests GraphQL e SSE.
- Implementar **mutex de refresh** no client: se 3 queries retornarem `UNAUTHENTICATED` juntas, disparar apenas **1** rotação de refresh token (crucial porque o backend revoga a família inteira se detectar reuso!).

## Carteira Digital — QR Code Dinâmico TOTP (Offline)
- Cada ingresso salvo localmente guarda `totpSecret` criptografado (chave no `expo-secure-store`) e `transferVersion`.
- Payload do QR:
  ```text
  <ticketId>:<transferVersion>:<totpCode>
  ```
- **Algoritmo:** TOTP (RFC 6238 / HMAC-SHA256), período de **30 segundos**, 8 dígitos.
- Funciona **100% offline** na carteira do comprador. Exibir barra/contador visual dos segundos restantes até a próxima rotação.
- Ao abrir a carteira com internet, sincronizar status (se o ingresso foi transferido ou estornado, remover/marcar imediatamente).
- **Transferência nominal:** validar CPF/e-mail na UI, exibir aviso de irreversibilidade e informar `transfer_cutoff_hours` caso o evento já esteja travado.

## Portaria / Staff — Modo Offline-First

### 1. Download prévio (`downloadEventCheckinBundle`)
- Baixa ingressos válidos do evento: `ticketId`, `ownerName`, `sectorId`, `sectorName`, `pricingTier`, `status`, `transferVersion`, `totpSecret`, `checkedInAt`, `checkedInGate`.
- Armazenar em **`expo-sqlite`** com campos sensíveis (`totpSecret`, `ownerName`) criptografados em **AES-256-GCM** usando chave mestra gerada e mantida no `expo-secure-store`.
- Exibir claramente na tela do staff: *última sincronização*, *total de ingressos baixados*, *status online/offline* e *quantidade pendente na fila de sync*.

### 2. Validação na câmera (alta velocidade)
Ordem exata de checagem (100% local quando offline; se online, valida local para resposta instantânea + envia em background):
1. Parse do payload `ticketId:transferVersion:totpCode` → formato inválido = **Vermelho** (`INVALID_QR`).
2. Buscar `ticketId` no SQLite → ausente ou `CANCELLED` = **Vermelho** (`INVALID_QR` / estornado).
3. Comparar `transferVersion` → versão diferente = **Vermelho** (`QR transferido/invalidado`).
4. Validar TOTP nas janelas **`step - 1`, `step`, `step + 1`** (±30s de tolerância para diferença de relógio) → inválido = **Vermelho** (`QR expirado — tente novamente`).
5. Comparar `sectorId` com o portão configurado no aparelho → diferente = **Amarelo** (`WRONG_SECTOR` + nome do setor correto; **não** marcar como usado!).
6. Checar `status === 'CHECKED_IN'` → já usado = **Vermelho** (`ALREADY_USED` + horário e portão, ex.: `19h42 no Portão B`).
7. Liberado → marcar `CHECKED_IN` no SQLite, gravar registro em `pending_sync` com **`clientScanId` (UUID v4)** e exibir **Verde** (+ nome do titular, setor e tipo inteira/meia).

- **Debounce de câmera:** evitar reler o mesmo QR 5 vezes no mesmo segundo (ex.: cooldown de 2s ou botão/reset rápido).
- **Feedback sensorial obrigatório:** cor em tela cheia + som distinto (`expo-audio`) + vibração (`expo-haptics`) para Verde, Amarelo e Vermelho.

### 3. Sincronização & Conflitos
- Quando online: enviar `syncOfflineCheckins(batch)` a cada ~10s (ou imediatamente ao detectar reconexão de rede) + baixar **delta incremental** de check-ins de outros portões e cancelamentos (`sinceCursor`).
- `clientScanId` garante idempotência se o app reenviar o mesmo lote.
- Se a API devolver `CONFLICT_OFFLINE` (o ingresso já havia entrado em outro portão enquanto ambos estavam offline), destacar em **painel de alertas do staff** (e o servidor dispara alerta ao vivo ao organizador).

## Verificação
- Testar geração e validação TOTP com *clock skew* (`-30s`, `0s`, `+30s`, e rejeição em `±60s`).
- Testar idempotência do `pending_sync` e fluxo de `WRONG_SECTOR` / `ALREADY_USED` / `CONFLICT_OFFLINE`.
- Rodar:
  - `pnpm --filter @eventos/mobile typecheck`
  - `pnpm --filter @eventos/mobile lint`
  - `pnpm --filter @eventos/mobile test` (`jest-expo`)
