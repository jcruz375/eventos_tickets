# Plano de Produto em Sprints — Plataforma de Eventos & Ingressos

> **Natureza do Documento:** Backlog de Produto, Regras de Negócio, Critérios de Aceite (BDD) e Matriz de Casos de Borda (numerado de 0 a 6 por temas de produto).  
> **Nota de Alinhamento:** Para execução técnica passo a passo por sprint (numerada de 0 a 8, com tarefas por app/pacote e skills), utilize o backlog oficial em [`docs/sprints.md`](../sprints.md).  
> **Calibração de Escopo:** Projeto local para **portfólio**. Os critérios objetivos foram intencionalmente calibrados para demonstrar domínio de produto, concorrência e operação crítica **sem exigir garantias de produção 24/7, integrações fiscais/bancárias reais ou eficácia absoluta de 100%**.

---

## 1. Visão do Produto & Personas

O produto conecta **três experiências distintas** — **Comprador** (Web + Mobile), **Organizador** (Painel Web) e **Portaria / Staff** (App Mobile) — a um núcleo central responsável por estoque em tempo real, fila virtual, antifraude e torre de controle operacional.

| Persona                                        | Papel no Ecossistema                                                                                            | Dor Principal que Resolvemos                                                                                                                                 |
| :--------------------------------------------- | :-------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Comprador**                                  | Busca eventos, enfrenta aberturas concorridas, compra, transfere e apresenta o ingresso na entrada.             | Medo de perder o ingresso no meio da compra, injustiça na fila ("quem dá F5 ganha") e golpe de ingresso duplicado/print falso.                               |
| **Organizador**                                | Configura setores, lotes, cotas legais, acompanha a abertura ao vivo e trata exceções/estornos.                 | Perda de controle na virada de lote, risco de venda acima da capacidade (overselling), falta de visibilidade do funil em tempo real e exposição a cambistas. |
| **Staff de Portaria**                          | Valida ingressos na entrada do evento sob pressão de fila física e internet instável.                           | Fila parada no portão quando o 4G/Wi-Fi cai e dificuldade de identificar rapidamente ingresso já usado ou de outro setor.                                    |
| **Operador de Plataforma (Torre de Controle)** | Monitora a saúde do negócio durante picos e diagnostica incidentes (ex.: lentidão no checkout ou fila travada). | Descobrir problemas apenas quando o usuário reclama, sem rastreabilidade de onde um pedido travou.                                                           |

---

## 2. Calibração de Escopo (Produção Real vs. Portfólio Local)

Para combater _scope creep_ e manter as entregas viáveis em ambiente local, assumimos explicitamente as simplificações abaixo:

| Dimensão                      | Em Produção Real                                                                                     | Calibração neste Projeto (Portfólio)                                                                                                                                          |
| :---------------------------- | :--------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pagamentos & Financeiro**   | Adquirente real, conciliação bancária, split de repasse, nota fiscal e disputa formal de chargeback. | **Simulador de pagamento** (Pix e Cartão) com cenários de aprovação, recusa, lentidão e envio duplicado de confirmação. Sem repasse bancário ou fiscal.                       |
| **SLA & Disponibilidade**     | 99,95%+ com multi-região, failover automático e suporte a centenas de milhares de acessos.           | **Demonstração local sob carga simulada** (dezenas/centenas de usuários virtuais), provando o comportamento correto das travas e da fila.                                     |
| **Antifraude**                | Modelos estatísticos/ML, bureau de crédito, biometria e análise manual em mesa de risco.             | **Regras determinísticas simples** (ex.: rajada de recusas, excesso de transferências, tentativa de furar limite por CPF) que sinalizam o pedido para revisão do organizador. |
| **Política de Cancelamento**  | Regras jurídicas completas (CDC 7 dias, parcial vs. total, estorno em fatura).                       | **Cancelamento/estorno total do pedido** acionado pelo organizador, com devolução imediata do estoque.                                                                        |
| **Validação de Meia-Entrada** | Integração com validação documental (CIE/DNE) na compra e na portaria.                               | **Controle quantitativo da cota legal (padrão 40% por setor)** na compra e indicação visual do tipo de ingresso na portaria.                                                  |
| **Portaria Offline**          | Sincronização complexa entre dezenas de portões com reconciliação avançada.                          | **Download prévio + validação 100% offline + sincronização posterior**, detectando e alertando conflito quando o mesmo ingresso entra em dois portões distintos.              |

---

## 3. Mapa de Sprints (Visão Executiva)

| Sprint       | Tema Central                                 | Entregável Demonstrável (Valor de Negócio)                                                                                                                                |
| :----------- | :------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Sprint 0** | Fundação & Ambiente Local                    | Ambiente local containerizado (Docker) rodando com um comando e esqueletos das 3 experiências (Web, Mobile e Núcleo Central) prontos para receber as entregas de negócio. |
| **Sprint 1** | Identidade, Catálogo & Lotes                 | Organizador cria evento com setores, assentos e lotes automáticos; Comprador descobre eventos e visualiza disponibilidade.                                                |
| **Sprint 2** | Estoque Seguro, Reserva & Checkout           | Comprador reserva com cronômetro de 10 min (respeitando meia-entrada e limite por CPF), paga via simulador e recebe o ingresso; reservas abandonadas voltam ao estoque.   |
| **Sprint 3** | Sala de Espera, Fila Virtual & Tempo Real    | Abertura justa por sorteio, fila virtual ao vivo com ETA e avisos, mapa de assentos atualizado em tempo real e painel ao vivo do organizador.                             |
| **Sprint 4** | Carteira Mobile, QR Dinâmico & Transferência | Ingresso seguro no celular com código rotativo offline e transferência nominal com invalidação imediata do código anterior.                                               |
| **Sprint 5** | Portaria / Staff (Online & Offline-First)    | Validação ultrarrápida na portaria (Verde/Vermelho/Amarelo) mesmo sem internet, com sincronização posterior e alerta de entrada duplicada.                                |
| **Sprint 6** | Antifraude, Estornos & Torre de Controle     | Pedidos suspeitos sinalizados, estorno manual com retorno ao estoque, rastreamento de ponta a ponta, busca de eventos com privacidade e simulação de crise com alertas.   |

