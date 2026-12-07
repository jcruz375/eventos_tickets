# Guia de Portfólio, Conhecimentos & LinkedIn — Plataforma de Eventos & Ingressos (`@eventos`)

> Documento de referência para apresentar este projeto no **portfólio**, **currículo**, **entrevistas técnicas** e **posts no LinkedIn**, consolidando tudo o que é utilizado na stack, os conceitos de engenharia aplicados e roteiros prontos de comunicação.

---

## 1. Elevator Pitch (Resumo Executivo do Projeto)

**Em 1 frase:**

> Plataforma completa de venda e gestão de ingressos para eventos de alta demanda, desenhada como um monólito modular em DDD com foco em **zero overselling**, **fila virtual em tempo real**, **portaria offline-first** e **observabilidade de produção**.

**As 3 Experiências + Núcleo:**

1. **Comprador (Web + Mobile):** descoberta de eventos, Sala de Espera justa (sorteio na abertura), Fila Virtual ao vivo, mapa interativo de setores/assentos com reserva de 10 min, checkout (Pix/Cartão simulado), carteira digital com **QR Code dinâmico (TOTP offline)** e **transferência nominal**.
2. **Organizador (Web):** criação de eventos/setores/assentos, virada automática de lotes (por quantidade ou data/hora), regras de limite por CPF e cota legal de meia-entrada (40%), painel de vendas ao vivo, avisos na fila, revisão de pedidos suspeitos e estorno com devolução imediata ao estoque.
3. **Portaria / Staff (Mobile):** validação de alta velocidade com feedback visual/sonoro (Verde/Vermelho/Amarelo), operação **100% offline** com base local criptografada e sincronização pós-queda com detecção de conflito de entrada duplicada.
4. **Torre de Controle (Observabilidade & Caos):** rastreamento distribuído ponta a ponta, logs centralizados com privacidade (LGPD), métricas de sistema e de negócio, alertas automáticos, injeção controlada de falhas (_Chaos Toggles_) e testes de carga sob pico.

---

## 2. Mapa Completo de Tecnologias Utilizadas

| Camada                       | Tecnologias & Ferramentas                                                                                                                                                                     | Por que está no projeto                                                                                                                                        |
| :--------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Monorepo & Build**         | `pnpm workspaces`, `Turborepo`, `TypeScript (strict)`                                                                                                                                         | Compartilhamento real de tipos (`@eventos/graphql`), tokens (`@eventos/design-tokens`) e configs entre API, Web e Mobile.                                      |
| **Backend & API**            | `Node.js`, `Express`, `GraphQL Yoga` (schema-first + SSE Subscriptions), `Envelop`, `DataLoader`, `GraphQL Codegen`, REST pontual, `Zod`                                                      | API tipada ponta a ponta, proteção contra queries abusivas (depth/complexity), fim do problema N+1 (`DataLoader`) e tempo real via SSE.                        |
| **Banco de Dados & ORM**     | `PostgreSQL`, `Drizzle ORM`                                                                                                                                                                   | Fonte da verdade com integridade transacional (`SELECT ... FOR UPDATE`, `UNIQUE` parcial, `CHECK` constraints) e entidades de domínio isoladas por _Mappers_.  |
| **Cache, Locks & Fila**      | `Redis` (`SET NX EX`, `ZSET`, `Pub/Sub`, `HASH`)                                                                                                                                              | Escudo rápido contra contenção de assentos, fila virtual ordenada, _rate limiting_, idempotência, rotação de refresh tokens e broadcast entre réplicas.        |
| **Mensageria Assíncrona**    | `RabbitMQ` (AMQP, Topic/Direct Exchanges, Delay via TTL + DLX, Dead Letter Queue)                                                                                                             | Desacoplamento entre módulos, expiração agendada de reservas (10 min), envio de e-mails, antifraude assíncrono e reprocessamento seguro.                       |
| **Segurança & Auth**         | `JWT` (Access + Refresh com rotação e detecção de reuso), `Argon2`, `AES-256-GCM`, `HMAC-SHA256`, `TOTP` (RFC 6238)                                                                           | Autenticação segura (`HttpOnly` cookie no Web, `SecureStore` no Mobile), proteção LGPD de CPF e QR Code dinâmico resistente a print de tela.                   |
| **Storage & E-mail Dev**     | `MinIO` (S3 local com URLs pré-assinadas), `Mailpit` (SMTP local)                                                                                                                             | Upload de capas de eventos simulando S3 real e inspeção visual de e-mails transacionais localmente.                                                            |
| **Frontend Web**             | `Next.js` (App Router híbrido: RSC + Client), `React`, `SCSS Modules` (BEM), `Atomic Design`, `Radix UI` (headless), `Storybook`, `TanStack Query`, `graphql-request`, `Zustand`              | SEO/performance com RSC, UI acessível e documentada, separação limpa entre _server state_ e _client state_ e mapa SVG interativo em 2 níveis.                  |
| **Mobile**                   | `React Native`, `Expo`, `Expo Router`, `StyleSheet.create`, `expo-secure-store`, `expo-sqlite` (criptografado), `expo-camera`, `expo-haptics` / `expo-audio`, `react-native-svg`              | Um único app com fluxos separados por perfil (`buyer` e `staff`), carteira offline e scanner rápido de portaria.                                               |
| **Observabilidade & Escala** | `Docker Compose` (profiles), `Nginx` (load balancer + SSE), `OpenTelemetry`, `Prometheus`, `Grafana Loki`, `Grafana Tempo`, `Grafana` (Dashboards + Alerting YAML), `Pino`, `k6`              | Simulação fiel de ambiente de produção: múltiplas réplicas _stateless_, 3 pilares de observabilidade correlacionados, Chaos Engineering e benchmarks de carga. |
| **Qualidade & CI**           | `Vitest`, `Testcontainers`, `React Testing Library`, `jest-expo`, `Playwright` (E2E), `ESLint`, `Prettier`, `Stylelint` (BEM), `Husky`, `Commitlint` (Conventional Commits), `GitHub Actions` | Pirâmide completa de testes (domínio puro → integração/concorrência real → E2E) e padronização automatizada.                                                   |

