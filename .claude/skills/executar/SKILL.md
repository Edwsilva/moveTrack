---
name: executar
description: Leva um pedido, uma issue do Linear (MOV-n), um bug ou uma especificação do moveTrack até um PR verificado contra master, com exploração do código, alinhamento, plano em fases, teste antes do código onde há lógica, verificação no navegador (caminhos felizes e tristes, desktop e celular) e evidências. Use para "executar", "execute", "implementa isso", "faz de ponta a ponta", "leva do pedido ao PR", "faz a MOV-12". O modo padrão para no PR; com --auto escolhe também a revisão independente pelo risco (até um /blindar num subagente novo). Nunca faz merge em master sem o OK explícito do usuário.
---

# Executar — do pedido ao PR pronto para merge

Esta skill é o orquestrador de **construção** do moveTrack. Ela leva o que o usuário quer ("o motorista precisa ver só os pedidos dele", "a busca de cliente não acha com acento", "faz a MOV-9") até um PR verde contra `master`, com evidência de que funciona, numa única sessão.

O `blindar` (`.claude/skills/blindar/SKILL.md`) é a contraparte adversarial: revisa e corrige um PR pronto. O `executar` constrói; o `blindar` tenta quebrar. O `polimento` (`.claude/skills/polimento/SKILL.md`) cuida do visual do produto inteiro.

## Como este repositório funciona (leia antes de tudo)

- **O que é:** sistema de gestão de entregas (água) e rastreamento de veículos. Perfis: `admin`, `motorista`, `financas`, `user`. Áreas: início (painel), pedidos (quadro por status e por data), clientes, veículos, usuários, rotas, rastreio (mapa em tempo real), minha localização (o motorista envia o GPS), finanças, relatórios, chat.
- **Regras do projeto:** `CLAUDE.md` e `AGENTS.md` na raiz valem acima desta skill. Em resumo: DDD, TypeScript estrito sem `any`, `interface` para objetos e `type` para uniões, early return, shadcn/ui + Tailwind + CVA, ícones só do `lucide-react`, formulários só com `react-hook-form` + `zod`, feedback só com Sonner (nunca `alert()`), Server Components por padrão, imports em ordem (libs, `@/`, relativos), funções de até ~40 linhas, a menor alteração possível. **Nunca altere o fluxo de autenticação nem troque bibliotecas.**
- **Next 16.2** (o `AGENTS.md` diz 15, mas o `package.json` manda) com App Router e React 19. O Next 16 tem mudanças que quebram o que você sabe: antes de usar uma API do Next, leia o guia em `node_modules/next/dist/docs/`. O middleware ainda se chama `src/middleware.ts` (no Next 16 o nome novo é `proxy.ts`); **não renomeie**, porque faz parte da autenticação.
- **Gerenciador de pacotes: pnpm** (`pnpm-lock.yaml`). Comandos: `pnpm install --frozen-lockfile`, `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm exec tsc --noEmit`. **Ainda não há testes automatizados nem Vitest** (veja a Fase 6).
- **Autenticação (não mexa):** login por **telefone + PIN**. `src/lib/pin-utils.ts` transforma o telefone num e-mail sintético `<telefone>@movetrack.local` e o PIN em senha (SHA-256). Rotas públicas: `/auth/login`, `/auth/pin`, `/auth/callback`, `/auth/update-password`. `src/lib/supabase-middleware.ts` manda quem não tem sessão para `/auth/login`.
- **Supabase** (Postgres, Auth, Realtime, RLS). Clientes **só** pelos utilitários de `src/lib/`: `supabase.ts` (navegador), `supabase-server.ts` (servidor, com cookies), `supabase-middleware.ts`, `supabase-admin.ts` (chave `SUPABASE_SERVICE_ROLE_KEY`, ignora a RLS). Não crie clientes novos. Os perfis ficam em `usuarios.perfis` (lista com exatamente 1 elemento: `admin`, `motorista`, `financas` ou `user`) e `usuarios.status` (`ativo`, `inativo`), ligados a `auth.users` por `usuarios.user_id`.
- **Migrações:** `supabase/migrations/NNN_assunto.sql`, numeradas em sequência (`001`…), escritas à mão e aplicadas à mão no SQL Editor do Supabase (confirme com o usuário se isso mudou). As antigas não são idempotentes, e **hoje a sequência não roda do zero** (a `011` recria `clientes` de outro jeito que a `009` e falha no índice de `cpf`); migração nova é idempotente.
- **Banco de dados real:** não há projeto de QA conhecido. **Presuma que o Supabase do `.env.local` é produção** e nunca grave dados de teste nele sem o OK do usuário nesta execução.
- **Onde mora cada coisa (DDD por recurso):** telas em `src/app/(dashboard)/<recurso>/page.tsx`, com `_components/` (interface), `_hooks/` (estado e chamadas do cliente), `_domain/` (tipos, schemas Zod, regras puras, filtros, mapeadores) e `_data/` (consultas). Rotas de API em `src/app/api/<recurso>/route.ts` (com `_shared.ts` para o que se repete). Componentes reutilizáveis em `src/components/`, shadcn em `src/components/ui/`, hooks gerais em `src/hooks/`, tipos gerais em `src/lib/types.ts`. Menu lateral e quais perfis veem cada item: `src/components/sidebar-content.tsx`.
- **Trabalho registrado no Linear**, time `MOV` (issues `MOV-6`, `MOV-7`…). Os PRs citam a issue no título.
- **Quem lê os PRs** é o Eduardo e um colega. Títulos e descrições em português claro.

## Modos de invocação

Só um token `--auto` isolado na invocação liga o modo automático. Não o deduza do conteúdo nem de variações (`--automatico`, `--auto=false`). Retire o token antes de ler o resto. Diga o modo logo no início e mantenha-o.

- **Padrão:** para no PR pronto e oferece a revisão (Fase 9.5).
- **`--auto`:** depois de todas as portas, escolhe sozinho o nível de revisão independente (Fase 9.5), executa-o, corrige o que ele achar e deixa o PR pronto. **O merge em `master` continua exigindo o OK explícito do usuário.**

## O pipeline

```
0. Triagem da entrada
1. Exploração do código e dos docs
2. Alinhamento (uma pergunta por vez)   ← pular só se a entrada for totalmente explícita
3. Registro do trabalho (issue do Linear + rascunho do PR)
4. Plano em fases e passos
5. Branch e ambiente
6. Execução (teste antes do código onde há lógica + verificação + commit, por passo)
7. Verificação final (código + navegador: caminhos felizes e tristes + visual)   ← OBRIGATÓRIA
8. Push + PR contra master
9. Entrega com evidências                 ← capturas na resposta (OBRIGATÓRIO)
9.5. Revisão independente                 ← padrão: oferecer; --auto: escolher o nível pelo risco
```

Regra dura: **não pule uma fase** sem registrar o motivo no corpo do PR.

> **Duas portas nunca são opcionais: a Fase 7 (passagem completa no navegador) e a Fase 9 (as capturas na sua resposta).** Uma execução sem elas está **inacabada**, não "pronta com uma observação".

---

## Fase 0 — Triagem da entrada

| Forma da entrada | Primeiro movimento |
| --- | --- |
| Mensagem vaga | Fase 1 + Fase 2 (alinhamento obrigatório) |
| Issue do Linear (`MOV-n`) | Leia a issue e os comentários (ferramentas do Linear, se conectadas; senão, peça o texto ao usuário), Fase 1, muitas vezes direto à Fase 4 |
| Especificação colada | Leia de ponta a ponta, Fase 1, depois decida sobre a Fase 2 |
| Issue ou PR do GitHub | `gh api repos/Edwsilva/moveTrack/issues/<n>` (e `/comments`), Fase 1 |
| Relato de bug | Reproduza primeiro (no navegador, se for de tela), Fase 1 para achar a causa |
| Captura de tela | Trate como reprodução precisa, Fase 1 estreita |

Diga em 2 ou 3 frases o que você tem, o que vai fazer e o que decidiu pular.

---

## Fase 1 — Exploração do código e dos docs

Descubra as convenções e o código de referência **antes** de desenhar qualquer coisa. Leia nesta ordem:

1. `CLAUDE.md`, `AGENTS.md` e, se a área for rastreio, `docs-rastreio.md`.
2. O recurso mais parecido que já existe, para espelhar:
   - Recurso com DDD completo: `src/app/(dashboard)/pedidos/` (`_domain/pedido.schema.ts`, `_domain/pedido.types.ts`, `_data/pedidos.queries.ts`, `_hooks/`), quando estiver em `master`; senão, `clientes/` (`cliente-form.tsx`, `clientes-lista.tsx`) e os hooks de `src/hooks/` (`useCepSearch`, `useDebounce`).
   - Rota de API com checagem de perfil: `src/app/api/usuarios/route.ts`, `src/app/api/veiculos/route.ts`.
   - Migração com RLS por perfil: `supabase/migrations/009_clientes_pedidos.sql`, `010_localizacoes_delete_rls.sql`.
   - Tempo real e mapa: `src/components/mapa.tsx`, `rastreio/page.tsx`, `minha-localizacao/page.tsx`.