---

## 4. Detalhamento das Sprints

---

### Sprint 0 — Fundação do Ambiente Local & Base das Aplicações (Enabler)

#### Contexto & Objetivo de Negócio

Como o repositório hoje ainda não possui nenhuma aplicação inicializada nem serviços locais configurados, iniciar direto pela Sprint 1 travaria o fluxo de entregas. O objetivo desta sprint habilitadora é deixar o **chão de fábrica local pronto**: subir os serviços de apoio via Docker em poucos segundos, garantir que as três frentes de experiência (Web, Mobile e Núcleo Central) iniciem sem erro e estabelecer a padronização mínima para que as próximas sprints foquem 100% em valor de produto.

#### Atores Envolvidos

- **Time de Produto / Engenharia (Desenvolvedor do Portfólio)** — precisa de um ambiente local previsível, leve e reproduzível para desenvolver e demonstrar o produto.

#### User Stories (Enablers)

1. **US0.1 — Ambiente Local Containerizado (Docker):** Como desenvolvedor do portfólio, quero subir os serviços locais essenciais via Docker com perfis separados (núcleo diário vs. observabilidade/escala), para não sobrecarregar minha máquina durante o desenvolvimento comum e ativar a Torre de Controle apenas quando precisar.
2. **US0.2 — Inicialização das Aplicações Base:** Como desenvolvedor do portfólio, quero ter os projetos iniciais do Núcleo Central, do Painel/Loja Web e do App Mobile rodando localmente e se comunicando com uma verificação básica de saúde ("Sistema Online"), para validar a conectividade antes de construir qualquer regra de negócio.
3. **US0.3 — Base Visual e Padrões de Qualidade:** Como desenvolvedor do portfólio, quero contar com a identidade visual base compartilhada (cores, tipografia, espaçamentos) e validações automáticas mínimas de formatação/padronização, para evitar retrabalho visual e manter consistência entre Web e Mobile.

#### Regras Operacionais da Fundação

- **RF01 — Perfis Modulares no Docker:** O ambiente local deve separar, no mínimo, o perfil **essencial** (usado no dia a dia a partir da Sprint 1) dos perfis mais pesados de **observabilidade** e **simulação de carga** (acionados sob demanda).
- **RF02 — Zero Feature de Negócio na Sprint 0:** Não implementar telas de evento, login ou reserva nesta sprint; o foco é exclusivamente infraestrutura local, esqueletos executáveis e verificação de saúde.
- **RF03 — Reprodutibilidade em Máquina Limpa:** Qualquer pessoa (ou avaliador de portfólio) deve conseguir subir o ambiente local seguindo um passo a passo curto documentado, sem depender de configurações manuais ocultas.

#### Critérios de Aceite (BDD)

- **Cenário 1 — Subida dos serviços essenciais no Docker:**
  - _Dado que_ o ambiente local está parado;
  - _Quando_ o comando do perfil essencial do Docker é executado;
  - _Então_ todos os containers essenciais iniciam em estado saudável (`healthy`), prontos para receber conexões locais.
- **Cenário 2 — Verificação de saúde ponta a ponta (Smoke Check):**
  - _Dado que_ os serviços essenciais e as aplicações locais estão em execução;
  - _Quando_ se acessa o endereço de verificação de saúde do Núcleo Central e se abrem as telas iniciais do Web e do Mobile;
  - _Então_ o Núcleo Central responde como operacional e ambas as interfaces carregam sem erros críticos.
- **Cenário 3 — Separação das rotas por experiência:**
  - _Dado que_ a plataforma possui experiências distintas (Comprador, Organizador e Portaria);
  - _Quando_ as aplicações iniciais são estruturadas;
  - _Então_ já existem os pontos de entrada separados para cada experiência (mesmo com telas placeholder), evitando mistura de navegação nas sprints seguintes.

#### Casos de Borda & Riscos de Setup Local

- **Conflito de portas na máquina local:** Documentar claramente todas as portas usadas pelos containers e aplicações e permitir ajuste simples via arquivo de variáveis de ambiente (`.env.example`).
- **Consumo excessivo de memória RAM pelo Docker:** Garantir que o perfil diário suba apenas o indispensável, deixando a suíte de observabilidade e múltiplas réplicas desativadas por padrão.
- **Diferenças de sistema operacional (Windows/Linux/Mac):** Garantir comandos de inicialização e scripts compatíveis com o ambiente local (incluindo Windows/PowerShell) sem exigir ajustes manuais recorrentes.

#### Sinais de Validação (Portfólio)

