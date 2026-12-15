---
description: Leva um pedido, issue, bug ou especificação do moveTrack até um PR verificado contra master, com branch, push e evidências.
agent: build
---

Carregue o skill `executar` com a ferramenta skill e siga o pipeline dele de ponta a ponta, sem pular fases (em especial a Fase 7, passagem no navegador, e a Fase 9, capturas).

Branch: a partir de `master` atualizada, crie `feat/<assunto>`, `fix/<assunto>` ou `chore/<assunto>` conforme o tipo da mudança. Nunca faça commit direto em `master` e nunca faça merge sem o OK explícito do usuário.

Tarefa: $ARGUMENTS
