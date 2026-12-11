-- Sonda das regras da viagem "em andamento":
--   P0003 — em andamento exige motorista
--   P0004 — em andamento exige veículo
--   P0005 — motorista em no máximo uma viagem em andamento
--   P0006 — veículo em no máximo uma viagem em andamento
--   + RLS de atribuição (motorista não se autoatribui, admin pode).
-- Roda num Postgres descartável DEPOIS das migrações.
--   psql "$PG" -v ON_ERROR_STOP=1 -f supabase/testes/em_andamento_regras_rls.sql

\set ON_ERROR_STOP on

-- ============================================================
-- DADOS FIXOS
-- ============================================================

INSERT INTO auth.users (id, email) VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001', 'admin@movetrack.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'motorista@movetrack.local');

INSERT INTO usuarios (id, user_id, nome, iniciais, perfis, status) VALUES
  ('aaaaaaaa-0000-0000-0000-000000000011', 'aaaaaaaa-0000-0000-0000-000000000001', 'Admin Teste', 'AT', ARRAY['admin']::perfil_usuario[], 'ativo'),
  ('bbbbbbbb-0000-0000-0000-000000000022', 'bbbbbbbb-0000-0000-0000-000000000002', 'Motorista Teste', 'MT', ARRAY['motorista']::perfil_usuario[], 'ativo'),
  ('bbbbbbbb-0000-0000-0000-000000000033', NULL, 'Motorista Dois', 'M2', ARRAY['motorista']::perfil_usuario[], 'ativo');

INSERT INTO clientes (id, nome) VALUES
  ('cccccccc-0000-0000-0000-000000000003', 'Cliente Teste');

INSERT INTO veiculos (id, placa, nome) VALUES
  ('dddddddd-0000-0000-0000-000000000004', 'ABC1D23', 'Caminhao Teste');

INSERT INTO pedidos (id, cliente_id, status, endereco) VALUES
  ('eeeeeeee-0000-0000-0000-000000000005', 'cccccccc-0000-0000-0000-000000000003', 'agendado', 'Rua Teste, 100'),
  ('ffffffff-0000-0000-0000-000000000006', 'cccccccc-0000-0000-0000-000000000003', 'agendado', 'Rua Teste, 200');

-- ============================================================
-- 1. TRIGGER: em_andamento sem motorista é rejeitado (P0003)
-- ============================================================

DO $$
BEGIN
  BEGIN
    UPDATE pedidos SET status = 'em_andamento', motorista_id = NULL, veiculo_id = NULL
      WHERE id = 'eeeeeeee-0000-0000-0000-000000000005';
    RAISE EXCEPTION 'FALHA: UPDATE para em_andamento sem motorista passou';
  EXCEPTION WHEN SQLSTATE 'P0003' THEN
    RAISE NOTICE 'OK: em_andamento sem motorista bloqueado (P0003)';
  END;
END $$;

-- ============================================================
-- 2. TRIGGER: em_andamento sem veículo é rejeitado (P0004)
-- ============================================================

DO $$
BEGIN
  BEGIN
    UPDATE pedidos SET status = 'em_andamento',
        motorista_id = 'bbbbbbbb-0000-0000-0000-000000000022',
        veiculo_id   = NULL
      WHERE id = 'eeeeeeee-0000-0000-0000-000000000005';
    RAISE EXCEPTION 'FALHA: UPDATE para em_andamento sem veículo passou';
  EXCEPTION WHEN SQLSTATE 'P0004' THEN
    RAISE NOTICE 'OK: em_andamento sem veículo bloqueado (P0004)';
  END;
END $$;

-- ============================================================
-- 3. TRIGGER: motorista único em em_andamento (P0005)
-- ============================================================

DO $$
DECLARE
  status_resultante status_pedido;
