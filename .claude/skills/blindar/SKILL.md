---
name: blindar
description: Revisão adversarial de um PR, branch, intervalo de commits, árvore de trabalho ou área do moveTrack, seguida da correção dos achados confirmados com teste antes, até um veredito limpo. Use para "blindar", "harden", "revisa esse PR", "revisão adversarial", "revisa e corrige", "QA antes do merge". Junta o contexto do projeto (Next 16, Supabase/RLS, perfis, CLAUDE.md), revisores por lente em paralelo, passagem no navegador com caminhos felizes e tristes, e uma porta de reproduzir ou refutar. Corrige e empurra para a branch do PR, mas nunca faz merge. Padrão: zero issues novas.
---

# Blindar — revisão adversarial de código e funcionamento até um veredito

Esta skill é o **orquestrador de revisão** do moveTrack, e ela fecha o ciclo. Onde o `executar` (`.claude/skills/executar/SKILL.md`) constrói uma mudança até um PR pronto, o `blindar` pega uma mudança (ou uma área), tenta quebrá-la, no código e no app rodando, e **corrige o que achar**, revisando de novo depois de cada rodada até o veredito ficar limpo e a branch poder ser mesclada.

Ele **corrige na branch em revisão**. Não abre um PR por achado nem empurra o resto para depois. A única coisa que não corrige sozinho é funcionalidade nova ou bifurcação de produto: isso é **perguntado** ao usuário (§8a).

## Como este repositório funciona (leia antes de tudo)

- **O que é:** gestão de entregas (água) e rastreamento de veículos. Perfis em `usuarios.perfis` (exatamente 1 por usuário): `admin`, `motorista`, `financas`, `user`; `usuarios.status`: `ativo`, `inativo`.
- **Regras do projeto:** `CLAUDE.md` e `AGENTS.md` são a régua de padrões (DDD, TypeScript estrito sem `any`, shadcn + Tailwind + CVA, Lucide, react-hook-form + Zod, Sonner, Server Components por padrão, ordem de imports, funções curtas). **Nunca altere a autenticação nem troque bibliotecas**, nem para corrigir um achado: se a correção exigir isso, é decisão do usuário (§8a, grupo 3).
- **Next 16.2** com App Router (o `AGENTS.md` diz 15; o `package.json` manda). Um achado sobre API do Next só vale depois de conferido em `node_modules/next/dist/docs/`. O middleware ainda é `src/middleware.ts`.
- **pnpm:** `pnpm install --frozen-lockfile`, `pnpm dev`, `pnpm build`, `pnpm start`, `pnpm lint`, `pnpm exec tsc --noEmit`. Testes: `pnpm test` (Vitest) **se** o repositório já o tiver; hoje não tem.
- **Autenticação:** telefone + PIN (`src/lib/pin-utils.ts`: e-mail sintético `<telefone>@movetrack.local`, senha = SHA-256 do PIN); rotas públicas `/auth/login`, `/auth/pin`, `/auth/callback`, `/auth/update-password`; `src/lib/supabase-middleware.ts` manda quem não tem sessão para `/auth/login`. O middleware **não** cobre `/api/`: cada rota de API confere a sessão sozinha.
- **Supabase:** clientes só por `src/lib/supabase.ts` (navegador), `supabase-server.ts` (servidor), `supabase-middleware.ts`, `supabase-admin.ts` (`SUPABASE_SERVICE_ROLE_KEY`, ignora a RLS). Realtime em `localizacoes` e `eventos_base`.
- **Migrações:** `supabase/migrations/NNN_assunto.sql`, numeradas, aplicadas à mão no SQL Editor. As antigas não são idempotentes e a sequência hoje **não roda do zero** (a `011` conflita com a `009` no índice de `cpf`). Migração nova precisa ser idempotente.
- **Banco real:** não há projeto de QA conhecido. **Presuma que o Supabase do `.env.local` é produção**: nada de gravar, criar conta ou apagar lá sem o OK do usuário nesta execução.
- **Estrutura DDD por recurso:** `src/app/(dashboard)/<recurso>/{page.tsx,_components,_hooks,_domain,_data}`, APIs em `src/app/api/<recurso>/route.ts` (com `_shared.ts`). Menu por perfil em `src/components/sidebar-content.tsx` (só visual).
- **Trabalho no Linear** (time `MOV`). PRs citam `MOV-n`.
- Quem lê o resultado é o Eduardo e um colega: relatório em português claro.