- Subida do ambiente essencial via Docker + inicialização do Núcleo Central, Web e Mobile funcionando localmente sem erros manuais.
- Arquivo de variáveis de exemplo (`.env.example`) e instruções curtas de inicialização validadas.

---

### Sprint 1 — Identidade, Catálogo de Eventos & Regras de Lote

#### Contexto & Objetivo de Negócio

Antes de simular picos de venda, precisamos garantir que o organizador consiga estruturar um evento completo com suas regras comerciais e que o comprador consiga navegar e entender claramente o que está à venda (setores, preços, lotes e data de abertura).

#### Personas Envolvidas

- **Organizador** (criação e gestão do evento)
- **Comprador** (cadastro, acesso e descoberta de eventos)

#### User Stories

1. **US1.1 — Cadastro e Acesso por Perfil:** Como usuário (Comprador, Organizador ou Staff), quero criar minha conta com CPF válido e fazer login, para acessar apenas as funcionalidades correspondentes ao meu papel.
2. **US1.2 — Criação de Evento e Setores:** Como Organizador, quero cadastrar um evento com data de abertura de vendas, setores de pista (capacidade numérica) e setores numerados (grade de assentos), para refletir o layout real do local.
3. **US1.3 — Configuração de Lotes e Regras Comerciais:** Como Organizador, quero definir múltiplos lotes por setor (com preço, quantidade e janela de data/hora), limite máximo de ingressos por CPF e cota de meia-entrada, para controlar a receita e cumprir a legislação sem intervenção manual durante a venda.
4. **US1.4 — Vitrine e Detalhes do Evento:** Como Comprador, quero navegar pelos eventos publicados e visualizar setores, preços do lote vigente e contagem regressiva para abertura de vendas, para decidir o que comprar antes do pico.

#### Regras de Negócio Explícitas

- **RN01 — Unicidade de Identidade:** Cada conta possui e-mail e CPF únicos e válidos. Um Comprador não pode acessar o painel do Organizador nem o modo Portaria.
- **RN02 — Tipos de Setor:** Um setor é obrigatoriamente de **Pista/Livre** (controlado apenas por capacidade total) ou **Assento Numerado** (controlado por fileira e número de assento).
- **RN03 — Virada Automática de Lote (Quantidade e Tempo):** Os lotes de um setor seguem ordem sequencial (Lote 1, Lote 2...). A venda avança para o próximo lote automaticamente quando:
  - todas as unidades do lote atual estiverem vendidas ou reservadas em carrinhos ativos; **ou**
  - a data/hora de término do lote atual for atingida.
- **RN04 — Retorno de Vaga em Lote Não Encerrado:** Enquanto um lote ainda tiver ingressos apenas _reservados_ (não pagos), se uma reserva expirar, essa vaga volta a ficar disponível no lote de origem. O lote só encerra definitivamente como **Esgotado** quando 100% da sua capacidade for efetivamente **vendida**.
- **RN05 — Parâmetros Padrão de Proteção:** Todo evento exige definição de `limite por CPF` (padrão: 4 ingressos), `cota de meia-entrada por setor` (padrão: 40%), `tempo de reserva` (padrão: 10 min) e `prazo limite para transferência antes do evento` (padrão: 2h antes do início).

#### Critérios de Aceite (BDD)

- **Cenário 1 — Virada de lote por data:**
  - _Dado que_ o Lote 1 encerra às 18h00 e o Lote 2 inicia às 18h00 com valor maior;
  - _Quando_ um Comprador consulta o evento às 18h01;
  - _Então_ o sistema exibe o Lote 2 como ativo e impede novas seleções com o preço do Lote 1.
- **Cenário 2 — Validação de CPF no cadastro:**
  - _Dado que_ um visitante tenta se cadastrar com CPF inválido ou já existente;
  - _Quando_ submete o formulário;
  - _Então_ o cadastro é recusado com mensagem clara sem expor dados de terceiros.
- **Cenário 3 — Evento em rascunho:**
  - _Dado que_ o Organizador criou um evento ainda em status `Rascunho`;
  - _Quando_ um Comprador acessa a vitrine pública;
  - _Então_ o evento não aparece na listagem nem permite reserva direta.

#### Casos de Borda & Tratamento de Exceções

- **Soma dos lotes incompatível com a capacidade do setor:** Impedir a publicação do evento caso a soma das capacidades dos lotes ultrapasse a capacidade do setor (ou alertar claramente se for menor).
- **Edição após abertura de vendas:** Bloquear redução de capacidade abaixo do que já foi vendido/reservado e bloquear alteração de preço de lote já ativo com vendas concluídas.
- **Data de abertura no passado ou após o início do evento:** Validar coerência cronológica (`abertura de vendas < início do evento`) no cadastro.

#### Sinais de Validação (Portfólio)

- Organizador consegue criar e publicar 1 evento completo (pista + cadeira numerada + 2 lotes) em menos de 3 minutos na demonstração.
- Comprador visualiza corretamente os setores, preços vigentes e status ("Em breve", "Disponível", "Esgotado").

---

### Sprint 2 — Núcleo de Reserva Temporária, Regras de Cota & Checkout Simulado

#### Contexto & Objetivo de Negócio

Este é o coração transacional da plataforma. Se dois compradores conseguirem comprar a mesma cadeira ou se ingressos abandonados no carrinho ficarem presos para sempre, o negócio falha. O objetivo é entregar o fluxo ponta a ponta de reserva, pagamento simulado e emissão com **consistência de estoque**.

