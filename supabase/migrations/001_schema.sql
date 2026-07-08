-- 001_schema.sql
-- Execute no SQL Editor do Supabase Dashboard
-- Schema completo do sistema de rastreamento de veículos

-- ============================================================
-- ENUMS
-- ============================================================

DO $$ BEGIN
  CREATE TYPE perfil_usuario AS ENUM ('motorista', 'financas', 'admin', 'user');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE status_usuario AS ENUM ('ativo', 'inativo', 'convidado');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================
-- TABELAS
-- ============================================================

-- 1. Usuários do sistema vinculados ao auth.users
CREATE TABLE IF NOT EXISTS usuarios (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES auth.users(id) UNIQUE,
  nome       TEXT NOT NULL,
  apelido    TEXT,
  iniciais   TEXT NOT NULL,
  cor        TEXT NOT NULL DEFAULT '#3b82f6',
  avatar_url TEXT,
  email      TEXT,
  telefone   TEXT,
  perfis     perfil_usuario[] NOT NULL DEFAULT ARRAY['user']::perfil_usuario[],
  status     status_usuario NOT NULL DEFAULT 'convidado',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Veículos
CREATE TABLE IF NOT EXISTS veiculos (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  placa      TEXT NOT NULL UNIQUE,
  nome       TEXT NOT NULL,
  modelo     TEXT,
  ativo      BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Vínculo usuario <-> veículo (N:N com período)
--    Um veículo pode ser usado por vários usuários ao longo do tempo
--    e um usuário pode usar vários veículos.
--    fim = NULL indica vínculo ativo no momento.
CREATE TABLE IF NOT EXISTS usuario_veiculo (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id  UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  veiculo_id  UUID NOT NULL REFERENCES veiculos(id) ON DELETE CASCADE,
  inicio      TIMESTAMPTZ NOT NULL DEFAULT now(),
  fim         TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- 4. Posição atual dos veículos (1 linha por veículo, sempre sobrescrita)
--    O usuario ativo é identificado via usuario_veiculo.
CREATE TABLE IF NOT EXISTS localizacoes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  veiculo_id  UUID NOT NULL REFERENCES veiculos(id)  ON DELETE CASCADE,
  usuario_id  UUID REFERENCES usuarios(id),
  latitude    DOUBLE PRECISION NOT NULL,
  longitude   DOUBLE PRECISION NOT NULL,
  precisao    DOUBLE PRECISION,
  updated_at  TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT localizacoes_veiculo_unique UNIQUE (veiculo_id)
);

-- 5. Bases (geocercas)
--    Ponto central + raio em metros que define a área da base.
CREATE TABLE IF NOT EXISTS bases (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome        TEXT NOT NULL,
  latitude    DOUBLE PRECISION NOT NULL,
  longitude   DOUBLE PRECISION NOT NULL,
  raio_metros INTEGER NOT NULL DEFAULT 100,
  ativa       BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- 6. Eventos de entrada e saída na base
--    Registrado quando o veículo entra ou sai da geocerca.
--    duracao_min é calculada automaticamente ao preencher saida_at.
CREATE TABLE IF NOT EXISTS eventos_base (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  veiculo_id  UUID NOT NULL REFERENCES veiculos(id) ON DELETE CASCADE,
  usuario_id  UUID          REFERENCES usuarios(id),
  base_id     UUID NOT NULL REFERENCES bases(id)    ON DELETE CASCADE,
  entrada_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  saida_at    TIMESTAMPTZ,
  duracao_min INTEGER GENERATED ALWAYS AS (
                CAST(EXTRACT(EPOCH FROM (saida_at - entrada_at)) / 60 AS INTEGER)
              ) STORED,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- ÍNDICES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_usuario_veiculo_usuario  ON usuario_veiculo(usuario_id);
CREATE INDEX IF NOT EXISTS idx_usuario_veiculo_veiculo  ON usuario_veiculo(veiculo_id);

CREATE INDEX IF NOT EXISTS idx_localizacoes_updated     ON localizacoes(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_eventos_base_veiculo     ON eventos_base(veiculo_id);
CREATE INDEX IF NOT EXISTS idx_eventos_base_usuario     ON eventos_base(usuario_id);
CREATE INDEX IF NOT EXISTS idx_eventos_base_base        ON eventos_base(base_id);
CREATE INDEX IF NOT EXISTS idx_eventos_base_entrada     ON eventos_base(entrada_at DESC);

CREATE INDEX IF NOT EXISTS idx_usuarios_status          ON usuarios(status);
CREATE INDEX IF NOT EXISTS idx_usuarios_perfis          ON usuarios USING GIN(perfis);

-- ============================================================
-- REALTIME
-- ============================================================

-- Posição dos veículos: painel admin recebe atualização em tempo real
ALTER PUBLICATION supabase_realtime ADD TABLE localizacoes;

-- Eventos de base: útil para alertas e dashboard
ALTER PUBLICATION supabase_realtime ADD TABLE eventos_base;

-- ============================================================
-- FUNÇÕES
-- ============================================================

-- Atualiza a posição atual do veículo (upsert: 1 linha por veículo)
-- Chamada pelo browser do usuário via watchPosition()
DROP FUNCTION IF EXISTS upsert_localizacao(uuid,double precision,double precision,double precision,uuid);
CREATE OR REPLACE FUNCTION upsert_localizacao(
  p_veiculo_id  UUID,
  p_latitude    DOUBLE PRECISION,
  p_longitude   DOUBLE PRECISION,
  p_precisao    DOUBLE PRECISION DEFAULT NULL,
  p_usuario_id  UUID             DEFAULT NULL
) RETURNS void AS $$
BEGIN
  INSERT INTO localizacoes (veiculo_id, usuario_id, latitude, longitude, precisao, updated_at)
  VALUES (p_veiculo_id, p_usuario_id, p_latitude, p_longitude, p_precisao, now())
  ON CONFLICT (veiculo_id)
  DO UPDATE SET
    usuario_id = EXCLUDED.usuario_id,
    latitude   = EXCLUDED.latitude,
    longitude  = EXCLUDED.longitude,
    precisao   = EXCLUDED.precisao,
    updated_at = EXCLUDED.updated_at;
END;
$$ LANGUAGE plpgsql;

-- Registra entrada do veículo na base
-- Chamada quando o browser detecta que o veículo entrou na geocerca
-- Ignora se já houver uma entrada aberta para o mesmo veículo+base
DROP FUNCTION IF EXISTS registrar_entrada_base(uuid,uuid,uuid);
CREATE OR REPLACE FUNCTION registrar_entrada_base(
  p_veiculo_id UUID,
  p_base_id    UUID,
  p_usuario_id UUID DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_evento_id UUID;
BEGIN
  IF EXISTS (
    SELECT 1 FROM eventos_base
    WHERE veiculo_id = p_veiculo_id
      AND base_id    = p_base_id
      AND saida_at IS NULL
  ) THEN
    RETURN NULL;
  END IF;

  INSERT INTO eventos_base (veiculo_id, usuario_id, base_id, entrada_at)
  VALUES (p_veiculo_id, p_usuario_id, p_base_id, now())
  RETURNING id INTO v_evento_id;

  RETURN v_evento_id;
END;
$$ LANGUAGE plpgsql;

-- Registra saída do veículo da base
-- Chamada quando o browser detecta que o veículo saiu da geocerca
DROP FUNCTION IF EXISTS registrar_saida_base(uuid,uuid);
CREATE OR REPLACE FUNCTION registrar_saida_base(
  p_veiculo_id UUID,
  p_base_id    UUID
) RETURNS void AS $$
BEGIN
  UPDATE eventos_base
  SET saida_at = now()
  WHERE veiculo_id = p_veiculo_id
    AND base_id    = p_base_id
    AND saida_at IS NULL;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- VIEWS
-- ============================================================

-- Trigger para atualizar updated_at automaticamente
DROP FUNCTION IF EXISTS set_updated_at() CASCADE;
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS usuarios_updated_at ON usuarios;
CREATE TRIGGER usuarios_updated_at
  BEFORE UPDATE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Viagens registradas hoje com duração
CREATE OR REPLACE VIEW viagens_hoje AS
SELECT
  v.nome        AS veiculo,
  v.placa,
  u.nome        AS usuario,
  b.nome        AS base,
  e.entrada_at,
  e.saida_at,
  e.duracao_min,
  DATE(e.entrada_at AT TIME ZONE 'America/Sao_Paulo') AS data
FROM eventos_base e
JOIN veiculos v ON v.id = e.veiculo_id
JOIN bases    b ON b.id = e.base_id
LEFT JOIN usuarios u ON u.id = e.usuario_id
WHERE DATE(e.entrada_at AT TIME ZONE 'America/Sao_Paulo')
    = CURRENT_DATE AT TIME ZONE 'America/Sao_Paulo';

-- Posição atual de todos os veículos ativos com usuário
CREATE OR REPLACE VIEW veiculos_em_campo AS
SELECT
  v.id          AS veiculo_id,
  v.nome        AS veiculo,
  v.placa,
  u.nome        AS usuario,
  u.cor         AS cor_usuario,
  l.latitude,
  l.longitude,
  l.updated_at  AS ultima_atualizacao
FROM localizacoes l
JOIN veiculos v ON v.id = l.veiculo_id
LEFT JOIN usuarios u ON u.id = l.usuario_id
WHERE v.ativo = true;
