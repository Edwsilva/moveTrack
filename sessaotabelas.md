### Conteúdo

Pronto. Agora existe apenas `supabase/migrations/001_schema.sql`.

---

**O que está no arquivo único:**

| Seção        | Conteúdo                                                                               |
| ------------ | -------------------------------------------------------------------------------------- |
| **Tabelas**  | `motoristas`, `veiculos`, `motorista_veiculo`, `localizacoes`, `bases`, `eventos_base` |
| **Índices**  | Todos os índices de performance                                                        |
| **Realtime** | `localizacoes` e `eventos_base`                                                        |
| **Funções**  | `upsert_localizacao`, `registrar_entrada_base`, `registrar_saida_base`                 |
| **Views**    | `viagens_hoje`, `veiculos_em_campo`                                                    |

A view `veiculos_em_campo` é nova — ela será usada diretamente pelo mapa para plotar todos os veículos ativos com nome, placa, motorista e coordenadas.