## O pipeline

```
0. Triagem da entrada              ← PR / branch / intervalo / árvore de trabalho / área
1. Delimitar a superfície          ← o diff exato + os comportamentos a exercitar
2. Contexto + régua                ← CLAUDE.md, AGENTS.md, código de referência
3. Checkout + ambiente + conflitos ← código em disco e rodando; branch em dia com a base
4. Revisão estática                ← lentes em paralelo + adversarial (só leitura)
5. Revisão funcional               ← OBRIGATÓRIA no navegador: felizes + tristes + visual + acessibilidade + segurança
6. Confirmar · deduplicar · gravidade ← todo achado reproduz; mata falsos positivos
7. Veredito + relatório
8. Ciclo de correção (recursivo)   ← [teste que falha → corrige → push → re-revisa] até o veredito limpo
9. Entrega + veredito + evidências ← branch limpa e empurrada; capturas na resposta; revisão no PR (com OK)
```

Regra dura: **não pule uma fase** sem dizer no relatório qual e por quê.

> **Quatro portas nunca são opcionais.**
>
> - **Fase 3, conflitos** — se a branch conflita com a base, você resolve, verifica e **empurra** a resolução.
> - **Fase 5** — a passagem adversarial no navegador. Só se pula se a mudança não tiver nenhuma superfície com comportamento (só docs, comentários, configuração de agentes), declarando isso.
> - **Fase 6** — todo achado é **reproduzido ou confirmado** antes de motivar correção.
> - **Fases 8 e 9** — o ciclo roda até o veredito limpo, cada correção tem **teste antes** (ou, para tela, captura antes/depois) e está **empurrada**, e a resposta traz o veredito e as evidências.
>
> O `blindar` **nunca faz merge**.

---

## Fase 0 — Triagem da entrada

| Forma da entrada | Primeiro movimento |
| --- | --- |
| Número ou URL de PR | `gh api repos/Edwsilva/moveTrack/pulls/<n>` (base, topo, branch) e `.../pulls/<n>/files`. **Puxe os comentários existentes**, humanos e de robôs: `.../pulls/<n>/reviews`, `.../pulls/<n>/comments`, `.../issues/<n>/comments`. Eles alimentam a Fase 4d. Note a **base** do PR: alguns PRs se apoiam em outro PR, não em `master`. |
| Issue do Linear (`MOV-n`) | Leia a issue; ache o PR ou a branch que a implementa; revise contra os critérios dela. |
| Nome de branch | Diff contra a base comum (`git merge-base origin/master <branch>`). |
| Intervalo de commits ou SHA | `git diff A..B`. |
| Árvore de trabalho | `git status` + `git diff` (preparado e não preparado). |
| "Revisa a área X" (sem diff) | **Revisão de área**: o código atual em `master` daquela área e o comportamento dela rodando são a superfície. |
| Uma lista de **achados herdados** | **A lista não é a superfície.** Resolva para onde ela aponta e faça a triagem disso pelas linhas acima. Achados herdados são o piso, nunca o teto. Modo `completo` é o padrão; `reparo` (corrigir só a lista) só se pedido **com essas palavras**, e limita só o conjunto de correções. |

Diga em 2 ou 3 frases: o que você tem, a superfície, se há diff ou é revisão de área, e (para PR) que vai oferecer publicar a revisão no fim.

---

## Fase 1 — Delimitar a superfície