#### Personas Envolvidas

- **Comprador** (seleção, reserva, checkout e visualização dos ingressos)
- **Organizador** (beneficiário indireto da integridade de estoque e cotas)

#### User Stories

1. **US2.1 — Seleção e Reserva com Cronômetro:** Como Comprador, quero selecionar ingressos (pista ou assentos específicos no mapa) e tê-los bloqueados exclusivamente para mim por 10 minutos, para finalizar o pagamento sem perder minha escolha.
2. **US2.2 — Aplicação de Meia-Entrada e Limite por CPF:** Como Comprador, quero escolher entre Inteira e Meia-entrada respeitando automaticamente as regras do evento, para saber imediatamente se a cota acabou ou se excedi meu limite.
3. **US2.3 — Checkout Simulado (Pix ou Cartão):** Como Comprador, quero finalizar meu pedido escolhendo Pix ou Cartão (em modo simulado) e receber a confirmação do pedido, para ver meus ingressos disponíveis imediatamente após a aprovação.
4. **US2.4 — Devolução Automática por Abandono:** Como Organizador, quero que carrinhos abandonados ou expirados liberem os assentos automaticamente após 10 minutos, para não perder vendas por estoque preso.

#### Regras de Negócio Explícitas

- **RN06 — Exclusividade da Reserva (Zero Overselling):** Um assento numerado reservado ou vendido não pode, sob nenhuma hipótese, ser reservado simultaneamente por outro comprador.
- **RN07 — Janela Rígida de Reserva:** A reserva dura exatamente o tempo configurado no evento (padrão: 10 minutos). Ao expirar, o pedido muda para `Expirado` e todos os assentos/cotas retornam imediatamente ao estoque disponível.
- **RN08 — Cota Legal de Meia-Entrada:** O total de ingressos meia-entrada (reservados + vendidos) em um setor nunca pode ultrapassar a cota configurada (padrão: 40% da capacidade do setor). Quando esgotada, apenas ingressos do tipo Inteira podem ser selecionados naquele setor.
- **RN09 — Limite por CPF no Evento:** A soma de ingressos `reservados ativos + comprados + recebidos por transferência` de um mesmo CPF em um evento nunca pode ultrapassar `max_tickets_per_cpf`.
- **RN10 — Idempotência no Checkout:** Cliques repetidos em "Pagar" ou confirmações duplicadas do simulador de pagamento nunca podem gerar cobrança dupla nem emissão duplicada de ingressos.

#### Critérios de Aceite (BDD)

- **Cenário 1 — Disputa pelo mesmo assento:**
  - _Dado que_ o Comprador A e o Comprador B tentam reservar o assento `A-12` ao mesmo tempo;
  - _Quando_ ambos enviam a solicitação;
  - _Então_ exatamente 1 deles recebe a reserva com cronômetro de 10 minutos e o outro recebe aviso claro de que o assento não está mais disponível.
- **Cenário 2 — Expiração de carrinho:**
  - _Dado que_ o Comprador A reservou 2 assentos e fechou o navegador sem pagar;
  - _Quando_ o prazo de 10 minutos se encerra;
  - _Então_ o pedido passa para `Expirado`, a cota de CPF do Comprador A é liberada e os 2 assentos voltam a aparecer como disponíveis para outros compradores.
- **Cenário 3 — Estouro de cota de meia-entrada:**
  - _Dado que_ um setor de 10 lugares tem cota de 40% (4 meias) e já possui 3 vendidas e 1 reservada;
  - _Quando_ outro Comprador tenta reservar 1 meia-entrada;
  - _Então_ o sistema bloqueia a meia-entrada informando que a cota foi atingida e oferece seguir como Inteira.
- **Cenário 4 — Pagamento recusado ainda dentro do prazo:**
  - _Dado que_ o Comprador teve o pagamento recusado pelo simulador mas ainda restam 4 minutos no cronômetro;
  - _Quando_ visualiza a tela de checkout;
  - _Então_ seus assentos continuam reservados até o fim do cronômetro para que ele possa tentar outro meio de pagamento.

#### Casos de Borda & Tratamento de Exceções

- **Confirmação de pagamento chegando segundos após a expiração:** Se o pedido já expirou e os assentos foram liberados, a confirmação tardia não deve emitir ingressos duplicados; o pedido deve ser marcado para estorno/cancelamento automático com aviso claro ao comprador.
- **Comprador abre duas abas para furar o limite de 4 por CPF:** O controle de cota por CPF deve somar reservas concorrentes e barrar a segunda tentativa se ultrapassar o limite.
- **Fechamento da tela no meio do pagamento:** Ao reabrir "Meus Pedidos", o comprador vê o status real (`Aguardando Pagamento`, `Pago` ou `Expirado`) sem precisar refazer a compra às cegas.

#### Sinais de Validação (Portfólio)

- Teste simulado com múltiplos compradores disputando o mesmo assento resulta em **exatamente 1 venda e 0 vendas duplicadas**.
- Abandono de reserva devolve o assento ao estoque em até ~30 segundos após o término do cronômetro (tolerância aceitável para ambiente local).

---

### Sprint 3 — Sala de Espera, Fila Virtual & Monitoramento ao Vivo

#### Contexto & Objetivo de Negócio

