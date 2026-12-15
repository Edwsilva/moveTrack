-- 019_senha_temporaria.sql
-- Senha inicial gerada na criação: o usuário deve trocar no primeiro acesso.
-- A flag só é limpa pelo servidor, junto com a troca real da senha.

BEGIN;

  ALTER TABLE usuarios
    ADD COLUMN IF NOT EXISTS senha_temporaria BOOLEAN NOT NULL DEFAULT false;

  CREATE OR REPLACE FUNCTION usuarios_bloqueia_mudanca_privilegio()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public
  AS $$
  BEGIN
    -- Só o servidor (service role) conclui a troca de senha obrigatória
    IF TG_OP = 'UPDATE'
       AND auth.uid() IS NOT NULL
       AND OLD.senha_temporaria
       AND NOT NEW.senha_temporaria THEN
      RAISE EXCEPTION 'A troca de senha obrigatória só pode ser concluída pelo servidor';
    END IF;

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

COMMIT;