---

## 3. Conhecimentos & Conceitos de Engenharia Demonstrados

Esta seção resume os **temas de nível sênior** que o projeto comprova na prática — excelentes para destacar em entrevistas técnicas e textos no LinkedIn.

### 3.1 Arquitetura de Software & DDD

- **Monólito Modular com Bounded Contexts:** 7 domínios isolados (`identity`, `catalog`, `waiting-room`, `ticketing`, `payments`, `checkin`, `antifraud`) com fronteiras rígidas (um módulo nunca acessa tabelas ou infra de outro).
- **DDD Clássico em 4 Camadas:** separação explícita entre `domain` (100% puro, sem frameworks), `application` (Use Cases, DTOs, Ports), `infrastructure` (Drizzle, Redis, RabbitMQ) e `presentation` (GraphQL/REST/Zod).
- **Comunicação Síncrona vs. Assíncrona:** _Facades_ enxutas quando há necessidade síncrona e _Domain Events_ via Outbox + RabbitMQ como padrão para baixo acoplamento.
- **Injeção de Dependência Manual (Composition Root):** montagem explícita de dependências sem "mágica" de containers IoC, facilitando testes unitários com repositórios _in-memory_.

### 3.2 Concorrência, Consistência & Zero Overselling

- **Defesa em Profundidade (Redis + PostgreSQL):** o Redis (`SET NX EX`) rejeita disputas simultâneas em ~1ms protegendo o banco; o PostgreSQL garante a verdade absoluta com `UNIQUE` parcial em `order_items` e `SELECT ... FOR UPDATE`.
- **Prevenção de Deadlocks:** toda transação com múltiplos locks segue uma **ordem determinística** fixa (`ticket_batches` → `sectors` → `event_cpf_quotas` → `seats`).
- **Invariantes no Banco (`CHECK`):** regras críticas (ex.: `reserved_count + sold_count <= capacity` e cota de 40% de meia-entrada) protegidas também no nível relacional.
- **Idempotência de Ponta a Ponta:** uso de `Idempotency-Key` no checkout e deduplicação transacional de webhooks de pagamento assinados com HMAC.

### 3.3 Sistemas Distribuídos & Resiliência

- **Transactional Outbox Pattern:** gravação do evento de domínio na tabela `outbox_events` na mesma transação ACID do negócio, eliminando o risco de "gravou no banco mas falhou ao publicar na fila".
- **Expiração Confiável em Duas Camadas:** liberação de reservas após 10 min via fila de atraso (`RabbitMQ TTL + DLX`) somada a um _sweeper_ periódico no banco como rede de segurança.
- **Propagação de Trace Distribuído (W3C `traceparent`):** continuidade do mesmo `traceId` atravessando HTTP → Outbox → RabbitMQ → Worker → Gateway de Pagamento.
- **Tratamento de Falhas:** retries com _backoff_ exponencial e _Dead Letter Queue_ (DLQ) monitorada por alerta.

