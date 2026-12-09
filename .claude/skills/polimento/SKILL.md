---
name: polimento
description: Passada de polimento visual do moveTrack (login, painel, pedidos, clientes, veículos, usuários, rastreio, finanças, relatórios, chat), seguida da correção do que achar, num PR contra master, sem merge. Confere o sistema visual (tokens de globals.css, shadcn/ui, Lucide, tipografia), o uso dos componentes padrão, o posicionamento e o ritmo dos elementos, UX e UI (estados, celular do motorista, acessibilidade) e faz uma passada de gosto que propõe e aplica melhorias. Usa um script que fotografa cada tela em três tamanhos e mede fontes, cores, contraste, alvos de toque, rolagem lateral e foco. Use para "polimento", "polimento visual", "pente fino no visual", "melhora a UI", "taste check". Com --so-relatorio só relata.
---

# Polimento — o visual do produto inteiro, conferido e afinado

Esta skill é a **revisão visual periódica** do moveTrack. O `blindar` (§5c) e o `executar` (§7d) olham o visual **do que um PR mudou**, como caça a defeitos. O polimento olha **o produto inteiro como ele está**, com duas perguntas:

1. **Está certo?** Fontes, cores, componentes, espaçamentos, estados e acessibilidade seguem o sistema que já existe (shadcn/ui + tokens de `globals.css`). Aqui há régua: os tokens, os componentes e os números do script.
2. **Está bom?** Olhando as capturas, parece uma ferramenta de operação clara, rápida e confiável, que um motorista usa com uma mão na rua e um administrador usa o dia inteiro, ou um painel genérico montado às pressas? Aqui há critério: a **passada de gosto** (Fase 6).

Ela termina num **relatório** com capturas e num **PR de melhorias** contra `master`, cada uma com antes e depois. **Nunca faz merge.** E **não redesenha** uma tela sem perguntar: o que muda a cara de uma tela vira proposta com captura, para o usuário decidir.

Rode-a: antes de mostrar o sistema para um cliente novo, depois de uma leva de telas novas, quando as áreas parecerem "de produtos diferentes", e quando o usuário pedir.

## Como este repositório funciona (leia antes de tudo)

- **Regras do projeto:** `CLAUDE.md` e `AGENTS.md` valem acima desta skill: Tailwind só com classes utilitárias (ordem: layout, espaçamento, tamanho, tipografia, cor, efeitos), `cn()` para compor, **CVA** para variantes (nada de ternários complexos na `className`), componentes shadcn oficiais antes de criar (Button, Card, Dialog, Sheet, Input, Select, Badge, Table, Tabs, DropdownMenu, Tooltip, Popover…), ícones só do `lucide-react`, Sonner para feedback, `aria-label` em botão só com ícone, celular primeiro. **Nada de CSS Modules nem styled-components; nunca troque bibliotecas; nunca mexa na autenticação** (o visual da tela de login pode ser polido, o fluxo não).
- **Next 16.2** com App Router; **pnpm** (`pnpm install --frozen-lockfile`, `pnpm build`, `pnpm start`, `pnpm lint`, `pnpm exec tsc --noEmit`). Ainda sem testes automatizados.
- **Banco:** presuma que o Supabase do `.env.local` é produção. Telas logadas só se fotografam com uma conta de teste que o usuário indicar, ou contra um banco de teste (Fase 4). **Nunca crie contas nem dados no banco real sem o OK do usuário.**
- **Quem usa:** `admin` (painel, cadastros, rastreio, relatórios, no computador), `motorista` (pedidos do dia e "minha localização", **no celular**, muitas vezes no sol e com pressa), `financas` (finanças), `user`. Menu por perfil em `src/components/sidebar-content.tsx`.
- **Quem lê o relatório** é o Eduardo e um colega: descreva o que a pessoa vê na tela, não o nome da propriedade CSS.

### O sistema visual (a régua)

