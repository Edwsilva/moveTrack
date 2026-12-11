-- Sonda do MOV-10: trigger do invariante "em andamento exige motorista" + RLS de atribuição.
-- Roda num Postgres descartável DEPOIS das migrações (014 aplicada duas vezes).
--   psql "$PG" -v ON_ERROR_STOP=1 -f supabase/testes/motorista_em_andamento_rls.sql

\set ON_ERROR_STOP on

-- ============================================================
-- DADOS FIXOS
-- ============================================================

INSERT INTO auth.users (id, email) VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001', 'admin@movetrack.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'motorista@movetrack.local');

INSERT INTO usuarios (id, user_id, nome, iniciais, perfis, status) VALUES
  ('aaaaaaaa-0000-0000-0000-000000000011', 'aaaaaaaa-0000-0000-0000-000000000001', 'Admin Teste', 'AT', ARRAY['admin']::perfil_usuario[], 'ativo'),
  ('bbbbbbbb-0000-0000-0000-000000000022', 'bbbbbbbb-0000-0000-0000-000000000002', 'Motorista Teste', 'MT', ARRAY['motorista']::perfil_usuario[], 'ativo');

INSERT INTO clientes (id, nome) VALUES
  ('cccccccc-0000-0000-0000-000000000003', 'Cliente Teste');

INSERT INTO veiculos (id, placa, nome) VALUES
  ('dddddddd-0000-0000-0000-000000000004', 'ABC1D23', 'Caminhao Teste');

INSERT INTO pedidos (id, cliente_id, status, endereco, motorista_id, veiculo_id) VALUES
  ('eeeeeeee-0000-0000-0000-000000000005', 'cccccccc-0000-0000-0000-000000000003', 'agendado', 'Rua Teste, 100', NULL, NULL);

-- ============================================================
-- 1. TRIGGER: em_andamento sem motorista é rejeitado
-- ============================================================

DO $$
BEGIN
  BEGIN
    UPDATE pedidos SET status = 'em_andamento', motorista_id = NULL
      WHERE id = 'eeeeeeee-0000-0000-0000-000000000005';
    RAISE EXCEPTION 'FALHA: UPDATE para em_andamento sem motorista passou';
  EXCEPTION WHEN SQLSTATE 'P0003' THEN
    RAISE NOTICE 'OK: UPDATE para em_andamento sem motorista bloqueado (P0003)';
  END;
END $$;

DO $$
BEGIN
  BEGIN
    INSERT INTO pedidos (cliente_id, status, endereco, motorista_id)
      VALUES ('cccccccc-0000-0000-0000-000000000003', 'em_andamento', 'Rua Teste, 200', NULL);
    RAISE EXCEPTION 'FALHA: INSERT em_andamento sem motorista passou';
  EXCEPTION WHEN SQLSTATE 'P0003' THEN
    RAISE NOTICE 'OK: INSERT em_andamento sem motorista bloqueado (P0003)';
  END;
END $$;

-- ============================================================
-- 2. RLS: motorista NÃO consegue se atribuir a um agendado
-- ============================================================

SET ROLE authenticated;
SET request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-000000000002"}';

DO $$
DECLARE
  afetados integer;
BEGIN
  UPDATE pedidos
     SET motorista_id = 'bbbbbbbb-0000-0000-0000-000000000022', status = 'em_andamento'
   WHERE id = 'eeeeeeee-0000-0000-0000-000000000005';
  GET DIAGNOSTICS afetados = ROW_COUNT;
  IF afetados <> 0 THEN
    RAISE EXCEPTION 'FALHA: motorista conseguiu alterar pedido que não é dele';
  END IF;
  RAISE NOTICE 'OK: motorista bloqueado pela RLS ao se atribuir ao agendado';
END $$;

-- ============================================================
-- 3. RLS: admin consegue associar motorista e iniciar a viagem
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
  RAISE NOTICE 'OK: admin associou motorista e o pedido foi para em_andamento';
END $$;

RESET ROLE;

\echo 'Sonda motorista_em_andamento_rls: TODAS AS CHECAGENS PASSARAM'