### 3.4 Tempo Real & Gestão de Picos

- **Sala de Espera Justa:** embaralhamento criptográfico (_Fisher-Yates_ com `crypto.randomBytes`) no segundo exato da abertura, neutralizando quem fica dando F5.
- **Fila Virtual + Queue Pass Token:** ordenação em `Redis ZSET`, admissão controlada por capacidade simultânea e token assinado para impedir fura-fila.
- **SSE Escalável Horizontalmente:** `Server-Sent Events` integrados ao `Redis Pub/Sub` atrás de `Nginx` (com `proxy_buffering off`), garantindo entrega em tempo real mesmo com múltiplas réplicas da API.

### 3.5 Segurança, Antifraude & Privacidade (LGPD)

- **QR Code Dinâmico Offline (TOTP):** rotação a cada 30s com tolerância de relógio (±1 step); transferir o ingresso rotaciona o segredo e incrementa `transfer_version`, invalidando prints anteriores instantaneamente.
- **LGPD na Prática:** CPF criptografado (`AES-256-GCM`) para uso autorizado, `cpfHash` (`HMAC-SHA256` com _pepper_) para unicidade/buscas/logs e `cpfMasked` para exibição, somado a `redact` automático no logger para nunca vazar segredos ou dados pessoais.
- **Rotação de Refresh Token com Detecção de Reuso:** revogação da família inteira de tokens caso um refresh token antigo seja reutilizado (mitigação contra roubo de sessão).

### 3.6 Offline-First & Engenharia de Conflitos

- **Portaria Resiliente:** download prévio para `SQLite` criptografado no celular, validação TOTP 100% sem internet e fila local de sincronização (`clientScanId` idempotente).
- **Resolução de Conflito:** em caso de entrada simultânea em dois portões offline, o primeiro timestamp vence e o segundo dispara alerta `CONFLICT_OFFLINE` em tempo real no painel do organizador e na observabilidade.

### 3.7 Observabilidade (Torre de Controle) & Chaos Engineering

- **Correlação dos 3 Pilares (Grafana LGTM):** navegar de um alerta de negócio (Prometheus) → para o trace lento de 14s (Tempo) → para os logs estruturados daquele pedido (Loki).
- **Métricas de Negócio vs. Infra:** monitorar conversão de checkout, tempo médio de fila, ingressos expirados e falhas de pagamento lado a lado com latência p95 e saturação de banco/filas.
- **Chaos Toggles & k6:** injeção controlada de latência, taxa de erro, webhook duplicado e pausa de worker para **provar** que alertas e mecanismos de resiliência realmente funcionam.

### 3.8 Arquitetura Frontend & Produto

- **Separação de Estado:** `TanStack Query` para _server state_ e `Zustand` com seletores granulares para _client state_.
- **Design System & Manutenibilidade:** `Atomic Design` + `SCSS Modules` (BEM) + `Radix UI` + `Storybook` + Design Tokens compartilhados com React Native.
- **Visão de Produto Orientada a Edge Cases:** modelagem explícita de virada automática de lote com retorno de vaga expirada, cota de meia-entrada por setor e limite de CPF incluindo ingressos recebidos por transferência.

---

## 4. Checklist de Evidências para o Portfólio

Um projeto de portfólio se destaca quando **mostra provas**, não apenas listas de tecnologias. Ao finalizar as sprints, capture e publique:

- [ ] **Diagrama de Arquitetura + Fluxo de Concorrência** (os diagramas Mermaid de `docs/architecture.md` exportados em alta qualidade).
- [ ] **Print/Resultado do `k6` (Zero Overselling):** 200 usuários simultâneos disputando a mesma cadeira `A-12` → `1 sucesso | 199 rejeições | 0 vendas duplicadas`.
- [ ] **Print do Grafana Tempo (Tracing Ponta a Ponta):** um pedido lento mostrando exatamente o tempo na fila, no estoque e os 14s simulados no gateway de pagamento.
- [ ] **Print do Grafana Loki + Alerting:** filtro de todos os eventos de um pedido via `cpfHash`/`orderId` (sem expor CPF real) + alerta disparado por >5% de falha de pagamento.
- [ ] **GIF / Vídeo curto (30–45s) da Abertura de Vendas:** Sala de Espera → sorteio → Fila Virtual andando ao vivo + aviso do organizador + reserva no mapa SVG com cronômetro.
- [ ] **GIF / Vídeo curto (30–45s) da Portaria Offline:** celular em modo avião validando QR dinâmico (Verde, Amarelo e Vermelho) e sincronizando ao reconectar.