- **Não há kit de marca no repositório.** Se o usuário tiver logo, cores ou um guia de marca, peça e use como régua acima dos tokens. Sem isso, a régua é o sistema abaixo.
- **Tokens:** `src/app/globals.css`. Base shadcn neutra (`--background`, `--foreground`, `--card`, `--muted`, `--border`, `--input`, `--ring`…), `--primary` azul-marinho escuro, `--destructive` vermelho, tokens da barra lateral (`--sidebar-*`), cores dos gráficos de status de pedido (`--chart-novo` laranja, `--chart-em-andamento` azul-marinho, `--chart-finalizado` laranja claro, `--chart-agendado` cinza-chumbo), raio base `--radius: 0.625rem` (com `--radius-sm/md/lg/xl`). Existe um bloco `.dark`, mas nada aplica o tema escuro hoje (`next-themes` está instalado e não é usado): tema escuro é proposta, não achado.
- **Cores de estado em uso** (paleta padrão do Tailwind): cinza (`gray`/`slate`) para texto e fundos neutros, verde-esmeralda para sucesso e "ativo", vermelho para erro e perigo, âmbar para atenção, azul para informação, violeta/roxo em etiquetas. Cada estado deve ter **uma** família, usada igual em todas as telas. Hex solto em `.tsx` (cores de motorista, marcadores do mapa) é aceitável quando é dado (a cor do motorista vem de `usuarios.cor`), não quando é interface.
- **Tipografia:** o `layout.tsx` carrega **Geist** e **Geist Mono** (`--font-geist-sans`, `--font-geist-mono`), mas o `@theme` do `globals.css` não liga `--font-sans` a elas, então **hoje o app renderiza na fonte do sistema** (`ui-sans-serif`). O script vai acusar isso em toda tela: é **um** achado (de token, uma linha no `@theme`), e corrigi-lo muda a cara de todas as telas, então é classe B (Fase 6d) até o usuário dizer sim.
- **Régua do script:** `.claude/skills/polimento/scripts/regua.json` (fontes aceitas, tokens convertidos para hex, famílias do Tailwind em uso, limites de texto, toque e linha). Se `globals.css` mudar, regenere com `node .claude/skills/polimento/scripts/gerar-regua.cjs` (depois do `pnpm install`) no mesmo commit. **Cor nova só entra como variável em `globals.css`**, com o motivo.
- **Componentes padrão:** `src/components/ui/*` (shadcn), `sidebar*.tsx`, `header.tsx`, `mobile-sidebar.tsx`, `mapa.tsx`; por recurso, `src/app/(dashboard)/<recurso>/_components/` (por exemplo `pedidos/_components/pedido-card.tsx` e `kanban-coluna.tsx`). Antes de criar um componente ou uma variante, procure o que já existe.

## Modos

- **Padrão (completo):** todas as telas, todos os perfis possíveis, todas as lentes, a passada de gosto, correções num PR.
- **Área:** "polimento dos pedidos", "polimento do celular do motorista". Mesma régua, superfície menor. Diga a área no início.
- **`--so-relatorio`:** só o token `--so-relatorio` isolado liga este modo. Fases 0 a 7 e para no relatório, sem branch nem PR.

Diga o modo em uma frase no início.

## O pipeline

```
0. Triagem e base              ← master atualizada; modo; PRs abertos que mexem no visual
1. Inventário de telas         ← rota × perfil × estado × tamanho
2. A régua                     ← tokens, componentes, nota "o que o sistema promete"
3. Checagens no código         ← cores soltas, estilos inline, ternários na className, duplicatas
4. Capturas e medição          ← build de produção, script em 3 tamanhos, por perfil, com estados tristes
5. Revisão por lente           ← catálogo V1–V12 (régua)
6. Passada de gosto            ← olhar de designer de produto + olhar independente (critério)
7. Confirmar · classificar     ← cada achado com captura; aplicar ou propor
8. Correções                   ← tokens primeiro; um commit por achado; antes/depois; script de novo
9. PR + entrega                ← PR contra master, sem merge; relatório e capturas na resposta
```

> **Três portas nunca são opcionais.**
>
> - **Fase 4: olhar de verdade.** Nenhum achado visual sem captura, e nenhuma tela dada como "boa" sem ter sido vista nos três tamanhos.
> - **Fase 6: o gosto é dito, não insinuado.** Toda proposta diz o que se vê, o princípio que ela fere e o que muda, com antes e depois.
> - **Fase 8: nada piora.** O script roda de novo nas mesmas telas e **nenhum número sobe** (contraste, toque, rolagem lateral, cores fora, foco invisível).

