-- ============================================================
-- SQL COMPLETO: Clientes com todos os campos (PF/PJ)
-- Execute este único script no SQL Editor do Supabase
-- ============================================================

-- Garante que a função set_updated_at() existe
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Enum tipo_cliente
DO $$ BEGIN
  CREATE TYPE tipo_cliente AS ENUM ('PF', 'PJ');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Tabela clientes com todos os campos
CREATE TABLE IF NOT EXISTS clientes (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome                   TEXT NOT NULL,
  tipo_cliente           tipo_cliente DEFAULT 'PF',
  cpf                    TEXT,
  cnpj                   TEXT,
  telefone               TEXT,
  whatsapp               TEXT,
  email                  TEXT,
  email_financeiro       TEXT,
  cep                    TEXT,
  endereco               TEXT,
  numero                 TEXT,
  complemento            TEXT,
  observacoes            TEXT,
  observacoes_endereco   TEXT,
  latitude               DOUBLE PRECISION,
  longitude              DOUBLE PRECISION,
  ativo                  BOOLEAN DEFAULT true,
  created_at             TIMESTAMPTZ DEFAULT now(),
  updated_at             TIMESTAMPTZ DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_clientes_nome   ON clientes(nome);
CREATE INDEX IF NOT EXISTS idx_clientes_ativo  ON clientes(ativo);
CREATE INDEX IF NOT EXISTS idx_clientes_cpf    ON clientes(cpf);
CREATE INDEX IF NOT EXISTS idx_clientes_cnpj   ON clientes(cnpj);
CREATE INDEX IF NOT EXISTS idx_clientes_tipo   ON clientes(tipo_cliente);

-- Trigger updated_at
DROP TRIGGER IF EXISTS clientes_updated_at ON clientes;
CREATE TRIGGER clientes_updated_at
  BEFORE UPDATE ON clientes
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- RLS
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "clientes_select" ON clientes
  FOR SELECT USING (true);

CREATE POLICY "clientes_insert" ON clientes
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

CREATE POLICY "clientes_update" ON clientes
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

CREATE POLICY "clientes_delete" ON clientes
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );
