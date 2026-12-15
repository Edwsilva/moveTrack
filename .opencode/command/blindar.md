---
description: Revisão adversarial de um PR, branch ou diff do moveTrack, com correção dos achados confirmados até um veredito limpo.
agent: build
---

Carregue o skill `blindar` com a ferramenta skill e siga o pipeline dele de ponta a ponta. Se `$ARGUMENTS` trouxer um PR, branch, intervalo de commits ou área, use como alvo; senão, pergunte o que revisar. Nunca faça merge.

Alvo: $ARGUMENTS