---

## Fase 0 — Triagem e base

```bash
git fetch origin master
git status --short                                     # árvore limpa? se não, pare
git checkout -b <branch-do-polimento> origin/master    # na nuvem: a branch designada; local: claude/polimento-AAAA-MM-DD
pnpm install --frozen-lockfile
gh api 'repos/Edwsilva/moveTrack/pulls?state=open' --jq '.[] | "\(.number) \(.head.ref) → \(.base.ref) \(.title)"'
```

Para cada PR aberto, veja se ele mexe em telas (`gh api repos/Edwsilva/moveTrack/pulls/<n>/files --jq '.[].filename'`). Se um PR aberto **reescreve a área** que você vai polir (por exemplo, os PRs de pedidos mexem em `pedidos/_components/*`), não corrija em cima de `master` o que vai ser substituído: fotografe a branch do PR para aquela área, diga isso, e deixe as correções para depois do merge dele (ou proponha aplicá-las na branch do PR).

Procure o polimento anterior (`/mnt/project-files/evidencias/polimento-*/relatorio.md`, ou `.evidencias/polimento-*/`). Propostas recusadas **não voltam** sem fato novo; achados abertos são o piso desta rodada.

---

## Fase 1 — Inventário de telas

```bash
find src/app -name 'page.tsx' | sort
grep -rn 'redirect(\|notFound()' src/app --include=*.tsx | head -40
```

Saída: uma tabela **rota × quem vê × estados × tamanhos**. Quem vê: visitante (só `/auth/*`), `admin`, `motorista`, `financas`, `user`. Estados de toda tela com dados: **cheio**, **vazio** (dia sem pedidos, nenhum cliente), **erro** (banco fora, envio falhou), **carregando**, **texto longo** (nome de cliente com 80 caracteres, endereço longo, observação de 500), e para formulários: **campo com erro** e **enviado**. Para o mapa: **com motoristas**, **sem nenhum**, **geolocalização negada**. Tamanhos: 1440×900, 768×1024, 390×844 (e 360×740 para as telas do motorista: celular pequeno).

---

## Fase 2 — A régua

1. **Leia os tokens** (`globals.css` inteiro) e `scripts/regua.json`. Se um token mudou e a régua não, regenere-a.
2. **Leia os componentes** de `src/components/ui/` e os padrões de cada área (como um cartão de pedido, uma lista de clientes, um formulário em Dialog).
3. **Escolha a tela-guia:** a tela mais bem resolvida hoje (provavelmente o quadro de pedidos ou o início). As outras devem parecer da mesma casa.

Saída: a nota **"o que o sistema promete"**, uma promessa por linha (por exemplo: "um só botão primário por tela", "cartões com `rounded-xl` e borda `--border`", "etiqueta de status sempre com o `Badge` e a mesma cor por status em todas as telas", "títulos de página no mesmo tamanho e peso"). Cada promessa vira item conferido na Fase 5.

---

## Fase 3 — Checagens no código

Rápidas, sem navegador. Guarde a saída:

```bash
# Cores escritas à mão em componentes (deviam ser token ou classe do Tailwind)
grep -rnE '#[0-9a-fA-F]{3,8}\b|rgba?\(' src --include=*.tsx | head -40
grep -rnE '#[0-9a-fA-F]{3,8}\b' src --include=*.css | grep -vE '^[^:]+:[0-9]+:\s*--[a-z0-9-]+:' | head
# Valores arbitrários do Tailwind (fogem da escala)
grep -rnoE '\b[a-z-]+-\[[^]]+\]' src --include=*.tsx | sort | uniq -c | sort -rn | head -30
# Estilo inline e ternários na className (o CLAUDE.md pede CVA)
grep -rn 'style={{' src --include=*.tsx | head -30
grep -rnE 'className=\{[^}]*\?[^}]*:' src --include=*.tsx | head -30
# Famílias de cor por estado (a mesma coisa com duas cores?)
grep -rhoE '\b(bg|text|border)-(gray|slate|zinc|neutral|red|emerald|green|amber|yellow|blue|sky|violet|purple|orange)-[0-9]{2,3}' src --include=*.tsx | sort | uniq -c | sort -rn | head -40
# Componentes de UI recriados à mão em vez do shadcn
grep -rnE '<(button|input|select|table)\b' src/app --include=*.tsx | head -30
# Botões só com ícone sem aria-label
grep -rn -A3 'size="icon"' src --include=*.tsx | grep -v 'aria-label' | head -30   # confira cada um na fonte
```