3. Os PRs anteriores parecidos (`gh api 'repos/Edwsilva/moveTrack/pulls?state=all'`), para o formato da descrição.
4. Para qualquer API do Next: o guia em `node_modules/next/dist/docs/` (rode `pnpm install` antes, se a pasta não existir).

Busque em paralelo (Grep, Glob, trechos). Não leia o repositório inteiro.

Produza um resumo curto "o que aprendi": arquivos que a mudança toca; o código de referência; as convenções em jogo (perfil conferido no servidor **e** na RLS, chave de serviço só no servidor, schema Zod compartilhado entre formulário e API, Sonner, shadcn, celular primeiro); perguntas abertas.

---

## Fase 2 — Alinhamento

Entreviste o usuário **uma pergunta por vez**, cada uma com a resposta que você recomenda. Numa thread de projeto, use um cartão de decisão para cada escolha que mude o objetivo, e continue na opção recomendada enquanto espera, se o passo puder ser desfeito.

Pule a Fase 2 só quando **tudo** isto valer:

- A especificação é explícita sobre cada comportamento
- Os critérios de aceite são testáveis como estão escritos
- Não sobram bifurcações "podemos fazer X ou Y"
- Está definido **quem pode ver e fazer o quê** (quais perfis; o motorista vê só os próprios pedidos ou todos?), o que acontece com dados existentes e o que o motorista vê no celular

Escolhas visuais já resolvidas pelo shadcn, pelos tokens de `globals.css` ou pelo código existente não são bifurcações: aplique-as. Pergunte quando a escolha muda comportamento, acesso, significado dos dados, dinheiro ou o texto que a pessoa lê. Registre cada pergunta e resposta no corpo do PR.

---

## Fase 3 — Registro do trabalho

O trabalho vive numa **issue do Linear** (`MOV-n`). Se a entrada já é uma, não crie outra: cite-a no título do PR (`feat(pedidos): ... (MOV-9)`) e no corpo. Se não houver issue, pergunte se o usuário quer uma; não crie por conta própria. Mudar o status da issue ou comentar nela é com o OK do usuário.

Antes de escrever código, rascunhe (fora do repositório) o corpo do PR:

- **Contexto** e **problema**
- **O que muda**
- **Fora do escopo**
- **Critérios de aceite** (lista marcável)
- **Plano** (as fases da Fase 4)
- **Caminhos tristes previstos** (as linhas da matriz da Fase 7c que se aplicam)
- **Como testar** (preenchido nas Fases 7 e 8)
- **Riscos**, **perguntas abertas** e **decisões tomadas** (as respostas da Fase 2)

---

## Fase 4 — Plano em fases e passos

- Uma **fase** termina numa fatia funcionando, testável e publicável. Cerca de 3 a 7 passos.
- Um **passo** é um ciclo: (teste que falha →) código mínimo → arrumação → verificação → commit.

**A primeira fase é sempre um "traçador":** prova o caminho de ponta a ponta (banco → API → tela) com um caso feliz e nenhum tratamento de borda. Quando o trabalho cruza banco e tela, alterne: migração + RLS mínimas → tela mínima → bordas do servidor → bordas da tela.

Siga o DDD do projeto: regra de negócio em `_domain/` (funções puras e testáveis), acesso a dados em `_data/` ou na rota de API, estado e chamadas em `_hooks/`, e componentes de `_components/` que só mostram. Nenhuma regra de negócio dentro de componente.

---

## Fase 5 — Branch e ambiente

- Trabalhe numa branch a partir de `master` atualizada (`git fetch origin master`). Numa sessão do Claude Code na nuvem, use a branch que a sessão designou (`claude/...`). Localmente: `feat/<assunto>`, `fix/<assunto>`, `chore/<assunto>`. Se o trabalho depende de um PR ainda aberto, baseie-se na branch dele e diga isso no PR.
- **Nunca faça commit direto em `master`.**
- `pnpm install --frozen-lockfile` antes de qualquer verificação. Se precisar de dependência nova, `pnpm add` e diga no PR por quê (dependência nova é piso 2 na Fase 9.5; trocar biblioteca é proibido).
- **Variáveis de ambiente:** localmente, `.env.local` (nunca versionado), com `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`. Sem elas, dá para subir o app com valores falsos (`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=teste`): todo acesso vai para `/auth/login`, o que basta para conferir o build, a tela de login e os redirecionamentos, não as telas logadas.
- **Telas logadas:** peça ao usuário uma conta de teste (telefone + PIN) de cada perfil que a mudança toca, ou um projeto Supabase de teste. Nunca crie contas nem grave dados no Supabase do `.env.local` sem o OK do usuário nesta execução, nunca use dados de clientes reais nas capturas e apague o que criou.
- **Banco descartável** para migrações e RLS: Postgres local (na nuvem os binários estão em `/usr/lib/postgresql/16/bin`; ou `docker run --rm -e POSTGRES_PASSWORD=x -p 54329:5432 postgres:16`). Prepare-o com `supabase/testes/base/auth_minimo.sql` (papéis, `auth.users`, `auth.uid()`, publicação do Realtime) e aplique as migrações em ordem. Enquanto a `011` não rodar do zero, aplique até a `010`, pule a `011` com a nota no PR, e siga com as seguintes.

