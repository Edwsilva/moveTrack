-- 017_status_sem_convidado.sql
-- Remove o status 'convidado': o convite por e-mail já impede o acesso até a
-- definição da senha, e nada no sistema transicionava convidado -> ativo.
-- Idempotente: pode ser reexecutada, inclusive após uma tentativa interrompida.

BEGIN;

  -- Reparo de execução anterior interrompida (nenhum estado precisa de limpeza manual)
  DO $$
  BEGIN
    -- C: primeiro rename executado, segundo não
    IF to_regtype('status_usuario') IS NULL
       AND to_regtype('status_usuario_old') IS NOT NULL THEN
      ALTER TYPE status_usuario_old RENAME TO status_usuario;
    END IF;

    -- B: coluna já convertida, renomes pendentes
    IF EXISTS (
         SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'usuarios'
            AND column_name = 'status'
            AND udt_name = 'status_usuario_novo'
       )
       AND to_regtype('status_usuario') IS NOT NULL THEN
      ALTER TYPE status_usuario RENAME TO status_usuario_old;
      ALTER TYPE status_usuario_novo RENAME TO status_usuario;
    END IF;

    -- A': tipo novo órfão, coluna ainda no tipo antigo
    IF EXISTS (
         SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'usuarios'
            AND column_name = 'status'
            AND udt_name = 'status_usuario'
       )
       AND to_regtype('status_usuario_novo') IS NOT NULL THEN
      DROP TYPE status_usuario_novo;
    END IF;
  END $$;

  -- Zera os registros existentes, só se o tipo da coluna ainda aceitar 'convidado'
  DO $$
  BEGIN
    IF EXISTS (
         SELECT 1
           FROM information_schema.columns c
           JOIN pg_type t
             ON t.typname = c.udt_name
            AND t.typnamespace = 'public'::regnamespace
           JOIN pg_enum e
             ON e.enumtypid = t.oid
          WHERE c.table_schema = 'public'
            AND c.table_name = 'usuarios'
            AND c.column_name = 'status'
            AND e.enumlabel = 'convidado'
       ) THEN
      UPDATE usuarios SET status = 'ativo' WHERE status = 'convidado';
    END IF;
  END $$;

  -- O default sai ANTES da troca de tipo: o PostgreSQL não converte enum -> enum
  -- automaticamente e a conversão do default daria erro 42804.
  ALTER TABLE usuarios ALTER COLUMN status DROP DEFAULT;

  -- Recria o enum sem 'convidado' (PostgreSQL não permite DROP VALUE antes da 17)
  DROP TYPE IF EXISTS status_usuario_novo;
  CREATE TYPE status_usuario_novo AS ENUM ('ativo', 'inativo');

  ALTER TABLE usuarios
    ALTER COLUMN status TYPE status_usuario_novo
    USING status::text::status_usuario_novo;

  DROP TYPE IF EXISTS status_usuario_old;

  ALTER TYPE status_usuario RENAME TO status_usuario_old;
  ALTER TYPE status_usuario_novo RENAME TO status_usuario;
  DROP TYPE status_usuario_old;

  -- Default de volta, agora apontando para o tipo novo
  ALTER TABLE usuarios ALTER COLUMN status SET DEFAULT 'ativo';

COMMIT;
