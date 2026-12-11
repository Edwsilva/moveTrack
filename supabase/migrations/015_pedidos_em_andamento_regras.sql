-- 015_pedidos_em_andamento_regras.sql
-- Invariantes da viagem "em andamento":
-- 1. exige um motorista associado (P0003)
-- 2. exige um veículo associado (P0004)
-- 3. um motorista só pode estar em uma viagem em andamento (P0005)
-- 4. um veículo só pode estar em uma viagem em andamento (P0006)

-- Substitui o trigger da 014 (que só cobria a regra do motorista).
DROP TRIGGER IF EXISTS pedidos_exigir_motorista_em_andamento ON pedidos;
DROP FUNCTION IF EXISTS pedidos_exigir_motorista_em_andamento();

CREATE OR REPLACE FUNCTION pedidos_validar_em_andamento()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'em_andamento' AND NEW.motorista_id IS NULL THEN
    RAISE EXCEPTION 'Viagem em andamento exige um motorista associado' USING ERRCODE = 'P0003';
  END IF;

  IF NEW.status = 'em_andamento' AND NEW.veiculo_id IS NULL THEN
    RAISE EXCEPTION 'Viagem em andamento exige um veículo associado' USING ERRCODE = 'P0004';
  END IF;

  IF NEW.status = 'em_andamento' AND NEW.motorista_id IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM pedidos
      WHERE motorista_id = NEW.motorista_id
        AND status = 'em_andamento'
        AND id <> NEW.id
    ) THEN
      RAISE EXCEPTION 'O motorista já está em outra viagem em andamento' USING ERRCODE = 'P0005';
    END IF;
  END IF;

  IF NEW.status = 'em_andamento' AND NEW.veiculo_id IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM pedidos
      WHERE veiculo_id = NEW.veiculo_id
        AND status = 'em_andamento'
        AND id <> NEW.id
    ) THEN
      RAISE EXCEPTION 'O veículo já está em outra viagem em andamento' USING ERRCODE = 'P0006';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS pedidos_validar_em_andamento ON pedidos;
CREATE TRIGGER pedidos_validar_em_andamento
  BEFORE INSERT OR UPDATE ON pedidos
  FOR EACH ROW EXECUTE FUNCTION pedidos_validar_em_andamento();