Em grandes aberturas, o caos acontece nos primeiros 60 segundos. Sem sala de espera justa, usuários que ficam atualizando a página derrubam o sistema e criam percepção de injustiça. Além disso, o organizador precisa enxergar o pulso da venda ao vivo para tomar decisões (ex.: avisar que um setor está esgotando).

#### Personas Envolvidas

- **Comprador** (pré-venda, fila virtual e mapa ao vivo)
- **Organizador** (painel de acompanhamento em tempo real e envio de avisos)

#### User Stories

1. **US3.1 — Sala de Espera Justa (Pré-Abertura):** Como Comprador, quero entrar na Sala de Espera antes do horário oficial de abertura e receber uma posição aleatória justa no momento exato em que as vendas abrirem, para não ser prejudicado por não usar robôs ou dar F5.
2. **US3.2 — Fila Virtual em Tempo Real:** Como Comprador na fila, quero ver minha posição atualizada automaticamente, o tempo estimado de espera e avisos do organizador sem precisar recarregar a página, para reduzir minha ansiedade durante a espera.
3. **US3.3 — Admissão Controlada e Mapa Atualizado:** Como Comprador admitido, quero entrar na área de seleção vendo em tempo real os assentos que acabaram de ficar ocupados ou livres, para não perder tempo clicando em lugares já indisponíveis.
4. **US3.4 — Painel ao Vivo e Avisos do Organizador:** Como Organizador, quero acompanhar ao vivo a velocidade de vendas (ingressos/min), o tamanho da fila, o estoque preso em carrinhos e a taxa de abandono, além de enviar avisos instantâneos para quem está na fila.

#### Regras de Negócio Explícitas

- **RN11 — Sorteio Justo na Abertura:** Todos os compradores presentes na Sala de Espera até o horário oficial de abertura recebem posições aleatórias entre `1` e `N`. Quem chega _após_ a abertura entra estritamente no final da fila, por ordem de chegada.
- **RN12 — Passe de Admissão Temporário:** Quando um comprador é chamado da fila, ele recebe uma permissão temporária de acesso à compra. Se não entrar ou não iniciar a reserva dentro do tempo limite de admissão (ex.: 15 min), perde a vez e precisa voltar ao fim da fila.
- **RN13 — Proteção de Acesso Direto (Fura-Fila):** Enquanto houver fila ativa para um evento, ninguém pode reservar ingressos pulando a fila (mesmo acessando a URL de seleção diretamente).
- **RN14 — Controle de Capacidade Simultânea:** O evento admite compradores na área de seleção conforme um limite configurável de compradores simultâneos, liberando novas vagas à medida que usuários concluem a compra ou expiram.

#### Critérios de Aceite (BDD)

- **Cenário 1 — Transição da Sala de Espera para a Fila:**
  - _Dado que_ 10 compradores aguardam na Sala de Espera antes da hora de abertura;
  - _Quando_ o relógio atinge o horário de abertura;
  - _Então_ todos recebem uma posição única entre 1 e 10 automaticamente na tela, sem necessidade de recarregar.
- **Cenário 2 — Aviso do Organizador para a fila:**
  - _Dado que_ o Organizador publica o aviso "Pista Premium com últimos ingressos";
  - _Quando_ o aviso é enviado;
  - _Então_ todos os compradores na fila visualizam o comunicado em poucos segundos sem perder a posição.
- **Cenário 3 — Tentativa de furar a fila:**
  - _Dado que_ existe fila ativa para o evento;
  - _Quando_ um usuário sem passe de admissão tenta acessar diretamente a reserva;
  - _Então_ ele é redirecionado para o final da fila virtual.

#### Casos de Borda & Tratamento de Exceções

- **Comprador recarrega a página ou oscila a internet durante a fila:** Ao reconectar autenticado na mesma conta, ele mantém sua posição original na fila sem ir para o final.
- **Evento esgota enquanto ainda há pessoas na fila:** A fila exibe status claro de "Ingressos Esgotados" (ou "Últimos ingressos presos em carrinhos — aguarde possíveis liberações") para evitar espera infinita.
- **Estimativa de tempo (ETA) no início da fila:** Nos primeiros segundos (sem histórico de vazão), exibir "Calculando tempo estimado..." em vez de números absurdos.

#### Sinais de Validação (Portfólio)

- Demonstração visual com múltiplos usuários entrando na Sala de Espera, sendo sorteados na abertura e avançando na fila automaticamente.
- Painel do organizador reflete variações de fila, carrinhos ativos e vendas por minuto com atualização perceptivelmente ao vivo (tolerância de poucos segundos).

---

### Sprint 4 — Experiência Mobile: Carteira Digital (QR Dinâmico) & Transferência Nominal

#### Contexto & Objetivo de Negócio

O pós-compra é onde o cambismo e a fraude de "print de tela" acontecem. Esta sprint entrega o valor central do aplicativo do Comprador: uma carteira confiável que funciona mesmo com sinal fraco na porta do show e permite repassar um ingresso a um amigo com segurança total.

#### Personas Envolvidas

- **Comprador (Titular Original)**
- **Comprador (Destinatário da Transferência)**

#### User Stories