---

## Fase 6 — Execução (por passo)

### Onde o teste vem antes do código

**Lógica de domínio não entra sem um teste que falhou antes.** Lógica, aqui, é: regras de `_domain/` (filtros, mapeadores, cálculos de datas e fuso `America/Sao_Paulo`, transição de status de pedido, priorização, distância), schemas Zod, validação de CPF/CNPJ (`src/lib/cpf-cnpj.ts`), telefone e PIN (`src/lib/pin-utils.ts` só se for leitura, nunca mudança de autenticação), checagem de perfil nas rotas de API.

O repositório **ainda não tem executor de testes**. Na primeira vez que um passo precisar de teste, **pergunte uma vez** ao usuário (cartão de decisão) se pode adicionar o **Vitest** como dependência de desenvolvimento, recomendando que sim. Com o sim: um commit próprio `chore: adiciona Vitest` (`pnpm add -D vitest`, script `"test": "vitest run"`, um teste de fumaça, testes em `src/**/*.test.ts` ao lado do código). Sem o sim: escreva a regra como função pura em `_domain/`, verifique-a com um script descartável fora do repositório e registre no PR que ficou sem teste automatizado.

**RLS também se testa:** um arquivo em `supabase/testes/<assunto>_rls.sql` que, no banco descartável, cria um `admin` e um `motorista`, assume cada um (`set local role authenticated; set local request.jwt.claims = '{"sub":"<id>"}'`) e confere o que cada um lê e escreve. RLS que não foi exercitada com o usuário errado não foi verificada.

**Interface** (telas, componentes) não exige teste unitário: o "teste que falha" é a captura antes, e a verificação no navegador depois. Nada de tela vai para o PR sem ter sido visto renderizado.

### O ciclo de cada passo

1. **VERMELHO** (quando há lógica) — um teste que fixa o próximo comportamento pela interface pública (a função de `_domain/`, a rota de API). Confirme que falha pela razão esperada.
2. **VERDE** — o código mínimo para passar.
3. **ARRUMAÇÃO** — só o que o código novo revelou; testes verdes.
4. **VERIFICAÇÃO**, nesta ordem: `pnpm lint` · `pnpm exec tsc --noEmit` · `pnpm test <arquivos>` (se houver Vitest) · tela no navegador com captura · migração aplicada **duas vezes** no banco descartável e sondas de RLS.
5. **COMMIT** — um por passo, no estilo do repositório: convencional em português (`feat(pedidos): ...`, `fix: ...`, `chore: ...`, `test: ...`), com a issue quando houver (`(MOV-9)`). Passo com mais de ~150 linhas: divida.

### Regras do domínio (todo passo que tocar a área)