---

## 5. Modelos de Posts para o LinkedIn

> **Dica:** Em vez de fazer 1 post gigante com tudo, você pode publicar uma **série de 3 posts** (1 por semana). Isso multiplica alcance, gera discussões técnicas reais nos comentários e posiciona você tanto em **Arquitetura/Escala** quanto em **Produto**.

---

### Modelo 1 — Post de Apresentação Geral (Portfólio / Visão Completa)

**Gancho:**

> Como evitar vender a mesma cadeira duas vezes quando 1.000 pessoas clicam em "Comprar" no mesmo segundo — e ainda garantir que a portaria do show funcione se a internet do estádio cair?

**Corpo:**

> Nos últimos tempos, decidi construir um projeto de portfólio fugindo do CRUD tradicional e atacando um problema clássico de engenharia de alta concorrência: uma **Plataforma de Eventos & Ingressos** ponta a ponta.
>
> Dividi o produto em **3 experiências conectadas ao mesmo núcleo**:
> 1️⃣ **Comprador (Web + Mobile):** Sala de Espera com sorteio justo, Fila Virtual em tempo real, mapa de assentos com reserva de 10 min, QR Code dinâmico (TOTP) e transferência nominal.
> 2️⃣ **Organizador (Web):** gestão de setores/assentos, virada automática de lotes (por quantidade ou data), limite por CPF, cota de 40% de meia-entrada e dashboard ao vivo.
> 3️⃣ **Portaria / Staff (Mobile):** scanner de alta velocidade **offline-first** (SQLite criptografado) com sincronização pós-queda e alerta de conflito.
>
> **Por baixo dos panos (o que mais me desafiou):**
> • **Monólito Modular em DDD** (7 Bounded Contexts) com Node.js, TypeScript strict, GraphQL Yoga (SSE) e PostgreSQL + Drizzle.
> • **Zero Overselling:** Redis (`SET NX EX`) como escudo rápido + PostgreSQL (`UNIQUE` parcial e `SELECT FOR UPDATE` com ordem determinística de locks).
> • **Consistência Assíncrona:** Transactional Outbox + RabbitMQ (Delay TTL + DLQ) para expirar carrinhos abandonados e devolver assentos ao estoque.
> • **Torre de Controle Local:** OpenTelemetry + Grafana LGTM (Prometheus, Loki com LGPD, Tempo) + Nginx + testes de carga com k6 e Chaos Toggles.
>
> 🔗 Repositório e documentação completa: [LINK]
>
> Se você já trabalhou com sistemas de alta contenção (ticketing, e-commerce ou fintech), qual parte costuma quebrar primeiro na sua experiência: o estoque, a fila ou o gateway de pagamento?

---

### Modelo 2 — Deep Dive Técnico (Zero Overselling & Concorrência)

**Gancho:**

> "Coloquei um `if (assento.livre)` antes do `INSERT` e funcionou nos meus testes."
> Em sistemas de alta concorrência, é exatamente aí que nasce o overselling.

**Corpo:**

> No meu projeto de plataforma de ingressos, um dos principais objetivos era provar **zero overselling** sob pico de abertura — inclusive com limite por CPF e cota legal de 40% de meia-entrada.
>
> A solução que implementei combina **4 camadas de proteção**:
> 1️⃣ **Escudo rápido no Redis (`SET NX EX`):** se 200 pessoas clicam na cadeira A-12 ao mesmo tempo, 199 são rejeitadas em ~1ms sem nem pressionar o banco.
> 2️⃣ **Fonte da verdade no PostgreSQL:** `SELECT ... FOR UPDATE` + índice `UNIQUE` parcial para assentos ativos e constraints `CHECK` nas cotas de lote e meia-entrada.
> 3️⃣ **Ordem determinística de locks:** toda transação trava recursos sempre na mesma sequência (`lote → setor → cota CPF → assentos`) para evitar deadlocks sob carga.
> 4️⃣ **Devolução garantida após 10 min:** Transactional Outbox + fila de atraso no RabbitMQ (TTL + DLX) + um _sweeper_ de backup no banco, garantindo que nenhum carrinho abandonado prenda estoque para sempre.
>
> Para não ficar só na teoria, rodei um teste no **k6** disparando 200 tentativas simultâneas no mesmo assento: **1 reserva aprovada, 199 rejeitadas e 0 vendas duplicadas**.
>
> 📸 [Anexar print do resultado do k6 ou do diagrama de sequência]
>
> Como você costuma lidar com contenção de estoque nos seus projetos: lock otimista, lock pessimista ou fila sequencial?