1. **US4.1 — Carteira Digital com QR Dinâmico:** Como Comprador, quero acessar meus ingressos no aplicativo mobile com um QR Code que muda periodicamente mesmo sem internet, para entrar no evento com segurança sem risco de clonagem por print de tela.
2. **US4.2 — Transferência Nominal de Ingresso:** Como Comprador, quero transferir um ingresso para um amigo informando seu CPF ou e-mail cadastrado, para que ele passe a ser o único titular válido e o meu ingresso antigo deixe de funcionar imediatamente.
3. **US4.3 — Histórico e Notificações de Titularidade:** Como Comprador, quero ver claramente quando um ingresso foi transferido (enviado ou recebido), para ter clareza sobre o status da minha carteira.

#### Regras de Negócio Explícitas

- **RN15 — QR Code Dinâmico com Rotação Periódica:** O código exibido na carteira é regenerado automaticamente a cada 30 segundos (com pequena tolerância de relógio na validação) e não depende de conexão com a internet após o ingresso estar sincronizado no aparelho.
- **RN16 — Invalidação Imediata na Transferência:** Ao concluir uma transferência nominal:
  - o titular anterior perde acesso ao QR Code válido na hora (o código antigo passa a ser rejeitado);
  - um novo segredo/versão é gerado exclusivamente para o novo titular.
- **RN17 — Trava de Segurança e Limite na Transferência:**
  - Não é permitido transferir um ingresso já utilizado (`Check-in feito`), cancelado ou após o prazo limite pré-evento (`transfer_cutoff_hours`, padrão: 2h antes do início).
  - A transferência é bloqueada se o destinatário já tiver atingido o `limite máximo de ingressos por CPF` naquele evento (impedindo burlar a regra de cambismo via múltiplos CPFs).

#### Critérios de Aceite (BDD)

- **Cenário 1 — Exibição offline do ingresso:**
  - _Dado que_ o Comprador já abriu sua carteira com internet previamente;
  - _Quando_ coloca o celular em modo avião e abre o ingresso;
  - _Então_ o ingresso exibe nome, setor, assento e o QR Code dinâmico continua rotacionando normalmente.
- **Cenário 2 — Transferência nominal válida:**
  - _Dado que_ o Comprador A possui um ingresso ativo e transfere para o Comprador B (que ainda tem cota de CPF disponível);
  - _Quando_ a transferência é confirmada;
  - _Então_ o ingresso aparece na carteira do Comprador B, o status no Comprador A muda para "Transferido" sem exibir QR, e qualquer print antigo do Comprador A é rejeitado na portaria.
- **Cenário 3 — Bloqueio por limite de CPF do destinatário:**
  - _Dado que_ o limite do evento é 4 ingressos por CPF e o Comprador B já possui 4 ingressos;
  - _Quando_ o Comprador A tenta transferir mais 1 ingresso para o Comprador B;
  - _Então_ o sistema recusa a transferência informando que o destinatário atingiu o limite do evento.

#### Casos de Borda & Tratamento de Exceções

- **Destinatário ainda não tem conta:** Para o escopo de portfólio, exigir que o destinatário possua conta cadastrada (exibindo mensagem orientando o amigo a criar a conta) — evitando fluxos complexos de convite pendente com expiração.
- **Relógio do celular levemente dessincronizado:** A validação tolera pequena diferença de segundos (±30s) para evitar falsos negativos legítimos na fila do portão.
- **Transferência para o próprio CPF:** Bloquear com mensagem amigável.

#### Sinais de Validação (Portfólio)

- QR Code rotaciona visivelmente a cada 30 segundos em modo avião no celular/emulador.
- Transferência nominal conclui em poucos segundos e o código antigo falha imediatamente ao ser testado na Sprint 5.

---

### Sprint 5 — Operação de Portaria / Staff (Check-in de Alta Velocidade & Offline-First)

#### Contexto & Objetivo de Negócio

No dia do evento, a fila física no portão é o último e mais visível momento de verdade. Internet em estádios e casas de show falha com frequência; se a portaria travar, cria-se tumulto físico. O app de Staff precisa validar em fração de segundo com clareza visual/sonora e continuar operando 100% offline.

#### Personas Envolvidas

- **Staff de Portaria** (preparação da base, leitura de ingressos e tratamento de exceções)
- **Organizador** (recebe alertas de conflito de entrada duplicada)

#### User Stories

1. **US5.1 — Preparação Pré-Portão (Download Offline):** Como Staff de Portaria, quero selecionar o evento e meu portão/setor e baixar previamente a lista de ingressos válidos no aparelho, para operar sem depender da internet durante a entrada do público.
2. **US5.2 — Validação Instantânea com Feedback Multimodal:** Como Staff de Portaria, quero apontar a câmera para o QR Code do comprador e receber confirmação imediata por cor, som e texto (Verde/Vermelho/Amarelo), para liberar a fila sem precisar ler telas complexas.
3. **US5.3 — Sincronização Pós-Queda e Alerta de Conflito:** Como Staff e Organizador, quero que os check-ins realizados offline sejam sincronizados automaticamente quando a internet voltar, sinalizando imediatamente caso um mesmo ingresso tenha sido usado em dois portões diferentes durante a queda.

#### Regras de Negócio Explícitas

- **RN18 — Semântica Visual e Sonora do Check-in:**
  - **Verde (Liberado):** ingresso válido, pertence ao setor do portão e ainda não utilizado → exibe nome do titular, setor, assento e se é Meia-entrada (para conferência visual) + som de aprovação.
  - **Vermelho (Bloqueado):** ingresso inválido, QR expirado/adulterado, transferido, cancelado ou **já utilizado** (exibindo horário e portão da entrada anterior, ex.: _"Já utilizado às 19h42 no Portão B"_) + som de erro.
  - **Amarelo (Atenção / Setor Errado):** ingresso autêntico e ainda não usado, porém pertence a **outro setor** diferente do portão selecionado → orienta o comprador ao setor correto sem marcar o ingresso como usado + som de alerta.