- **Eixo do código** — os arquivos e trechos exatos (`git diff --stat`, depois o diff inteiro), ou os arquivos da área.
- **Eixo do comportamento** — tudo que a superfície muda para quem usa ou para o sistema: telas, formulários, rotas de API, regras de acesso, RLS, tempo real, mapa. É a lista que a Fase 5 vai exercitar, tirada do diff e dos critérios do PR ou da issue.

Escreva um **mapa da superfície** curto: arquivos, comportamentos, perfis envolvidos, convenções em jogo, e as áreas de maior risco (autenticação e perfis, chave de serviço, RLS e migração, localização, dados pessoais, finanças). Essas recebem o peso adversarial maior.

---

## Fase 2 — Contexto + régua

Revise **contra os padrões do próprio projeto**. Leia:

1. `CLAUDE.md`, `AGENTS.md` (e `docs-rastreio.md` se a superfície for rastreio).
2. O **código de referência** que a mudança deveria espelhar: `src/lib/supabase*.ts`, `src/app/api/usuarios/route.ts` (checagem de sessão e perfil), o recurso com DDD completo mais próximo (`pedidos/` quando estiver na base; senão `clientes/`), a migração mais recente com RLS. Desviar do padrão estabelecido é, por si, um achado.
3. Os testes da área, se houver.
4. Para qualquer API do Next: o guia em `node_modules/next/dist/docs/`.

Saída: uma nota "o que é correto aqui", a régua da Fase 4.

---

## Fase 3 — Checkout + ambiente + conflitos

O `blindar` **escreve na branch em revisão** (conflitos e correções) e **empurra**. Nunca escreve em `master`.

- `git fetch origin <branch-do-PR> <base>`. Localmente, com outro trabalho em andamento, use um worktree (`git worktree add ../moveTrack-revisao-<n> origin/<branch-do-PR>`).
- **Para onde empurrar:** para a branch do PR (`git push origin HEAD:<branch-do-PR>`). Se o ambiente só deixa empurrar para outra branch (a branch designada de uma sessão na nuvem), abra as correções como um PR **para a branch do PR**, ou peça ao usuário permissão de empurrar nela. Nunca crie uma branch com o mesmo nome em outro lugar.
- `pnpm install --frozen-lockfile`, depois `pnpm build && pnpm start` (ou `pnpm dev`) em segundo plano. Sem `.env.local`, valores falsos (`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=teste`) sobem o app: dá para exercitar login, redirecionamentos, 401 das APIs e estados de erro, não as telas logadas.
- **Contas de teste:** peça ao usuário um telefone + PIN de cada perfil que a superfície toca (pelo menos um `admin` e um `motorista`), ou um projeto Supabase de teste. Nunca use contas reais de motoristas ou clientes, e apague o que criar (com o OK do usuário).
- **Banco descartável** para migrações e RLS: Postgres local (`/usr/lib/postgresql/16/bin` na nuvem, ou `docker run --rm -e POSTGRES_PASSWORD=x -p 54329:5432 postgres:16`), preparado com `supabase/testes/base/auth_minimo.sql`, migrações em ordem (enquanto a `011` não rodar do zero, pule-a e diga isso).

### Resolver conflitos com a base (proativo)

```bash
git fetch origin <base>
git merge origin/<base>      # merge, não rebase: nunca reescreva uma branch publicada nem use force push
# resolva mantendo AS DUAS intenções; migrações: se dois PRs usaram o mesmo número, renumere a desta branch
git add <arquivos> && git commit
pnpm lint && pnpm exec tsc --noEmit && pnpm build
git push origin HEAD:<branch-do-PR>
```

Se o conflito for genuinamente ambíguo (dois comportamentos reais colidem), **pare e pergunte**. Se há migração na superfície, aplique-a **duas vezes** no banco descartável; uma que não roda de novo sem erro é bloqueador.

---

## Fase 4 — Revisão estática (lentes + adversarial)

Só leitura: você constrói cenários de falha, não corrige ainda.

