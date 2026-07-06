-- 001_rastreio.sql
-- Execute no SQL Editor do Supabase Dashboard

-- 1. Tabela de motoristas vinculada ao auth.users
CREATE TABLE IF NOT EXISTS motoristas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) UNIQUE,
  nome TEXT NOT NULL,
  iniciais TEXT NOT NULL,
  cor TEXT NOT NULL DEFAULT '#3b82f6',
  ativo BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Tabela de localizacoes em tempo real
CREATE TABLE IF NOT EXISTS localizacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  motorista_id UUID REFERENCES motoristas(id) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  precisao DOUBLE PRECISION,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Índices para performance
CREATE INDEX IF NOT EXISTS idx_localizacoes_motorista ON localizacoes(motorista_id);
CREATE INDEX IF NOT EXISTS idx_localizacoes_updated ON localizacoes(updated_at DESC);

-- 4. Habilitar Realtime na tabela localizacoes
ALTER PUBLICATION supabase_realtime ADD TABLE localizacoes;

-- 5. Função para upsert de localizacao (sempre uma por motorista)
CREATE OR REPLACE FUNCTION upsert_localizacao(
  p_motorista_id UUID,
  p_latitude DOUBLE PRECISION,
  p_longitude DOUBLE PRECISION,
  p_precisao DOUBLE PRECISION DEFAULT NULL
) RETURNS void AS $$
BEGIN
  INSERT INTO localizacoes (motorista_id, latitude, longitude, precisao, updated_at)
  VALUES (p_motorista_id, p_latitude, p_longitude, p_precisao, now())
  ON CONFLICT (motorista_id)
  DO UPDATE SET
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    precisao = EXCLUDED.precisao,
    updated_at = EXCLUDED.updated_at;
END;
$$ LANGUAGE plpgsql;

-- 6. Unique constraint para upsert funcionar
ALTER TABLE localizacoes ADD CONSTRAINT localizacoes_motorista_unique UNIQUE (motorista_id);