Leia com critério: a cor do motorista vinda do banco é dado, não interface; um `<button>` dentro de um componente shadcn é normal. Cada item vira candidato com `arquivo:linha`.

---

## Fase 4 — Capturas e medição — A PORTA DO OLHAR

### 4a. Ambiente

Fotografe um **build de produção** (`pnpm build && pnpm start`), não o `pnpm dev`.

- **Sem `.env.local`:** suba com valores falsos (`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=teste`). Só `/auth/*` aparece; toda outra rota redireciona para o login.
- **Telas logadas**, em ordem de preferência:
  1. Uma **conta de teste por perfil** (telefone + PIN) que o usuário indicar, num banco de teste se houver. Entre por `/auth/login` com Playwright e grave a sessão fora do repositório (`/tmp/polimento/sessao-<perfil>.json`, com `context.storageState()`).
  2. Um banco descartável local (Postgres com `supabase/testes/base/auth_minimo.sql` e as migrações, mais um PostgREST e um Auth simulado) com dados de exemplo. Se montar, salve o roteiro e os dados de exemplo (sem segredos) em `/mnt/project-files/ferramentas/previa-local/` para a próxima rodada.
  3. Sem nenhum dos dois: fotografe só as telas públicas e liste no relatório as telas logadas que ficaram sem captura. Não "revise" uma tela logada só pelo código.

Nada de dados de clientes ou motoristas reais nas capturas que vão para o relatório ou para o PR.

### 4b. O script

```bash
S=.claude/skills/polimento/scripts/auditoria-visual.cjs
OUT=/tmp/polimento/antes
node $S --base http://localhost:3000 --rotas /auth/login,/auth/pin --saida $OUT --rotulo visitante
node $S --base http://localhost:3000 --rotas /inicio,/pedidos,/clientes,/veiculos,/usuarios,/rotas,/rastreio,/relatorios,/financas,/chat --cookies /tmp/polimento/sessao-admin.json --saida $OUT --rotulo admin
node $S --base http://localhost:3000 --rotas /inicio,/pedidos,/minha-localizacao,/chat --tamanhos 390x844,360x740 --cookies /tmp/polimento/sessao-motorista.json --saida $OUT --rotulo motorista
```

`--cookies` aceita uma lista de cookies (`context.addCookies`) ou o arquivo inteiro do `context.storageState()`. Com `--cookies`, o script **recusa** qualquer endereço que não seja `localhost` ou uma prévia de branch da Vercel; `--alvo-de-teste` libera outro endereço, só depois de provar que ele não usa o banco de produção.

Ele fotografa a página inteira em cada tamanho (com `--quadros`, também a tela a cada 80% de rolagem) e grava `achados.json` e `resumo.md` com, por tela: fontes usadas, cores fora da régua (com o token mais próximo), texto menor que 14 px (12 px para rótulos em caixa alta), contraste abaixo de 4,5:1 (3:1 para texto grande), alvos de toque menores que 44 px no celular, rolagem lateral, linhas longas demais, botões e imagens sem nome, títulos que pulam nível, foco invisível ao navegar com Tab, o código de resposta e erros no console. Ele entende as cores em `rgb`, `oklch`, `oklab`, `lab` e `lch` (o CSS do Tailwind 4 chega ao navegador em `lab`).

Uma tela que não carregou aparece como **⚠ NÃO MEDIDO**, e o script sai com código 3: nunca leia isso como "sem achados". Uma rota que redireciona aparece com `→ /destino`: a medição é da página de destino (se `/pedidos → /auth/login`, a sessão não valeu).