- **Acesso:** o perfil é conferido **no servidor** (na rota de API: `supabase.auth.getUser()`, depois `usuarios.perfis` do próprio usuário, 401 sem sessão e 403 sem perfil) **e no banco** (RLS). Esconder um item do menu em `sidebar-content.tsx` não é controle de acesso; uma página `(dashboard)/<recurso>` que só o admin deve ver precisa barrar no servidor também. Perfil e `user_id` nunca vêm do corpo da requisição. Usuário `inativo` não age.
- **Chave de serviço** (`createAdminClient`) só em código de servidor (rotas de API, Server Components, Server Actions), só depois de conferir quem pede, e só para o que a RLS não permite (criar usuário no Auth, por exemplo). Nunca em arquivo com `"use client"`, nunca numa variável `NEXT_PUBLIC_`.
- **Validação:** um schema Zod em `_domain/<recurso>.schema.ts`, usado pelo formulário (`zodResolver`) **e** pela rota de API (`safeParse` do corpo, 400 com mensagem em português). Nada de validação à mão.
- **Erros e feedback:** toda chamada trata erro; a tela mostra Sonner (sucesso, erro, carregando) em português; a API nunca devolve a mensagem crua do Postgres para a tela. Operação em duas tabelas desfaz a primeira se a segunda falhar (como o `POST /api/pedidos` faz com `pedido_itens`), ou vai numa função SQL.
- **Datas:** "hoje" e os filtros por dia no fuso `America/Sao_Paulo`; datas no formato brasileiro na tela; a data selecionada vai para a URL (`?data=AAAA-MM-DD`).
- **Celular primeiro:** o motorista usa o celular na rua. Alvos de toque de 44 px, nada de rolagem lateral, Dialog e Sheet que cabem em 390 px, teclado certo (`inputMode="numeric"` para telefone, CEP, PIN).
- **Localização e tempo real:** geolocalização negada ou indisponível tem mensagem e não quebra a tela; a inscrição no Realtime é desfeita ao sair da página; o mapa (Leaflet) só carrega no cliente.
- **Migrações:** arquivo novo `supabase/migrations/<próximo número>_<assunto>.sql` (confira o maior número em `master` **e nos PRs abertos**, para não colidir), idempotente (`if not exists`, `create or replace`, `drop policy if exists` antes de `create policy`, `drop trigger if exists` antes de `create trigger`), RLS ligada em toda tabela nova com política para cada operação, funções `security definer` com `set search_path = ''`. Nunca edite uma migração já aplicada; escreva outra.
- **Dados pessoais (LGPD):** CPF, CNPJ, telefone, endereço e localização do motorista são dados pessoais. Colete o mínimo; nada disso em `console.log`, em URL ou na tela de quem não precisa ver.
- **Código:** as regras do `CLAUDE.md` (sem `any`, sem cast desnecessário, CVA para variantes em vez de ternários na `className`, `cn()`, componentes shadcn existentes antes de criar, `aria-label` em botão só com ícone, sem `console.log` de depuração).

### O passo de documentação

Quando o comportamento mudou, atualize na mesma fase: `AGENTS.md` (estrutura, quando surgir pasta ou arquivo importante novo), `docs-rastreio.md` (se mexeu no rastreio), um `docs/<assunto>.md` novo se houver passo manual (rodar migração, configurar algo no Supabase). "Nenhuma mudança de docs necessária" é um resultado válido; diga isso no PR com o motivo.

### Ao fim de cada fase

`pnpm lint && pnpm exec tsc --noEmit`, os testes dos arquivos tocados, a migração aplicada duas vezes com as sondas de RLS, a passagem do fluxo da fase no navegador com capturas, e os critérios de aceite marcados no rascunho.

---

## Fase 7 — Verificação final (código + navegador) — A PORTA DO NAVEGADOR

Quando todas as fases terminarem, faça uma passagem **completa**. A execução não termina enquanto esta fase não rodou inteira e as capturas não estão salvas.

A parte do navegador (7b a 7d) só pode ser pulada declarando, na resposta e no PR, que a mudança **não tem nenhuma superfície verificável no navegador** (só docs, só configuração de agentes) e por quê. "É pequeno", "os tipos passaram" e "li o código" **não** são motivos.

Salve as capturas com nomes que digam o que mostram:

- Numa thread de projeto na nuvem: `/mnt/project-files/evidencias/<assunto>/<rotulo>.png`
- Localmente: `.evidencias/<assunto>/<rotulo>.png` (fora do git)