BEGIN
  UPDATE pedidos SET status = 'em_andamento',
      motorista_id = 'bbbbbbbb-0000-0000-0000-000000000022',
      veiculo_id   = 'dddddddd-0000-0000-0000-000000000004'
    WHERE id = 'eeeeeeee-0000-0000-0000-000000000005'
  RETURNING status INTO status_resultante;

  IF status_resultante <> 'em_andamento' THEN
    RAISE EXCEPTION 'FALHA: não conseguiu iniciar a primeira viagem';
  END IF;

  BEGIN
    UPDATE pedidos SET status = 'em_andamento',
        motorista_id = 'bbbbbbbb-0000-0000-0000-000000000022',
        veiculo_id   = 'dddddddd-0000-0000-0000-000000000004'
      WHERE id = 'ffffffff-0000-0000-0000-000000000006';
    RAISE EXCEPTION 'FALHA: motorista em duas viagens em andamento passou';
  EXCEPTION WHEN SQLSTATE 'P0005' THEN
    RAISE NOTICE 'OK: motorista em duas viagens em andamento bloqueado (P0005)';
  END;

  UPDATE pedidos SET status = 'agendado', motorista_id = NULL, veiculo_id = NULL
    WHERE id = 'eeeeeeee-0000-0000-0000-000000000005';
END $$;

-- ============================================================
-- 4. TRIGGER: veículo único em em_andamento (P0006)
-- ============================================================

DO $$
DECLARE
  status_resultante status_pedido;
BEGIN
  UPDATE pedidos SET status = 'em_andamento',
      motorista_id = 'bbbbbbbb-0000-0000-0000-000000000022',
      veiculo_id   = 'dddddddd-0000-0000-0000-000000000004'
    WHERE id = 'eeeeeeee-0000-0000-0000-000000000005'
  RETURNING status INTO status_resultante;

  IF status_resultante <> 'em_andamento' THEN
    RAISE EXCEPTION 'FALHA: não conseguiu iniciar a primeira viagem (setup P0006)';
  END IF;

  BEGIN
    UPDATE pedidos SET status = 'em_andamento',
        motorista_id = 'bbbbbbbb-0000-0000-0000-000000000033',
        veiculo_id   = 'dddddddd-0000-0000-0000-000000000004'
      WHERE id = 'ffffffff-0000-0000-0000-000000000006';
    RAISE EXCEPTION 'FALHA: veículo em duas viagens em andamento passou';
  EXCEPTION WHEN SQLSTATE 'P0006' THEN
    RAISE NOTICE 'OK: veículo em duas viagens em andamento bloqueado (P0006)';
  END;

  UPDATE pedidos SET status = 'agendado', motorista_id = NULL, veiculo_id = NULL
    WHERE id = 'eeeeeeee-0000-0000-0000-000000000005';
END $$;

-- ============================================================
-- 5. RLS: motorista NÃO consegue se atribuir a um agendado
-- ============================================================

SET ROLE authenticated;
SET request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-000000000002"}';

DO $$
DECLARE
  afetados integer;
BEGIN
  UPDATE pedidos
     SET motorista_id = 'bbbbbbbb-0000-0000-0000-000000000022',
         veiculo_id   = 'dddddddd-0000-0000-0000-000000000004',
         status       = 'em_andamento'
   WHERE id = 'eeeeeeee-0000-0000-0000-000000000005';
  GET DIAGNOSTICS afetados = ROW_COUNT;
  IF afetados <> 0 THEN
    RAISE EXCEPTION 'FALHA: motorista conseguiu alterar pedido que não é dele';
  END IF;
  RAISE NOTICE 'OK: motorista bloqueado pela RLS ao se atribuir ao agendado';
END $$;

-- ============================================================
-- 6. RLS: admin consegue associar motorista + veículo e iniciar
-- ============================================================

SET request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001"}';

DO $$
DECLARE
  afetados integer;
  status_resultante status_pedido;
BEGIN
  UPDATE pedidos
     SET motorista_id = 'bbbbbbbb-0000-0000-0000-000000000022',
         veiculo_id   = 'dddddddd-0000-0000-0000-000000000004',
         status       = 'em_andamento'
   WHERE id = 'eeeeeeee-0000-0000-0000-000000000005'
  RETURNING status INTO status_resultante;
  GET DIAGNOSTICS afetados = ROW_COUNT;
  IF afetados <> 1 OR status_resultante <> 'em_andamento' THEN
    RAISE EXCEPTION 'FALHA: admin não conseguiu associar motorista e iniciar a viagem';
  END IF;
  RAISE NOTICE 'OK: admin associou motorista + veículo e o pedido foi para em_andamento';
END $$;

RESET ROLE;

\echo 'Sonda em_andamento_regras_rls: TODAS AS CHECAGENS PASSARAM'
