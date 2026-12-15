-- 018_perfil_unico.sql
-- Cada usuário tem exatamente um perfil (admin | motorista | financas | user)
-- e apenas administradores podem alterar perfil ou status.

BEGIN;

  -- Perfis sem elemento: cai para 'user'
  UPDATE usuarios
     SET perfis = ARRAY['user']::perfil_usuario[]
   WHERE COALESCE(array_length(perfis, 1), 0) = 0;

  -- Perfis com mais de um elemento: mantém o de maior prioridade
  UPDATE usuarios
     SET perfis = ARRAY[(
       CASE
         WHEN 'admin'     = ANY(perfis) THEN 'admin'
         WHEN 'motorista' = ANY(perfis) THEN 'motorista'
         WHEN 'financas'  = ANY(perfis) THEN 'financas'
         ELSE 'user'
       END)::perfil_usuario]
   WHERE array_length(perfis, 1) > 1;

  -- Invariante garantida pelo banco (DROP antes: ADD não é idempotente)
  ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS usuarios_perfis_unico;

  ALTER TABLE usuarios
    ADD CONSTRAINT usuarios_perfis_unico
    CHECK (COALESCE(array_length(perfis, 1), 0) = 1);

  -- Somente admin altera perfil/status; demais colunas da própria linha seguem liberadas
  CREATE OR REPLACE FUNCTION usuarios_bloqueia_mudanca_privilegio()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public
  AS $$
  BEGIN
    IF TG_OP = 'UPDATE'
       AND NEW.perfis IS NOT DISTINCT FROM OLD.perfis
       AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
      RETURN NEW;
    END IF;

    -- auth.uid() nulo: service role, SQL editor e scripts de teste
    IF auth.uid() IS NULL
       OR EXISTS (
         SELECT 1 FROM usuarios
          WHERE user_id = auth.uid()
            AND 'admin' = ANY(perfis)
       ) THEN
      RETURN NEW;
    END IF;

    RAISE EXCEPTION 'Apenas administradores podem alterar perfil ou status';
  END;
  $$;

  DROP TRIGGER IF EXISTS usuarios_protege_privilegio ON usuarios;

  CREATE TRIGGER usuarios_protege_privilegio
    BEFORE INSERT OR UPDATE ON usuarios
    FOR EACH ROW
    EXECUTE FUNCTION usuarios_bloqueia_mudanca_privilegio();

COMMIT;