**O script mede; ele não julga.** Confira cada número na captura antes de chamá-lo de achado (um link dentro de uma frase pode ser um alvo pequeno aceitável; texto sobre o mapa não tem contraste medido). E um zero não prova que está bom.

### 4c. O que o script não fotografa sozinho

Com Playwright, à mão: os estados da Fase 1 (vazio, erro, texto longo, campo com erro, enviado), Dialogs e Sheets abertos (novo pedido, novo cliente), o menu do celular aberto, DropdownMenus e Popovers (calendário), foco num campo, hover em botão e cartão, a tela de carregamento (atrase a rede com `page.route`), o Sonner de sucesso e de erro, geolocalização negada (`context.grantPermissions([])`) e o zoom de 200% em 1280 de largura. Capturas que o usuário vai ver: `deviceScaleFactor: 2`; só para você: 1.

Salve tudo em `/mnt/project-files/evidencias/polimento-AAAA-MM-DD/antes/` numa thread de projeto (ou `.evidencias/polimento-AAAA-MM-DD/` local).

---

## Fase 5 — Revisão por lente (a régua)

Percorra **as capturas**, tela por tela, com o catálogo. No modo completo, despache subagentes novos **em paralelo** (uma mensagem, várias chamadas), um por grupo de lentes, cada um com a nota da Fase 2, os caminhos das capturas e do `resumo.md`, o trecho do catálogo e o pedido de achados estruturados (tela, tamanho, o que se vê, lente, `arquivo:linha` provável, correção mínima, confiança). Eles não editam nada. Grupos: (V1–V3) identidade, tipo e cor · (V4–V6) componentes, layout e ritmo · (V7–V9) estados, celular e movimento · (V10–V12) acessibilidade, texto e coerência.

| # | Lente | O que confirmar | Falha típica |
| --- | --- | --- | --- |
| **V1** | **Identidade** | Nome "moveTrack" escrito igual em todo lugar; favicon e título da aba certos; logo (se houver) sem distorção; cabeçalho e barra lateral iguais em todas as áreas | "MoveTrack" numa tela e "moveTrack" na outra; favicon padrão do Next |
| **V2** | **Tipografia** | Uma família de interface (Geist, quando ligada) e mono só para números e códigos; escala curta (no máximo 5 ou 6 tamanhos por área); título de página com o mesmo tamanho e peso em todas as telas; corpo de 14 a 16 px; números de pedido, placas e valores com `tabular-nums` | título `text-2xl` numa tela e `text-xl` na outra; valores desalinhados numa coluna |
| **V3** | **Cor** | Tudo dos tokens ou das famílias da régua; **uma cor por status** de pedido em todas as telas (cartão, coluna, gráfico, etiqueta); vermelho só para erro e perigo, verde só para sucesso; `--primary` reservado para a ação principal | "em andamento" azul no quadro e laranja no gráfico; botão de excluir na cor primária |
| **V4** | **Componentes** | Cada coisa tem **um** componente: um botão principal, um secundário, um de perigo (variantes do `Button`); um cartão (`Card`); uma etiqueta por status (`Badge` com variante CVA); um campo (`Input`/`Select`); mesmos raios e sombras; nada recriado à mão numa tela só | `<button>` com classes próprias ao lado de `<Button>`; três estilos de etiqueta de status |
| **V5** | **Layout e posicionamento** | Uma grade por área (largura máxima, margens iguais); ação principal onde o olho termina (canto superior direito do cabeçalho da página, fim do formulário); hierarquia clara; relacionados perto, não relacionados longe; nada colado na borda; cabeçalho fixo que não cobre conteúdo | botão "Salvar" no meio de um Dialog longo; filtros com alinhamento diferente da lista |
| **V6** | **Ritmo e respiro** | Espaçamentos da escala do Tailwind (`gap-2/3/4/6/8`), sem valores arbitrários; mais espaço entre seções do que dentro delas; densidade de painel (compacta, mas legível), nunca apertada | `p-[13px]`; cartão de pedido com informações coladas |
| **V7** | **Estados** | Vazio que orienta ("Nenhum pedido neste dia" + botão "Novo pedido"); erro perto de onde aconteceu e dizendo o que fazer; carregando com esqueleto do mesmo formato (sem pulo); envio com botão desabilitado e Sonner; texto longo quebra sem estourar | coluna vazia só com o título; nome longo de cliente estourando o cartão |
| **V8** | **Celular** | Nada cortado nem com rolagem lateral; alvos de 44 px; Dialog e Sheet cabem e rolam por dentro; teclado não esconde o campo; quadro de pedidos utilizável com o polegar (colunas roláveis ou empilhadas); o motorista lê sem zoom, no sol (contraste alto) | quadro com quatro colunas espremidas em 390 px; Dialog maior que a tela |
| **V9** | **Movimento** | Animações curtas (150–300 ms) do `tailwindcss-animate`, só para orientar (abrir Dialog, Sheet, Sonner); `prefers-reduced-motion` respeitado; nada pisca | spinner que gira sem fim numa lista vazia |
| **V10** | **Acessibilidade visual** | Contraste AA (4,5:1 texto, 3:1 texto grande e contorno de campo); foco sempre visível (`--ring`); estado não só por cor (etiqueta com texto, erro com palavra); zoom de 200% sem perder conteúdo; `aria-label` em botão só com ícone; ordem dos títulos | `text-muted-foreground` em `text-xs` sobre `bg-muted`; botão de lixeira sem nome |
| **V11** | **Texto na tela** | Rótulos de botão com verbo; o mesmo nome para a mesma coisa em todas as telas ("Pedido" não vira "Entrega" em outra; "Motorista" não vira "Entregador"); português sem erros e com acentos ("Início", não "Inicio"); datas, horas, telefone, CPF/CNPJ, CEP e dinheiro no formato brasileiro | "Inicio" no menu; data `2026-12-09` na tela. **Mudança de texto é proposta, não correção** |
| **V12** | **Coerência entre áreas** | Login, painel, pedidos, cadastros e rastreio parecem o mesmo produto: mesmas fontes, cores, botões, raios, cabeçalho de página igual | cada cadastro com um cabeçalho de página diferente |