---

### Modelo 3 — Deep Dive de Produto & Operação (Portaria Offline + Torre de Controle)

**Gancho:**

> Em um grande show, o sistema não quebra só na abertura de vendas — ele também quebra na portaria quando o 4G do estádio cai.

**Corpo:**

> Ao desenhar a plataforma de ingressos do meu portfólio, quis fechar dois pontos que quase nunca aparecem em projetos de estudo: **operação offline na portaria** e **observabilidade de produção**.
>
> 🎟️ **No Mobile (Comprador + Portaria):**
> • O ingresso usa **QR Code dinâmico (TOTP)** que muda a cada 30s — funcionando offline e inutilizando prints de tela.
> • Ao transferir o ingresso para um amigo, o segredo é rotacionado e a versão anterior morre na hora.
> • O app da Portaria baixa uma base criptografada antes do evento, valida em modo avião com retorno instantâneo (Verde/Vermelho/Amarelo) e sincroniza quando o sinal volta — disparando alerta se o mesmo ingresso entrou em dois portões offline.
>
> 📡 **Na Torre de Controle (Observabilidade + Caos):**
> • Propagação de `traceparent` do HTTP até os workers do RabbitMQ via Outbox: se um pagamento demorar 14s (simulado via _Chaos Toggle_), enxergo o gargalo exato em um único trace no **Grafana Tempo**.
> • Logs unificados no **Loki** com proteção **LGPD** (CPF nunca vai em texto puro — apenas hash HMAC + máscara).
> • Alertas automáticos para >5% de falha de pagamento ou fila virtual parada há mais de 30s.
>
> 📸 [Anexar GIF da portaria offline ou print do trace no Grafana Tempo]
>
> Código e arquitetura detalhada no link dos comentários!

---

## 6. Bullets Prontos para Currículo / LinkedIn (Seção Projetos)

- Projetei e desenvolvi uma **plataforma full-stack de eventos e ingressos (Web + Mobile)** em monorepo (`Turborepo` + `pnpm`) com **Monólito Modular em DDD** (7 Bounded Contexts), `Node.js`, `TypeScript`, `GraphQL Yoga` (SSE), `Next.js` e `Expo`.
- Garanti **zero overselling** sob alta concorrência combinando locks distribuídos (`Redis SET NX EX`), transações pessimistas com ordem determinística de locks e índices parciais no `PostgreSQL`, validados com testes de carga em `k6`.
- Implementei **Sala de Espera justa + Fila Virtual em tempo real** (`Redis ZSET` + `Pub/Sub` + `SSE` atrás de `Nginx`) e fluxo assíncrono confiável com **Transactional Outbox** e `RabbitMQ` (Delay TTL + DLQ).
- Desenvolvi carteira mobile com **QR Code dinâmico TOTP** e aplicativo de portaria **offline-first** (`SQLite` criptografado) com detecção de conflitos pós-sincronização.
- Estruturei stack completa de **observabilidade e Chaos Engineering** com `OpenTelemetry`, `Grafana LGTM` (Prometheus, Loki com mascaramento/hash LGPD, Tempo) e alertas automatizados.

---

## 7. Perguntas de Entrevista que Este Projeto Responde Muito Bem

1. _"Como você evita race condition / venda duplicada em um sistema distribuído?"_ → Defesa em profundidade (Redis + Postgres `FOR UPDATE` + `UNIQUE` parcial + ordem de locks).
2. _"Como garantir que um evento seja publicado no broker se o banco commitar e o processo cair logo depois?"_ → Transactional Outbox Pattern + Relay idempotente.
3. _"Como escalar conexões em tempo real (SSE/WebSocket) quando a API tem mais de uma réplica?"_ → `Redis Pub/Sub` distribuindo eventos entre réplicas _stateless_ atrás de `Nginx` sem buffering.
4. _"Como rastrear um bug que começa numa requisição HTTP e termina num worker assíncrono?"_ → Propagação de contexto W3C (`traceparent`) gravado no Outbox e injetado nos headers do RabbitMQ até o Grafana Tempo.
5. _"Como lidar com LGPD em logs quando o suporte precisa investigar o histórico de um CPF?"_ → `cpfHash` (HMAC-SHA256 com _pepper_) + `cpfMasked` + `redact` no Pino, sem nunca logar PII em texto puro.
6. _"Como funciona validação de ingresso sem internet sem abrir brecha para print de tela?"_ → TOTP offline (RFC 6238) com segredo sincronizado previamente em SQLite criptografado + política de resolução de conflito no sync.