- **RN19 — Política de Conflito Offline:** Quando dois portões operam offline e validam o mesmo ingresso, na sincronização o **primeiro registro cronológico** é mantido como entrada oficial e o segundo gera um registro de **Conflito Offline**, disparando alerta no painel do Organizador.
- **RN20 — Privacidade na Base Local:** A base baixada no aparelho de Staff deve armazenar apenas o mínimo necessário para validação (sem expor CPF completo ou dados financeiros do comprador) e ser mantida de forma protegida no dispositivo.

#### Critérios de Aceite (BDD)

- **Cenário 1 — Check-in válido em modo offline:**
  - _Dado que_ o Staff baixou a base do evento e o aparelho perdeu totalmente a conexão;
  - _Quando_ lê o QR Code dinâmico válido do Comprador para o setor correto;
  - _Então_ a tela fica **Verde** instantaneamente com nome/setor, emite som de confirmação e salva a entrada na fila local de sincronização.
- **Cenário 2 — Tentativa de reuso no mesmo portão (offline):**
  - _Dado que_ o ingresso acabou de ser validado no Portão A;
  - _Quando_ o mesmo QR é apresentado novamente segundos depois;
  - _Então_ a tela fica **Vermelha** exibindo "Já utilizado" com horário e portão.
- **Cenário 3 — Setor divergente:**
  - _Dado que_ o Staff está configurado no "Portão Pista" e lê um ingresso do setor "Camarote";
  - _Quando_ a câmera lê o QR;
  - _Então_ a tela fica **Amarela** informando o setor correto do ingresso, e o ingresso permanece **não utilizado**.
- **Cenário 4 — Conflito entre dois portões após reconexão:**
  - _Dado que_ os Portões A e B operaram offline e ambos liberaram o mesmo ingresso (Portão A às 19h40, Portão B às 19h42);
  - _Quando_ ambos sincronizam com o servidor;
  - _Então_ o sistema preserva a entrada das 19h40, registra o conflito das 19h42 e dispara alerta no painel do Organizador.

#### Casos de Borda & Tratamento de Exceções

- **Ingresso transferido ou cancelado após o download offline:** Enquanto houver conexão intermitente, o app faz atualização incremental periódica; se ficar 100% offline até o fim, eventual divergência é registrada na sincronização (limitação inerente ao modo offline, aceita e documentada).
- **Leitura duplicada acidental (câmera lê 2x o mesmo QR em 1 segundo):** Aplicar intervalo mínimo de debounce (~2s) para o mesmo código na mesma tela, evitando falso alerta de "Já utilizado" por tremor de mão do operador.
- **Bateria ou fechamento acidental do app Staff:** A fila de check-ins pendentes de sincronização permanece salva localmente até ser confirmada pelo servidor.

#### Sinais de Validação (Portfólio)

- Validação offline percebida como instantânea pelo operador (meta orientativa: < 500ms após leitura da câmera).
- Demonstração completa em vídeo/local: modo avião ligado → 3 leituras (Verde, Amarelo, Vermelho) → internet religada → sincronização concluída e conflito simulado aparecendo no painel.

---

### Sprint 6 — Antifraude, Gestão de Estornos & Torre de Controle (Observabilidade + Crise)

#### Contexto & Objetivo de Negócio

Esta sprint fecha o ciclo de maturidade operacional do produto: permite ao organizador agir contra comportamentos suspeitos devolvendo assentos ao mercado e entrega a **Torre de Controle** que transforma o projeto em um case completo de engenharia de escala — onde falhas são enxergadas, rastreadas e testadas antes que o usuário reclame.

#### Personas Envolvidas

- **Organizador** (revisão de pedidos suspeitos e cancelamento/estorno)
- **Operador de Plataforma** (rastreamento, logs, métricas de negócio e simulação de crise)

#### User Stories

1. **US6.1 — Sinalização de Pedidos Suspeitos (Antifraude):** Como Organizador, quero que pedidos com padrão anômalo sejam automaticamente sinalizados como `Suspeito` com o motivo claro, para priorizar minha revisão sem travar compradores legítimos.
2. **US6.2 — Cancelamento e Estorno Manual:** Como Organizador, quero cancelar manualmente um pedido suspeito ou solicitado, estornando o pagamento simulado e devolvendo imediatamente o(s) assento(s) para venda pública, para não perder receita do lugar bloqueado.
3. **US6.3 — Rastreamento Ponta a Ponta de Jornada:** Como Operador de Plataforma, quero buscar um pedido ou tentativa pelo seu identificador e visualizar quanto tempo foi gasto em cada etapa (fila, reserva, pagamento), para diagnosticar gargalos em segundos.
4. **US6.4 — Busca Centralizada de Eventos com Privacidade:** Como Operador de Plataforma, quero pesquisar em um único painel todos os eventos ligados a um pedido ou comprador (usando identificador protegido de CPF, sem expor dados sensíveis em texto puro), para auditar incidentes respeitando privacidade.
5. **US6.5 — Métricas de Negócio, Alertas e Simulação de Crise:** Como Operador de Plataforma, quero acompanhar métricas vitais (conversão de checkout, falhas de pagamento, tempo médio de fila, reservas expiradas) e acionar simulações controladas de falha/lentidão para comprovar que os alertas visuais disparam automaticamente.

