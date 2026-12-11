-- 014_pedidos_motorista_em_andamento.sql
-- Invariante: uma viagem "em andamento" sempre exige um motorista associado (MOV-10)

CREATE OR REPLACE FUNCTION pedidos_exigir_motorista_em_andamento()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'em_andamento' AND NEW.motorista_id IS NULL THEN
    RAISE EXCEPTION 'Viagem em andamento exige um motorista associado' USING ERRCODE = 'P0003';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS pedidos_exigir_motorista_em_andamento ON pedidos;
CREATE TRIGGER pedidos_exigir_motorista_em_andamento
  BEFORE INSERT OR UPDATE ON pedidos
  FOR EACH ROW EXECUTE FUNCTION pedidos_exigir_motorista_em_andamento();
