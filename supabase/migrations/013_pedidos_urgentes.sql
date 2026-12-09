-- 013_pedidos_urgentes.sql
-- Pedidos urgentes e priorização com realocação de motorista (MOV-7)

ALTER TABLE pedidos
  ADD COLUMN IF NOT EXISTS urgente BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_pedidos_urgente ON pedidos(urgente) WHERE urgente;

-- Prioriza um pedido urgente:
-- 1. a viagem em andamento escolhida volta para "agendado"
-- 2. o motorista (e o veículo) dessa viagem são retirados dela
-- 3. o motorista (e o veículo) são realocados para o pedido urgente
-- 4. o pedido urgente passa para "em_andamento"
-- Tudo acontece numa única transação; qualquer falha desfaz a operação.
CREATE OR REPLACE FUNCTION priorizar_pedido_urgente(
  p_pedido_urgente_id UUID,
  p_pedido_em_andamento_id UUID
)
RETURNS TABLE (
  pedido_urgente_numero INTEGER,
  pedido_reagendado_numero INTEGER,
  motorista_id UUID
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_urgente pedidos%ROWTYPE;
  v_andamento pedidos%ROWTYPE;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM usuarios
    WHERE user_id = auth.uid() AND 'admin' = ANY(perfis)
  ) THEN
    RAISE EXCEPTION 'Sem permissão para priorizar pedidos' USING ERRCODE = '42501';
  END IF;

  IF p_pedido_urgente_id = p_pedido_em_andamento_id THEN
    RAISE EXCEPTION 'Selecione uma viagem diferente do pedido urgente' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_urgente FROM pedidos WHERE id = p_pedido_urgente_id FOR UPDATE;
  SELECT * INTO v_andamento FROM pedidos WHERE id = p_pedido_em_andamento_id FOR UPDATE;

  IF v_urgente.id IS NULL OR v_andamento.id IS NULL THEN
    RAISE EXCEPTION 'Pedido não encontrado' USING ERRCODE = 'P0002';
  END IF;

  IF NOT v_urgente.urgente THEN
    RAISE EXCEPTION 'O pedido #% não está marcado como urgente', v_urgente.numero
      USING ERRCODE = 'P0001';
  END IF;

  IF v_urgente.status NOT IN ('novo', 'agendado') THEN
    RAISE EXCEPTION 'O pedido #% não está agendado', v_urgente.numero
      USING ERRCODE = 'P0001';
  END IF;

  IF v_andamento.status <> 'em_andamento' THEN
    RAISE EXCEPTION 'O pedido #% não está em andamento', v_andamento.numero
      USING ERRCODE = 'P0001';
  END IF;

  IF v_andamento.motorista_id IS NULL THEN
    RAISE EXCEPTION 'O pedido #% não tem motorista para realocar', v_andamento.numero
      USING ERRCODE = 'P0001';
  END IF;

  UPDATE pedidos
  SET status = 'agendado',
      motorista_id = NULL,
      veiculo_id = NULL,
      reagendamentos = COALESCE(reagendamentos, 0) + 1
  WHERE id = v_andamento.id;

  UPDATE pedidos
  SET status = 'em_andamento',
      motorista_id = v_andamento.motorista_id,
      veiculo_id = COALESCE(v_andamento.veiculo_id, v_urgente.veiculo_id)
  WHERE id = v_urgente.id;

  RETURN QUERY SELECT v_urgente.numero, v_andamento.numero, v_andamento.motorista_id;
END;
$$;

GRANT EXECUTE ON FUNCTION priorizar_pedido_urgente(UUID, UUID) TO authenticated;