### 4a. Primeiro, as checagens baratas

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm build
pnpm test        # se houver Vitest
```

Qualquer vermelho é achado com prova. **Lógica de domínio sem teste** (`_domain/`, schemas, checagem de perfil nas APIs) é um achado de `lacuna de teste`.

### 4b. Revisores por lente, em paralelo

Despache subagentes novos **em paralelo** (uma mensagem, várias chamadas), cada um com uma lente, o diff, a nota da Fase 2 e o pedido de achados estruturados (`arquivo:linha`, cenário de falha concreto, correção mínima, confiança). Eles não editam nada.

| Lente | Quando |
| --- | --- |
| Correção (faz o que promete, em todos os caminhos) | Sempre |
| Testes (o que deveria estar coberto e não está) | Sempre |
| Padrões do projeto (`CLAUDE.md`, `AGENTS.md`, código de referência) | Sempre |
| **Adversarial** (cenários de ataque e de falha) | Diff ≥ ~50 linhas **ou** toca autenticação, perfis, chave de serviço, localização, dados pessoais |
| Segurança (acesso, RLS, segredos, injeção, XSS) | Toca rotas de API, entrada do usuário, checagem de perfil, `createAdminClient` |
| Banco e migração (idempotência, RLS, `security definer`, chaves estrangeiras, `on delete`) | Toca `supabase/` |
| Confiabilidade (erros, operação pela metade, serviço externo fora, Realtime) | Toca APIs que gravam em mais de uma tabela, CEP, geolocalização, Realtime |
| Desempenho e experiência (consultas por tela, N+1, renderizações, celular) | Toca consultas, listas, quadro de pedidos, mapa |
| Simplicidade | Sempre, como passagem final |

Em diffs grandes ou sensíveis, rode também as skills embutidas `/code-review` e `/security-review` como reforço independente.

### 4c. A lista do moveTrack (o que revisores genéricos não veem)

| Lente | O que confirmar | Uma falha é |
| --- | --- | --- |
| **Acesso no servidor** | Toda rota de API confere `auth.getUser()` (401) e o perfil em `usuarios.perfis` do próprio usuário (403); toda página restrita barra no servidor, não só no menu; perfil, `user_id` e `motorista_id` nunca vêm do corpo; ninguém muda o próprio perfil; usuário `inativo` não age | bloqueador |
| **RLS** | Toda tabela nova com RLS ligada e política para cada operação; o motorista só lê e escreve o que é dele; política `using (true)` só onde ler tudo é intencional (e dito) | bloqueador |
| **Chave de serviço** | `createAdminClient` só em código de servidor, depois de conferir quem pede, e só para o que a RLS não permite; nunca em `"use client"` nem em `NEXT_PUBLIC_` | bloqueador |
| **Autenticação intocada** | Nada mudou em `middleware.ts`, `supabase-middleware.ts`, `/auth/*`, `api/auth/*`, `pin-utils.ts` sem pedido explícito do usuário | bloqueador |
| **Migração** | Arquivo novo com número livre (confira `master` e os PRs abertos), idempotente, roda duas vezes, RLS presente, `security definer` com `set search_path = ''`, `on delete` certo, passo manual descrito no PR | bloqueador |
| **Operação pela metade** | Gravação em duas tabelas desfaz a primeira se a segunda falhar, ou vai numa função SQL | alto |
| **Validação** | Um schema Zod em `_domain/` usado no formulário **e** na API (`safeParse`, 400 em português); nada de validação à mão | alto |
| **Erros e feedback** | Todo erro tratado; Sonner em português; mensagem crua do Postgres nunca chega à tela; nada de `alert()` | alto |
| **Dados pessoais** | CPF, CNPJ, telefone, endereço e localização só para quem precisa; nada em `console.log`, URL ou resposta de outra pessoa | alto |
| **Next 16** | APIs usadas como o guia descreve (`cookies()`/`headers()` assíncronos, `params` como Promise); nada copiado de versões antigas | alto |
| **Datas** | Dia e "hoje" no fuso `America/Sao_Paulo`; `?data=` inválida tratada | médio (alto se some ou duplica pedido) |
| **DDD e TypeScript** | Regra de negócio fora de componentes; tipos em `_domain/` ou `lib/types.ts`; sem `any`, sem cast desnecessário; `interface` para objetos; imports em ordem; sem imports mortos | médio |
| **UI** | Componentes shadcn existentes, CVA para variantes (não ternários na `className`), `cn()`, ícones Lucide, cores pelos tokens de `globals.css`, `aria-label` em botão só com ícone, celular primeiro | médio |
| **Textos** | Português do Brasil, sem erro de digitação ou acentuação, o mesmo nome para a mesma coisa | médio |
| **O PR diz a verdade** | O corpo traz como foi verificado, o roteiro de teste e os passos manuais. "Verificado" sem evidência é um achado | alto |

### 4d. Comentários já existentes no PR

Cada comentário (humano ou robô) é um **candidato**: passa pela mesma porta da Fase 6, é deduplicado com os seus, e o que você refutar fica registrado como "levantado por <quem>, refutado (<motivo>)".

### 4e. Juntar e deduplicar

Mesmo arquivo, linha e causa = um achado, com as lentes que o levantaram. Ainda não relate.

---

## Fase 5 — Revisão funcional no navegador — A PORTA DO NAVEGADOR

Navegador **isolado**: Playwright (`require('playwright')`, `chromium.launch()`) contra `http://localhost:3000`, ou contra um deploy de prévia se houver. Nunca o navegador pessoal do usuário. Capturas que o usuário vai ver com `deviceScaleFactor: 2`. Para telas logadas, entre pelo `/auth/login` com a conta de teste e guarde `context.storageState()` fora do repositório, um arquivo por perfil.

Evidências:

- Thread de projeto na nuvem: `/mnt/project-files/evidencias/blindar-<alvo>/<rotulo>.png`
- Local: `.evidencias/blindar-<alvo>/<rotulo>.png` (fora do git)

Isto é **uso adversarial**: "o que quebra isto", não "o caminho feliz funciona". Capture na hora.

### 5a. Caminhos felizes

**Todo** comportamento da Fase 1 e todo critério do PR, em desktop (1440×900) e celular (390×844), com **cada perfil** envolvido.

### 5b. Caminhos tristes (toda linha aplicável, não uma amostra)

| # | Sonda | O que conferir |
| --- | --- | --- |
| 1 | **Sem sessão** | Rota de `(dashboard)` vai para `/auth/login`; rota de API responde 401 (chame com `fetch` sem cookies) |
| 2 | **Perfil errado** | `motorista`/`financas`/`user` abrindo a tela ou chamando a API de admin é barrado no servidor (403); corpo adulterado (`perfis`, `user_id`, id de outro) recusado ou ignorado |
| 3 | **RLS direta** | Com a chave pública e a sessão de um motorista, `supabase.from(...)` no console não lê nem escreve o que não deve |
| 4 | **Usuário inativo** | Não age nem vê o que um ativo vê |
| 5 | **Entrada ruim** | Vazio, só espaços, muito longo, acentos e emoji, CPF/CNPJ/telefone/CEP inválidos, número negativo ou zero, data impossível, HTML/script (aparece como texto) |
| 6 | **Clique duplo e reenvio** | Duplo envio, voltar e reenviar, recarregar no meio: nada duplicado |
| 7 | **Falha do servidor ou de serviço externo** | Erro do Supabase, CEP fora do ar, sem variáveis: Sonner amigável, sem tela branca nem detalhe técnico |
| 8 | **Geolocalização e tempo real** | Permissão negada, GPS indisponível, sem internet e volta, atualização em outra aba, sem inscrição duplicada |
| 9 | **Datas e fuso** | Virada do dia em São Paulo, `?data=` inválida, dia vazio |
| 10 | **Sessão expirada** | Sair numa aba e agir na outra |
| 11 | **Celular** | 390 px: nada cortado, Dialog/Sheet cabem, alvos de 44 px, sem rolagem lateral |
| 12 | **Teclado e leitor de tela** | Tab em ordem visível, foco aparente, rótulos, `aria-label`, contraste |
| 13 | **Estados da tela** | Vazio, carregando, erro, texto longo |
| 14 | **Console e rede** | Nenhum erro novo (nem de hidratação); nenhuma requisição falhando em silêncio; nenhum segredo nem dado pessoal de outra pessoa nas respostas |

Diga quais linhas não se aplicam e por quê. Sonda que o app trata bem **não** é achado: registre como "verificado robusto".

### 5c. Qualidade visual e acessibilidade (quando há tela)

Componentes e tokens do projeto, coerência com as outras telas, estados, foco, contraste, celular. É caça a defeito, não redesenho (para isso existe o `/polimento`).

---

## Fase 6 — Confirmar · deduplicar · gravidade

Cada candidato passa por isto **antes** do relatório:

1. **Reproduzir ou confirmar.** Código: siga o caminho real e prove que a falha é alcançável (`arquivo:linha`; para lógica, um teste que falha). Funcionamento: a captura. **O teste de reprodução é o teste vermelho que abre a correção na Fase 8.** Sem reprodução: `confiança: especulativa` com o motivo, ou descarte.
2. **Tentar refutar.** Outra checagem já cobre? A entrada não chega lá? É intencional (dito no `CLAUDE.md`, no `AGENTS.md` ou no PR)?
3. **Deduplicar.**
4. **Classificar:**
   - **Gravidade:** `bloqueador` (bug num caminho real, furo de acesso ou de RLS, segredo exposto, migração que não roda de novo, perda de dados, autenticação alterada, dado pessoal vazado) · `alto` · `médio` · `detalhe`.
   - **Confiança:** `confirmado` · `provável` · `especulativo`.

---

## Fase 7 — Veredito + relatório

Em português. É também a **lista de trabalho da Fase 8**, um documento vivo.

```
## Veredito
<Pedir mudanças / Aprovar com ressalvas / Aprovar> — <uma frase de por quê>

## Escopo revisado
PR/branch/área, superfície de código, comportamentos e perfis exercitados, o que ficou de fora.

## O que está sólido
Convenções e fluxos conferidos, incluindo as sondas "verificado robusto".

## Achados — Código
- [ ] **B1 · bloqueador · confirmado** — <título>
  - **Origem:** desta revisão | comentário do PR (<quem>) | herdado (<de quem>)
  - **Onde:** `src/.../arquivo.ts:123`
  - **Por quê:** a falha e o caminho até ela (a convenção que quebra)
  - **Evidência:** o teste que falha / o trecho, ou `especulativo` + motivo
  - **Correção:** o que o ciclo vai fazer e o teste que vai fixá-la
  - **Situação:** aberto → corrigido (<commit>)

## Achados — Funcionamento
- [ ] **A1 · alto · confirmado** — <título> · Onde · Como reproduzir · Evidência (captura) · Correção

## Cobertura no navegador
Caminhos felizes por perfil e as linhas da 5b (✓ robusto / ✗ achado / não se aplica, porque…).

## Observado, não corrigido   (§8a, grupo 2)
## Decisões para você         (§8a, grupo 3)
## Não verificado
## Encerramento
Issues abertas: <n> (esperado: 0).
```

- **Pedir mudanças** — há `bloqueador` ou `alto` aberto.
- **Aprovar com ressalvas** — só restam `médio`/`detalhe`.
- **Aprovar** — nada material. É a condição de saída do ciclo.

---

## Fase 8 — Ciclo de correção (recursivo)

Assim que o relatório existir, **comece a corrigir**, sem esperar ser pedido.

### 8a. Separar os achados — o ciclo fecha aqui

Cada achado vai para exatamente um grupo:

1. **Corrige agora** — o padrão. Correção delimitada, dentro da convenção, sem decisão de produto: a checagem de perfil que faltou, a política de RLS do `update`, o `safeParse` na API, o Sonner que faltou, um texto com erro. Ordem: bloqueador → alto → médio → detalhe. "Assunto separado", "trabalhoso" e "o autor resolve depois" não são motivos para adiar.
2. **Só documenta** — um detalhe que você **mediu** e é inofensivo. Uma linha em "Observado, não corrigido", com a medição.
3. **Decisão do usuário** — bifurcação real de produto, texto ou acesso com duas respostas defensáveis, algo que o PR já decidiu de outro jeito, **ou qualquer correção que exigiria mexer na autenticação ou trocar biblioteca**. Pergunte (cartão de decisão numa thread de projeto), com uma recomendação e **"corrigir agora" como primeira opção** quando ela existir.

**Zero issues novas é o resultado esperado.** Uma issue (no Linear ou no GitHub) só é aberta quando o usuário disse sim nesta execução **e** o achado não é alcançável daqui (exige credencial, dado de produção, passo manual no painel do Supabase) ou é trabalho grande sem relação com o alvo. Diga `Issues abertas: <n>` no relatório e na resposta.

**Modo `reparo`** (só se pedido com essas palavras): cada linha alterada aponta para um achado herdado; o resto da revisão vai para o relatório, por escrito.

### 8b. Corrigir cada achado com teste antes

1. **VERMELHO** — o teste da Fase 6, que falha hoje.
   - Lógica (`_domain/`, schemas, rotas de API): Vitest, se o repositório tiver. Se não tiver, **pergunte uma vez** ao usuário se pode adicioná-lo (`chore: adiciona Vitest` num commit próprio: `pnpm add -D vitest`, script `"test": "vitest run"`); sem o sim, prove a correção com um script descartável fora do repositório e registre a lacuna no relatório.
   - RLS e migração: um SQL em `supabase/testes/` que assume dois usuários no banco descartável e falha hoje.
   - Fluxo só no navegador: captura "antes" com a falha e "depois" com a correção.
2. **VERDE** — a correção mínima; cada linha alterada aponta para um achado.
3. **ARRUMAÇÃO** — só o que a correção revelou.
4. **VERIFICAÇÃO** — `pnpm lint && pnpm exec tsc --noEmit`, os testes da superfície, o fluxo no navegador com captura; migração aplicada duas vezes.
5. **COMMIT + PUSH** — um commit por achado (`fix: <achado> (blindar B1)`), `git push origin HEAD:<branch-do-PR>`. Marque `corrigido (<sha>)` no relatório.

### 8c. Re-revisar e repetir

Sincronize com a base se ela andou (merge), rode de novo as verificações (incluindo `pnpm build`), e re-revise **só a superfície que se mexeu** (Fases 4 a 6 estreitadas). Correção que introduz achado novo é item novo. Repita até **Aprovar**, ou até todo resto estar num grupo nomeado.

### 8d. Freio do ciclo

Se a **mesma área** volta a quebrar rodada após rodada, ou a correção não fica verde sem ampliar o escopo, **pare e leve ao usuário** o que tentou e as opções. Diga o número de rodadas.

---

## Fase 9 — Entrega + veredito + evidências (OBRIGATÓRIO)

### 9a. Resposta

Em ordem:

1. O **veredito** final.
2. Uma linha: o que o ciclo corrigiu (N achados, M rodadas), branch em dia com a base, empurrada e pronta para merge.
3. As capturas dos caminhos felizes.
4. As capturas antes → depois de cada correção funcional e das linhas da 5b exercitadas.
5. "Não verificado".
6. `Issues abertas: <n>`.
7. O que o usuário precisa fazer antes do merge (rodar a migração no SQL Editor, por exemplo).

Numa thread de projeto, **anexe** as capturas; no terminal, embuta com `![legenda](caminho)`. A única alternativa é declarar "sem superfície com comportamento porque <motivo>".

### 9b. Publicar a revisão no PR (só para PR, com o OK do usuário)

Publicar no GitHub é para fora: mostre o relatório e peça **um** OK explícito (se quem chamou foi o `executar --auto` e o briefing já autorizou, esse é o OK). Depois:

```bash
gh api repos/Edwsilva/moveTrack/pulls/<n>/reviews -X POST \
  -f event=COMMENT -f body="<relatório final: achados, commits que corrigiram cada um, cobertura no navegador>

---
_Generated by [Claude Code](https://claude.ai/code)_"
```

Use `COMMENT` (o autor não pode aprovar o próprio PR). Responda e resolva as conversas que você tratou. **Nunca faça merge.**

### 9c. Limpeza

Pare o servidor, remova o worktree se criou, apague as contas e dados de teste que criou (com o OK do usuário), derrube o banco descartável.

---

## Regras duras

- **O `blindar` corrige; nunca faz merge.** Nunca escreve em `master`, nunca faz force push.
- **Zero issues novas é o padrão.** Corrige aqui, salvo detalhe medido e inofensivo ou bifurcação real (uma pergunta).
- **Conflitos se resolvem proativamente**, por merge, verificando e empurrando.
- **Correção de lógica começa pelo teste.**
- **A passagem no navegador é obrigatória**, isolada, por perfil, desktop e celular.
- **Nenhum achado motiva correção sem confirmação.**
- **Comentários do PR entram como candidatos**, nem confiados cegamente, nem ignorados.
- **A matriz 5b inteira**, na primeira passagem e em cada re-revisão.
- **Autenticação e bibliotecas não se mexem** sem decisão do usuário.
- **Nada de dados de teste no Supabase real** sem o OK do usuário.
- **Publicar no PR exige OK explícito.**

## Sinais de alerta — pare e replaneje

- Revisando sem o código em disco e o app rodando.
- A branch conflita com a base e você está revisando assim mesmo.
- Corrigindo um achado que nunca reproduziu.
- Aplicando a sugestão de um robô sem reproduzi-la.
- Pulou o navegador porque "o lint passou", ou só testou com o perfil `admin`.
- Escreveu a correção antes do teste.
- Decidindo sozinho uma bifurcação de produto.
- Vai abrir issue para algo que podia corrigir agora.
- A correção mexe em `middleware.ts`, `/auth/*` ou `pin-utils.ts`.
- Todos os revisores acharam zero num diff grande de API e RLS: você sondou pouco.

### Desculpas que significam que você está pulando a porta

| Desculpa | Realidade |
| --- | --- |
| "O diff parece limpo" | Ler não é rodar. Suba o app e use-o como adversário. |
| "O menu já esconde para o motorista" | Esconder não é barrar. Chame a API com a sessão do motorista. |
| "Tenho quase certeza de que é bug" | Prove com um teste que falha. |
| "Achei, o autor corrige" | O `blindar` fecha o ciclo agora. |
| "É outro assunto, abro uma issue" | Distância do achado central não é motivo. |
| "A correção entrou, terminei" | Re-revise a superfície alterada e rode os caminhos tristes de novo. |

## Critério de pronto

- [ ] Entrada classificada; superfícies de código e de comportamento delimitadas
- [ ] Revisão medida contra `CLAUDE.md`, `AGENTS.md` e o código de referência
- [ ] Código em disco e rodando; branch em dia com a base, conflitos resolvidos e **empurrados**
- [ ] `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e testes (se houver) rodados; migração aplicada duas vezes (se houver)
- [ ] Revisores por lente em paralelo + a lista do moveTrack aplicada
- [ ] Passagem completa no navegador, por perfil, desktop e celular, ou declaração de que não há superfície
- [ ] Todo achado confirmado, refutado quando possível, deduplicado e classificado
- [ ] Ciclo até a convergência: tudo corrigido com teste antes e empurrado, ou num grupo nomeado
- [ ] `Issues abertas: <n>` no relatório e na resposta
- [ ] Veredito final **Aprovar** (ou cada resto num grupo nomeado), sem bloqueador/alto aberto
- [ ] Capturas antes → depois na resposta; "Não verificado" claro
- [ ] Para PR: comentários incorporados; relatório mostrado, OK recebido, revisão publicada; nenhum merge
- [ ] Ambiente, contas e dados de teste desfeitos