Junte os candidatos das Fases 3, 4 e 5. Mesma causa = um candidato (por exemplo, "a fonte não está ligada" é um achado só, num token).

---

## Fase 6 — Passada de gosto (o critério)

Depois da régua, para não confundir defeito com preferência. Monte, para cada área, uma **prancha** com as capturas lado a lado (Python com PIL) e olhe a área inteira de uma vez.

### 6a. Os testes do olhar

Em cada tela principal:

1. **Apertar os olhos** (reduza a 25%): o que se vê primeiro é o mais importante? Há um ponto focal ou cinco?
2. **Uma ação principal**: exatamente um botão primário cheio por tela (ou por Dialog)? As outras recuam (`outline`, `ghost`, link)?
3. **Três níveis**: título, conteúdo e apoio, sem um quarto nível de cinza que ninguém lê?
4. **Tirar uma coisa**: o que poderia sumir sem perda (um separador, uma etiqueta repetida, um ícone decorativo, um subtítulo que repete o título)?
5. **Alinhar**: as bordas esquerdas e as linhas de base caem em poucas linhas? O "quase alinhado" (2 a 6 px fora) é o pior caso.
6. **Os 5 segundos do motorista**: abrindo `/pedidos` no celular às 7h, ele sabe em 5 segundos qual é a próxima entrega, onde é e o que fazer?
7. **O dia inteiro do admin**: dá para achar um pedido, um cliente ou um motorista no mapa sem caçar? A tela cansa depois de horas?
8. **A casa**: ponha a tela ao lado da tela-guia. Parece o mesmo produto?
9. **O detalhe**: ícones Lucide do mesmo tamanho e traço; números alinhados em colunas; reticências (…) em texto cortado com o texto inteiro no `title`; cantos que se encaixam (raio interno = raio externo − espaçamento).

### 6b. O que é "bom" no moveTrack

Nesta ordem:

- **Operação primeiro.** O que importa agora (próxima entrega, pedido atrasado, motorista parado) salta aos olhos; o resto recua.
- **Legível no sol e com uma mão.** No celular, contraste alto, alvos grandes, a ação principal ao alcance do polegar, nada que exija precisão.
- **Calmo e consistente.** Neutro de shadcn, cor só para significado (status, alerta, ação). Recuse os tiques de painel genérico: cartões dentro de cartões, sombras pesadas, gradientes, emoji como ícone, etiquetas em toda parte, números gigantes sem contexto.
- **Previsível.** O mesmo gesto faz a mesma coisa em todas as telas; o mesmo status tem a mesma cor e o mesmo nome em todo lugar.
- **Cuidado visível.** Estados vazios que convidam, erros gentis, carregamento sem pulo, foco bonito.

### 6c. Olhar independente

Despache **um** subagente novo só com as pranchas e a seção 6b (sem os seus achados, para não ancorá-lo) e peça as 10 mudanças de maior impacto, cada uma com o que vê, o porquê e a proposta. Onde os dois concordam, a confiança sobe; onde só ele vê, confira na captura.

### 6d. Cada proposta de gosto

Uma ficha por proposta: **tela e captura** (antes); **o que se vê** e o **princípio** que fere; **a mudança**, concreta; **impacto** (alto · médio · baixo) e **esforço** (classe · componente · tela); e a **classe**:

- **A — aplicar**: dentro do sistema (tokens e componentes existentes), não muda texto, fluxo nem a cara de uma tela; é espaçamento, alinhamento, peso, hierarquia, estado, consistência.
- **B — propor**: muda a cara de uma tela ou de todas (ligar a fonte Geist, tema escuro, cor nova), cria componente ou token novo, muda texto, tira algo que o usuário pediu. Leve com **captura antes e um protótipo depois** (aplicado numa cópia local e fotografado, sem commit), para o usuário decidir.

Fique com as **10 melhores** por impacto; o resto vai para "Ideias para depois", uma linha cada.

---

## Fase 7 — Confirmar · classificar · relatório

Para cada candidato:

1. **Provar com a captura** (recorte, tamanho e estado). Sem captura, não entra.
2. **Tentar refutar.** É decisão registrada? É dado (a cor do motorista, o mapa) e não interface? É o script errando?
3. **Classificar:** **quebra** (ilegível, cortado, sobreposto, inalcançável, rolagem lateral, contraste abaixo de 3:1, foco invisível) · **sistema** (fonte, cor ou componente fora da régua) · **inconsistência** (o mesmo elemento com duas caras) · **polimento** (espaçamento, alinhamento, ritmo, estado pobre) · **gosto** (as propostas A ou B).

Escreva `relatorio.md` em `/mnt/project-files/evidencias/polimento-AAAA-MM-DD/` (ou `.evidencias/…`), em português claro:

```markdown
# Polimento visual — AAAA-MM-DD
## Resumo               (N achados, quantos corrigidos no PR, quantas propostas para você)
## Escopo               (modo, commit, telas e perfis fotografados, o que ficou sem captura e por quê)
## O que está bom
## Achados corrigidos   (por classe: o que se via, o que mudou, antes/depois, commit)
## Propostas para você  (classe B: captura antes, protótipo depois, impacto, o que você decide)
## Ideias para depois
## Números do script    (antes × depois por tela: contraste, toque, rolagem, cores fora, foco)
## Não verificado
```

---

## Fase 8 — Correções

Na branch da Fase 0. Ordem:

1. **Tokens primeiro.** Se o problema é um valor, corrija **a variável** em `globals.css` (e regenere `regua.json`), não cada uso. Token que muda mexe em muitas telas: refaça as capturas de todas.
2. **Componentes depois.** Unifique duplicatas no componente shadcn ou na variante CVA que já é o padrão; não crie um terceiro.
3. **Telas por último.** Espaçamento, alinhamento, hierarquia e estados locais.

Para cada achado (ou grupo de mesma causa):

- **Antes/depois** do mesmo quadro, tamanho e estado.
- **Nada de comportamento:** o polimento não muda rotas de API, consultas, regras de acesso, autenticação nem textos. Se a melhoria precisar disso, é classe B.
- **Verificação:** `pnpm lint && pnpm build && pnpm exec tsc --noEmit` (e `pnpm test`, se houver).
- **Commit:** um por achado ou grupo: `style(pedidos): etiquetas de status com a mesma cor do gráfico (polimento P3)`.