### 7a. Código

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm test            # se já houver Vitest
pnpm build           # se quebra aqui, quebra no deploy
```

Mais, se houve migração: aplicar duas vezes no banco descartável e rodar `supabase/testes/`. Qualquer vermelho bloqueia o PR.

### 7b. Navegador — caminhos felizes

- **Onde:** `pnpm build && pnpm start` (ou `pnpm dev`) em segundo plano, e **Playwright** num contexto isolado (`require('playwright')`, `chromium.launch()`, já instalado na nuvem), nunca o navegador pessoal do usuário. Capturas que o usuário vai ver com `deviceScaleFactor: 2`.
- **Telas logadas:** com a conta de teste do usuário (Fase 5): entre em `/auth/login` com telefone e PIN pelo Playwright e guarde a sessão com `context.storageState()` fora do repositório.
- Percorra **todos** os fluxos dos critérios de aceite, em **desktop (1440×900) e celular (390×844)**, com **cada perfil** que a mudança toca. Uma captura por estado relevante.

### 7c. Navegador — caminhos tristes

Rode **toda linha aplicável**. Diga quais não se aplicam e por quê. Capture cada estado de falha tratado.

| # | Sonda | O que conferir |
| --- | --- | --- |
| 1 | **Sem sessão** | Toda rota nova de `(dashboard)` deslogado vai para `/auth/login`; toda rota de API nova responde 401 sem sessão (o middleware não cobre `/api/`) |
| 2 | **Perfil errado** | Um `motorista` ou `financas` abrindo a página ou chamando a API de admin é barrado no servidor (403), não só escondido no menu; corpo adulterado (`perfis`, `user_id`, id de outro motorista) é recusado ou ignorado |
| 3 | **RLS direta** | Com a chave pública e a sessão de um motorista, `supabase.from(...)` no console do navegador não lê nem escreve o que não deve (pedidos de outro, `usuarios` de outro, `localizacoes` de outro) |
| 4 | **Usuário inativo** | Não age nem vê o que um ativo vê |
| 5 | **Entrada ruim** | Vazio, só espaços, muito longo, acentos e emoji, CPF/CNPJ/telefone/CEP inválidos, número negativo ou zero, data no passado quando não pode, HTML/script no texto (aparece como texto, nunca executa) |
| 6 | **Clique duplo e reenvio** | Enviar duas vezes, voltar e reenviar, recarregar no meio: nada duplicado; botão desabilitado enquanto envia |
| 7 | **Falha do servidor ou de serviço externo** | Supabase com erro, busca de CEP fora do ar, sem as variáveis: Sonner com mensagem amigável em português, sem tela branca nem erro técnico vazado |
| 8 | **Geolocalização e tempo real** (quando houver) | Permissão negada, GPS indisponível, sem internet e volta; atualização chega em outra aba; nada de inscrição duplicada ao navegar |
| 9 | **Datas e fuso** | Virada do dia em São Paulo (23h30 e 00h30), `?data=` inválida na URL, dia sem pedidos |
| 10 | **Sessão expirada** | Sair numa aba e agir na outra: vai para o login, nada gravado pela metade |
| 11 | **Celular** | 390 px: nada cortado, Dialog/Sheet cabem, alvos de 44 px, teclado não cobre o campo, sem rolagem lateral, quadro de pedidos utilizável |
| 12 | **Teclado e leitor de tela** | Tab em ordem visível, foco aparente, rótulos nos campos, `aria-label` nos botões só com ícone, contraste suficiente |
| 13 | **Estados da tela** | Vazio que orienta, carregando sem pulo de layout, erro perto de onde aconteceu, texto longo sem estourar |
| 14 | **Console e rede** | Nenhum erro ou aviso novo no console (nem de hidratação); nenhuma requisição falhando em silêncio; nenhuma chave nem dado pessoal de outra pessoa nas respostas |

Para cada caminho triste que falhar: corrija (volte à Fase 6 com um teste novo, se for lógica) e rode a matriz de novo.

### 7d. Qualidade visual (só quando houve tela)

Compare com o resto do app: componentes shadcn, tokens de `globals.css` (nada de cor solta), espaçamentos e raios iguais aos das outras telas, ícones Lucide, estados vazio/carregando/erro, celular. Corrija toda diferença material dentro do escopo e refaça as capturas. Tire pares antes/depois.

---

## Fase 8 — Push + PR contra master

`git push -u origin <branch>` (com novas tentativas em erro de rede). Abra o PR com `gh api repos/Edwsilva/moveTrack/pulls -f title=... -f head=<branch> -f base=master -f body=...` (ou contra a branch do PR do qual este depende, dizendo isso).

**Título:** curto, em português, no estilo dos anteriores: `feat(pedidos): agendar viagem para data futura (MOV-9)`.

**Corpo:**

- **O que muda** — em linguagem de quem usa, com os arquivos principais
- **Antes de testar** — todo passo manual (rodar a migração `NNN_...sql` no SQL Editor, configurar algo), na ordem
- **Como testar** — roteiro numerado: a tela, o perfil (admin, motorista…), a ação, o resultado esperado. Cobre os caminhos felizes da 7b **e** os tristes da 7c
- **Como foi verificado** — a saída resumida do último lint/tipos/testes/build, a matriz 7c com cada linha (✓ ou "não se aplica, porque…"), e o que **não** foi testado e por quê (por exemplo, "não testado contra o Supabase real")
- **Docs** — o que mudou, ou "nenhuma mudança necessária porque…"
- **Decisões tomadas** — as respostas da Fase 2
- As capturas (o GitHub só mostra imagens enviadas a ele; se não puder enviá-las, diga onde estão e mostre-as na resposta)

Depois de criar: atribua o PR ao usuário e peça a revisão dele, se o ambiente permitir. Se houver checagens (deploy da Vercel, CI), acompanhe; se falharem, leia o log, corrija e empurre.

**O executar não faz merge.** Só com o OK explícito do usuário. Com o OK: confira que as checagens estão verdes, que a branch está em dia com `master` e que os passos "Antes de testar" (a migração no Supabase) já foram feitos, porque o código novo pode depender deles.

---

## Fase 9 — Entrega com evidências (OBRIGATÓRIO)

- Numa thread de projeto: anexe as capturas de `/mnt/project-files/evidencias/<assunto>/` à mensagem.
- No terminal: embuta com `![legenda](caminho/absoluto.png)`.

A mensagem final contém, nesta ordem:

1. Uma linha de veredito: o que foi feito, que as verificações estão verdes, e o link do PR.
2. As capturas dos caminhos felizes (uma por critério de aceite), com legenda.
3. As capturas dos caminhos tristes exercitados.
4. Se houve tela: pelo menos um par antes/depois.
5. A saída resumida do último lint/tipos/testes/build.
6. O que ficou de fora e o que o usuário precisa fazer antes de testar (a migração, por exemplo).

O **único** substituto para as capturas é a declaração explícita: "Sem superfície de tela para verificar porque <motivo>".

---

## Fase 9.5 — Revisão independente

### Modo padrão — oferecer

Ofereça, em uma linha, rodar o `/blindar` sobre o PR. A escolha é do usuário.

### Modo `--auto` — escolher o nível

Só depois das Fases 0 a 9 completas. Escolha o nível **mais leve que o risco medido permite**:

| Nível | Depois das portas do executar | Quem corrige |
| --- | --- | --- |
| **0 — só o executar** | nada mais | — |
| **1 — uma revisão independente** | um subagente novo, só leitura, revisa o diff inteiro | o executar, com teste antes |
| **2 — `blindar` independente** | um subagente novo roda o `blindar` completo no PR | o `blindar`, com teste antes |

**Pisos** (meça pelo diff contra `master`, nunca pela impressão):

| Sinal no diff ou na execução | Nível mínimo |
| --- | --- |
| Qualquer mudança de comportamento além de texto ou docs; ou defeito achado e corrigido na Fase 7 | 1 |
| Comentário de revisão aberto no PR (humano ou robô) | 1 |
| Regras de agentes: `.claude/**`, `AGENTS.md`, `CLAUDE.md` | 1 |
| Migração, esquema, RLS, gatilhos, funções SQL | 2 |
| Autenticação, sessão, perfis, `src/middleware.ts`, `src/lib/supabase*.ts`, `pin-utils.ts`, uso de `createAdminClient` | 2 |
| Rotas de API novas ou que mudam quem pode o quê | 2 |
| Localização e tempo real, dados pessoais (CPF, CNPJ, telefone, endereço), finanças, exclusões | 2 |
| Configuração de build: `next.config.ts`, `package.json` (dependências), `tsconfig.json`, `eslint.config.mjs` | 2 |
| Peça compartilhada por muitas telas (`globals.css`, `layout.tsx`, `sidebar*`, `header.tsx`, `src/components/ui/*`, `src/lib/types.ts`) | 2 |
| Diff grande (mais de ~400 linhas ou 10 arquivos de código, sem contar `pnpm-lock.yaml`) ou fluxo novo em várias telas | 2 |

Nível 0 só para o trivial: só texto ou docs, nenhum piso, nada achado na Fase 7. Na dúvida, suba. Registre o nível e os pisos conferidos no PR e na resposta antes de começar.

**Nível 1.** Despache um subagente novo (nunca você mesmo) com: o PR, as SHAs de base e topo, os critérios de aceite, o fora-do-escopo, as decisões do usuário, as evidências, a tabela de pisos e a sua medição, e os comentários já existentes no PR. Ele **não** edita nem publica. Peça um veredito (Aprovar / Aprovar com ressalvas / Pedir mudanças) e achados por gravidade com `arquivo:linha`, cenário de falha e correção mínima. Corrija cada achado confirmado você mesmo, com teste antes, refaça as verificações afetadas, empurre e devolva ao **mesmo** revisor (no máximo duas re-revisões). Achado `bloqueador`/`alto`, ou num domínio de piso 2, sobe para o Nível 2.

**Nível 2.** Leia `.claude/skills/blindar/SKILL.md` inteiro, salve um briefing (alvo, intenção, evidências, comentários do PR como candidatos) e despache um subagente novo para rodar o `blindar` completo. O briefing já responde: pode empurrar correções para a branch do PR (com teste antes), pode publicar o veredito como comentário de revisão no PR, devolve bifurcações de produto em vez de perguntá-las, e **nunca faz merge**. Enquanto ele for dono da branch, você não escreve nela. Quando ele voltar com Aprovar sem `bloqueador`/`alto`, confira os artefatos e atualize sua cópia da branch.

**Depois:** entregue o nível e os motivos, as evidências dos dois, o veredito, as correções e o que falta. Termine pedindo o OK para o merge. Se não houver como criar subagentes, diga que a revisão independente ficou bloqueada; auto-revisão não substitui.

---

## Regras duras

- **Lógica de domínio não entra sem teste que falhou antes** (com Vitest aprovado pelo usuário; sem ele, registre a lacuna). Tela entra só depois de vista renderizada.
- **Todo passo termina com verificação e commit.**
- **A passagem completa no navegador (Fase 7) é obrigatória**, num contexto isolado, com cada perfil que a mudança toca, desktop e celular.
- **Nenhuma resposta final sem as capturas** (ou a declaração de que não há superfície).
- **Acesso se confere no servidor e no banco.** Esconder no menu não conta.
- **Nunca altere a autenticação nem troque bibliotecas** (`CLAUDE.md`).
- **Nada de dados de teste no Supabase real sem o OK do usuário.**
- **Migração nova é idempotente, com RLS, testada duas vezes num banco descartável e nunca editada depois de aplicada.**
- **Um assunto, uma branch, um PR.** Bug sem relação achado no caminho vira uma linha na resposta, não um commit aqui.
- **A base é `master`, e o merge é do usuário.**

## Sinais de alerta — pare e replaneje

- Você está usando uma API do Next de memória sem ter lido o guia em `node_modules/next/dist/docs/`.
- Quatro passos adiante e nenhum teste rodou (em trabalho com lógica).
- Um teste passou de primeira.
- Você está "consertando" o teste para caber no código.
- Regra de negócio apareceu dentro de um componente de `_components/`.
- Uma rota de API nova que não confere o perfil, ou que confia em `perfis`/`user_id` vindos do corpo.
- `createAdminClient` num arquivo com `"use client"`, ou `SUPABASE_SERVICE_ROLE_KEY` numa variável `NEXT_PUBLIC_`.
- Uma tabela nova sem RLS, ou um número de migração que já existe em outro PR.
- Você mexeu em `middleware.ts`, `supabase-middleware.ts`, `/auth/*` ou `pin-utils.ts`.
- `any`, `alert()`, `console.log` de depuração ou validação à mão no diff.
- Você vai responder sem ter rodado a Fase 7, ou sem as capturas.
- Você está prestes a fazer merge sem o OK do usuário.

### Desculpas que significam que você está pulando a porta do navegador

| Desculpa | Realidade |
| --- | --- |
| "É uma mudança pequena de tela" | Mudanças pequenas quebram o celular e a acessibilidade. Rode a 7b e as linhas aplicáveis da 7c. |
| "O lint e os tipos passaram" | Eles não renderizam pixels nem exercitam perfil e erro. |
| "Li o código com cuidado" | Ler não é rodar. |
| "Sem o Supabase não dá para testar" | Teste o que dá (login, redirecionamentos, 401 das APIs, estados de erro) e peça a conta de teste para o resto. |

## Critério de pronto

- [ ] Corpo do PR com contexto, critérios marcados, plano, caminhos tristes, decisões e roteiro de teste
- [ ] Todas as fases completas e verificadas uma a uma
- [ ] `pnpm lint`, `pnpm exec tsc --noEmit`, testes (se houver) e `pnpm build` limpos
- [ ] Migrações (se houver) aplicadas duas vezes num banco descartável, com sondas de RLS passando
- [ ] Matriz 7c rodada, cada linha aplicável passando ou corrigida
- [ ] Passagem completa no navegador, desktop e celular, por perfil, ou declaração de que não há superfície
- [ ] Capturas na resposta final
- [ ] PR aberto contra `master` (ou a branch da qual depende), citando a issue do Linear
- [ ] Docs atualizados, ou "nenhuma mudança necessária" com motivo
- [ ] Passos manuais descritos em "Antes de testar"
- [ ] Padrão: `/blindar` oferecido. `--auto`: nível escolhido, registrado, executado e relatado
- [ ] Nenhum merge sem o OK explícito do usuário