#### Regras de Negócio Explícitas

- **RN21 — Regras de Sinalização Antifraude (Não-Bloqueante por Padrão):** Um pedido recebe marcação `Suspeito` (mantendo trilha do motivo) quando atingir critérios simples configuráveis, como:
  - múltiplas tentativas de pagamento recusadas em sequência na mesma conta/origem;
  - volume anormal de transferências do mesmo ingresso;
  - múltiplas contas distintas comprando a partir da mesma origem em janela curta.
- **RN22 — Efeito do Cancelamento/Estorno pelo Organizador:** Ao cancelar um pedido pago:
  - todos os ingressos vinculados são imediatamente invalidados (ficam Vermelhos na portaria);
  - os assentos/vagas voltam ao estoque disponível para nova venda;
  - a cota de CPF do comprador e a cota de meia-entrada do setor são recomputadas.
  - _Restrição:_ não é permitido cancelar um pedido cujos ingressos já passaram por check-in na portaria (exige registro excepcional ou bloqueio explícito).
- **RN23 — Privacidade nos Registros Operacionais:** Nenhum log ou painel de diagnóstico pode exibir CPF em texto puro, senha, credencial de sessão ou segredo de QR Code. Buscas por CPF devem ocorrer via identificador mascarado/protegido.
- **RN24 — Gatilhos de Alerta Operacional (Calibrados para Demo):**
  - Taxa de falha de pagamento acima de **5%** nos últimos 2 minutos;
  - Fila virtual com pessoas aguardando e **zero admissões** por mais de 30 segundos;
  - Qualquer ocorrência de **conflito de check-in offline**.
- **RN25 — Isolamento da Simulação de Crise:** Controles de injeção de lentidão, falha de pagamento ou pausa da fila existem exclusivamente para demonstração/teste local e nunca devem ficar expostos como funcionalidade de negócio para compradores ou organizadores comuns.

#### Critérios de Aceite (BDD)

- **Cenário 1 — Cancelamento com devolução imediata ao estoque:**
  - _Dado que_ um pedido pago ocupa o assento `B-05` e ainda não teve check-in;
  - _Quando_ o Organizador cancela e estorna esse pedido;
  - _Então_ o ingresso deixa de ser válido na carteira/portaria e o assento `B-05` volta a aparecer disponível no mapa de compras.
- **Cenário 2 — Diagnóstico de lentidão simulada:**
  - _Dado que_ o Operador ativou uma lentidão simulada (ex.: 10s–14s) na etapa de pagamento;
  - _Quando_ um Comprador realiza uma compra e o Operador busca o ID daquele pedido na Torre de Controle;
  - _Então_ a linha do tempo evidencia claramente que o tempo ficou concentrado na aprovação do pagamento (e não na fila ou no estoque).
- **Cenário 3 — Disparo de alerta de crise:**
  - _Dado que_ o Operador ativou uma taxa de falha simulada de 20% nos pagamentos durante uma bateria de compras;
  - _Quando_ a janela de monitoramento detecta > 5% de falhas;
  - _Então_ o alerta visual é disparado no painel de observabilidade sem intervenção manual.

#### Casos de Borda & Tratamento de Exceções

- **Organizador tenta cancelar ingresso já usado na portaria:** Bloquear a ação informando que o ingresso já realizou check-in, evitando devolução indevida de lugar já ocupado fisicamente.
- **Cancelamento de ingresso já transferido para terceiro:** Se o organizador cancela o pedido original por fraude/estorno, o ingresso deve ser invalidado **na carteira do titular atual** (quem recebeu a transferência), com aviso claro de cancelamento pelo organizador.
- **Pausa simulada da fila durante demonstração:** Ao desativar a simulação de crise, a fila volta a drenar normalmente sem perder quem estava aguardando.

#### Sinais de Validação (Portfólio)

- Consegue-se demonstrar em 1 fluxo contínuo: ativar simulação de erro/lentidão → ver alerta disparar → abrir o trace do pedido lento → encontrar todos os eventos daquele pedido no painel de logs sem expor CPF em texto puro.
- Estorno de pedido suspeito devolve o assento ao mapa e invalida o ingresso em tempo quase real.

---

## 5. Definição de Pronto (DoD) — Calibrada para Portfólio

Uma sprint só é considerada concluída quando atender a estes **5 critérios práticos**:

1. **Fluxo Principal Demonstrável (E2E):** A jornada da sprint funciona de ponta a ponta em ambiente local (sem precisar manipular dados manualmente no meio da demo).
2. **Regras de Negócio Verificadas:** Todas as `RN` da sprint foram validadas por testes automatizados ou cenários reproduzíveis documentados.
3. **Principais Edge Cases Cobertos:** Pelo menos os 2–3 casos de borda mais críticos da sprint foram testados e exibem mensagens/estados claros para o usuário.
4. **Sem Vazamento de Dados Sensíveis:** Nenhuma tela ou registro operacional expõe CPF completo indevidamente ou segredos de ingresso.
5. **Roteiro Curto de Demonstração:** Cada sprint fecha com um passo a passo simples (3 a 5 passos) permitindo demonstrar o valor entregue em uma apresentação de portfólio.
