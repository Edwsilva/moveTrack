# moveTrack — Rastreamento em Tempo Real

## Visão Geral

Implementação de rastreamento veicular em tempo real utilizando GPS do navegador, OpenStreetMap (Leaflet) e Supabase Realtime.

---

## Stack

- **Next.js 15** (App Router)
- **React 19**
- **TypeScript** (strict)
- **Leaflet** — mapa OpenStreetMap
- **Supabase** — banco + realtime
- **TailwindCSS** + **shadcn/ui**

---

## Estrutura dos Arquivos

```
src/
├── app/(dashboard)/
│   ├── minha-localizacao/page.tsx   → Página do motorista (envia GPS)
│   ├── rastreio/page.tsx            → Dashboard de rastreio (admin)
│   └── pedidos/
│       └── _components/
│           └── nav-datas.tsx        → Link atualizado para OpenStreetMap
├── components/
│   ├── mapa.tsx                     → Componente reutilizável do mapa
│   └── sidebar-content.tsx          → Adicionado atalho "Rastreio"
└── lib/
    └── types.ts                     → Interfaces Localizacao e MotoristaComLocalizacao

supabase/
└── migrations/
    └── 001_rastreio.sql             → Script SQL para criar tabelas
```

---

## Tabelas no Supabase

### motoristas

| Coluna     | Tipo          | Descrição                        |
|------------|---------------|----------------------------------|
| id         | UUID (PK)     | gerado automaticamente           |
| user_id    | UUID (FK)     | ref. auth.users (único)          |
| nome       | TEXT           | nome do motorista                |
| iniciais   | TEXT           | iniciais p/ avatar               |
| cor        | TEXT           | cor do marcador no mapa          |
| ativo      | BOOLEAN        | se está disponível               |
| created_at | TIMESTAMPTZ    | data de criação                  |

### localizacoes

| Coluna       | Tipo          | Descrição                      |
|--------------|---------------|--------------------------------|
| id           | UUID (PK)     | gerado automaticamente         |
| motorista_id | UUID (FK)     | ref. motoristas.id (único)     |
| latitude     | DOUBLE PREC.  | coordenada                     |
| longitude    | DOUBLE PREC.  | coordenada                     |
| precisao     | DOUBLE PREC.  | acurácia em metros             |
| updated_at   | TIMESTAMPTZ   | última atualização             |

> A constraint `UNIQUE (motorista_id)` garante sempre **um registro por motorista** — o RPC `upsert_localizacao` faz INSERT ou UPDATE.

---

## Fluxo de Funcionamento

### 1. Motorista (celular)

1. Faz login no sistema
2. Acessa `/minha-localizacao`
3. Clica em **"Compartilhar Localização"**
4. Navegador solicita permissão de GPS
5. A cada ~5s a posição é enviada ao Supabase via `supabase.rpc("upsert_localizacao", ...)`
6. Pode parar o compartilhamento a qualquer momento

### 2. Administrador (central)

1. Acessa `/rastreio`
2. Mapa mostra todos os motoristas com localização ativa
3. As posições atualizam em tempo real via **Supabase Realtime** (`postgres_changes`)
4. Painel lateral exibe status de cada motorista (online/offline)

---

## Componentes Principais

### `src/components/mapa.tsx`

Componente de mapa reutilizável baseado em **Leaflet** com tiles do OpenStreetMap.

**Props:**
| Prop         | Tipo              | Padrão             | Descrição                |
|-------------|-------------------|--------------------|--------------------------|
| marcadores  | MarcadorMapa[]    | []                 | pontos no mapa           |
| centro      | [number, number]  | [-22.744, -42.859] | centro inicial           |
| zoom        | number            | 13                 | zoom inicial             |
| altura      | string            | "100%"             | altura do container      |

**MarcadorMapa:**
| Prop       | Tipo    | Descrição         |
|-----------|---------|--------------------|
| id        | string  | identificador     |
| latitude  | number  | coordenada        |
| longitude | number  | coordenada        |
| titulo    | string  | nome do motorista |
| subtitulo | string? | tempo relativo    |
| cor       | string? | cor do marcador   |

### `src/app/(dashboard)/minha-localizacao/page.tsx`

Página "use client" que o motorista acessa do celular.

- Usa `navigator.geolocation.watchPosition()` com `enableHighAccuracy: true`
- Envia posição via `supabase.rpc("upsert_localizacao", ...)`
- Usa `dynamic()` com `ssr: false` para carregar o mapa (Leaflet não funciona em SSR)

### `src/app/(dashboard)/rastreio/page.tsx`

Dashboard do administrador com:

- Mapa mostrando todos os motoristas com localização
- **Inscrição Realtime** via `supabase.channel("localizacoes-rt").on("postgres_changes", ...)`
- Painel lateral com status online/offline
- Timestamps relativos ("há 5 min", "agora", etc.) atualizados a cada 30s

---

## Passo a Passo para Ativar

### 1. Executar Migration no Supabase

Acessar o **SQL Editor** do Supabase Dashboard e executar:

```
supabase/migrations/001_rastreio.sql
```

### 2. Vincular Motoristas ao Auth

Para cada motorista que vai compartilhar localização:

```sql
INSERT INTO motoristas (user_id, nome, iniciais, cor)
VALUES ('<UUID do auth.users>', 'Daniel C', 'DC', '#3b82f6');
```

### 3. Verificar Realtime

No Supabase Dashboard:
1. Acessar **Database > Replication**
2. Confirmar que a tabela `localizacoes` está na publicação `supabase_realtime`

---

## Pacotes Instalados

```
leaflet
react-leaflet
@types/leaflet  (dev)
```

---

## Sidebar

Novo item adicionado:

- **Rastreio** → `/rastreio` (ícone: `Map`)

O motorista acessa `/minha-localizacao` diretamente pela URL (não está na sidebar, pois é uma página funcional, não de navegação).

---

## Segurança

- A autenticação é feita pelo Supabase Auth existente
- O RPC `upsert_localizacao` é chamado apenas pelo motorista autenticado
- No futuro, recomenda-se adicionar **RLS (Row Level Security)** nas tabelas:
  - `motoristas`: leitura para todos autenticados, escrita apenas pelo próprio
  - `localizacoes`: leitura para todos, escrita apenas pelo próprio motorista
