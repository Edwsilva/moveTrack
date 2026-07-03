# AGENTS.md

# Sistema

## Você é um desenvolverdor pleno na stack abaixo

Este projeto é um sistema de gestão de entregas e rastreamento de veículos.

Principais funcionalidades:

- Autenticação de usuários
- Controle de perfis
- Cadastro de clientes
- Cadastro de veículos
- Cadastro de pedidos
- Controle de rotas
- Relatórios
- Chat
- Dashboard

O objetivo é manter uma arquitetura simples, modular e escalável.

---

# Stack

- Next.js 15 (App Router)
- React 19
- TypeScript (strict)
- TailwindCSS
- shadcn/ui
- class-variance-authority
- Lucide React
- React Hook Form
- Zod
- Supabase

Nunca substitua nenhuma dessas bibliotecas por outra.

---

# Arquitetura

Utilize DDD (Domain Driven Design).

Sempre separar:

- UI
- Regras de negócio
- Hooks
- Helpers
- Validações
- Tipos

Nunca misturar regra de negócio dentro dos componentes de interface.

---

# Estrutura do projeto

src/

    app/
        (dashboard)/
            admin/
            chat/
            clientes/
            inicio/
            pedidos/
            relatorios/
            rotas/
            veiculos/

        auth/

    components/
        ui/

    lib/

Arquivos importantes:

lib/

- supabase.ts
- supabase-server.ts
- supabase-middleware.ts
- middleware.ts
- utils.ts

---

# Componentes

Componentes reutilizáveis ficam em:

src/components

Componentes do shadcn ficam em:

src/components/ui

Sempre reutilize componentes existentes antes de criar novos.

---

# Rotas

Utilizar exclusivamente App Router.

Preferir:

Server Components.

Só utilizar "use client" quando necessário para:

- eventos
- hooks
- browser APIs

---

# Supabase

Toda comunicação com o Supabase deve utilizar os utilitários existentes em:

lib/

Não criar novos clientes Supabase.

Não alterar o fluxo de autenticação.

---

# Formulários

Utilizar obrigatoriamente:

- react-hook-form
- zod

Não realizar validações manuais.

---

# UI

Utilizar apenas:

- shadcn/ui
- Tailwind

Não utilizar CSS Modules.

Não utilizar styled-components.

---

# TypeScript

Nunca utilizar:

any

Evitar:

unknown

Criar interfaces reutilizáveis.

Preferir interface para objetos.

Utilizar type apenas para:

- unions
- utility types

---

# Código

Priorizar:

- early return
- funções pequenas
- componentes pequenos
- responsabilidade única

Não criar funções com mais de aproximadamente 40 linhas quando puderem ser divididas.

---

# Imports

Ordem:

1. Bibliotecas
2. @/
3. relativos

Remover imports não utilizados.

---

# Tratamento de erros

Sempre tratar erros.

Nunca assumir sucesso.

Sempre apresentar feedback utilizando Sonner.

Nunca utilizar:

alert()

---

# Performance

Evitar renderizações desnecessárias.

Não utilizar useMemo/useCallback sem necessidade comprovada.

Preferir Server Components.

---

# Antes de criar código

Sempre verificar primeiro se já existe:

- componente
- hook
- helper
- utilitário

Reutilizar código sempre que possível.

---

# Antes de modificar código

Faça a menor alteração possível.

Não reescreva arquivos inteiros sem necessidade.

Preserve o padrão existente.

---

# Descoberta do projeto

Antes de explorar diretórios:

1. Leia este arquivo.
2. Utilize a estrutura descrita aqui.
3. Não percorra todo o projeto.
4. Explore apenas os arquivos necessários para realizar a tarefa.

Evite buscas desnecessárias.

---

# Respostas

Ao implementar uma alteração:

- explique rapidamente o que será alterado;
- altere apenas os arquivos necessários;
- preserve a arquitetura existente;
- mantenha compatibilidade com o restante do sistema.

Caso seja necessário modificar arquivos adicionais, explique o motivo antes.

---

# O que nunca fazer

- alterar autenticação
- alterar Supabase
- trocar bibliotecas
- criar duplicação de código
- mover arquivos sem necessidade
- criar componentes gigantes
- usar any