Ao fim, rode o script de novo nas **mesmas** rotas e tamanhos em `/tmp/polimento/depois` e compare. **Nenhum número pode subir**; um que subiu é regressão a corrigir antes do PR. Monte pranchas de comparação (antes à esquerda, depois à direita) das telas mais mudadas.

Se um ajuste não fica bom depois de duas tentativas, desfaça-o e leve como proposta B.

---

## Fase 9 — PR + entrega

### 9a. PR contra master

```bash
git push -u origin <branch-do-polimento>
gh api repos/Edwsilva/moveTrack/pulls -f title="style: polimento visual — <resumo em português claro>" \
  -f head=<branch-do-polimento> -f base=master -F body=@/tmp/corpo-polimento.md
```

Corpo: **O que muda na tela** (por área, com as pranchas), **Como foi verificado** (telas, perfis e tamanhos fotografados, números do script antes × depois, lint/tipos/build), **Propostas para você** (classe B, com as capturas), **Não verificado**. Atribua o PR ao usuário e peça a revisão dele quando o ambiente permitir. **Nunca faça merge.**

### 9b. Resposta

Em ordem: (1) uma frase com o resultado; (2) o link do PR; (3) as 3 ou 4 pranchas de antes e depois mais fortes, anexadas; (4) as propostas B, uma por cartão de decisão numa thread de projeto (no máximo 3 de uma vez) ou numa lista curta; (5) o relatório anexado.

### 9c. Limpeza

Pare o servidor, derrube o banco descartável se criou, apague as contas de teste que criou (com o OK do usuário). As capturas ficam na pasta de evidências.

---

## Regras duras

- **Nunca contra o banco real sem OK.** Telas logadas só com conta de teste indicada pelo usuário ou banco descartável.
- **Nunca faz merge.**
- **Não muda comportamento, texto nem autenticação.** Texto novo e mudança de fluxo são propostas.
- **Não muda a cara de uma tela sem perguntar** (classe B).
- **Cor e fonte só pelos tokens**; componentes só do shadcn/ui e das variantes CVA existentes; ícones só do Lucide.
- **Nada piora.** O script depois não pode ter número maior que o antes; acessibilidade nunca é trocada por estética.
- **Sem captura, sem achado.**

## Sinais de alerta — pare e replaneje

- Julgando uma tela que não viu em 390 px, ou uma tela do motorista que só viu no desktop.
- Chamando de achado um número do script sem ter olhado a captura.
- A lista de gosto tem 30 itens: escolha os 10 de maior impacto.
- Ia trocar um texto "porque ficaria melhor".
- Criou uma cor nova, uma sombra nova ou um terceiro estilo de botão.
- Está polindo uma área que um PR aberto está reescrevendo.
- Ficou bonito no computador e você não refez a captura do celular.
- O relatório inteiro deu "está tudo bom": rode os testes do olhar de novo, com olhar de quem vai cobrar.

## Critério de pronto

- [ ] Modo, commit e área declarados; PRs abertos que mexem no visual tratados; polimento anterior reconferido
- [ ] Inventário rota × perfil × estado × tamanho; o que ficou sem captura, com o motivo
- [ ] Nota "o que o sistema promete" escrita
- [ ] Checagens no código rodadas e lidas com critério
- [ ] Script rodado em todas as telas e perfis possíveis, com estados tristes fotografados à mão
- [ ] As 12 lentes conferidas (✓, ✗ ou "não se aplica"), com subagentes em paralelo no modo completo
- [ ] Passada de gosto com os 9 testes, olhar independente e no máximo 10 propostas A ou B
- [ ] Cada achado com captura, classe e decisão
- [ ] (Fora do `--so-relatorio`) correções por tokens, componentes e telas; um commit por achado; tudo verde
- [ ] (Fora do `--so-relatorio`) script de novo sem nenhum número maior; pranchas de antes e depois
- [ ] (Fora do `--so-relatorio`) PR contra `master` com propostas e "Não verificado"; nenhum merge
- [ ] Relatório salvo e anexado; ambiente e contas de teste desfeitos
