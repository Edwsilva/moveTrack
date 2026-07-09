-- 009_clientes_pedidos.sql
-- Tabelas de clientes e pedidos

-- ============================================================
-- ENUMS
-- ============================================================

DO $$ BEGIN
  CREATE TYPE status_pedido AS ENUM ('novo', 'agendado', 'em_andamento', 'finalizado', 'cancelado');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE tipo_entrega AS ENUM ('ENTREGA', 'COLETA');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================
-- TABELAS
-- ============================================================

-- 1. Clientes
CREATE TABLE IF NOT EXISTS clientes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome       TEXT NOT NULL,
  telefone   TEXT,
  email      TEXT,
  endereco   TEXT,
  complemento TEXT,
  latitude   DOUBLE PRECISION,
  longitude  DOUBLE PRECISION,
  ativo      BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Pedidos
CREATE TABLE IF NOT EXISTS pedidos (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero          SERIAL UNIQUE,
  cliente_id      UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  motorista_id    UUID REFERENCES usuarios(id),
  veiculo_id      UUID REFERENCES veiculos(id),
  status          status_pedido NOT NULL DEFAULT 'novo',
  data_entrega    DATE,
  hora_entrega    TIME,
  endereco        TEXT NOT NULL,
  complemento     TEXT,
  distancia_km    DOUBLE PRECISION,
  volume_litros   DOUBLE PRECISION,
  observacao      TEXT,
  reagendamentos  INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- 3. Itens do pedido (entregas/coleitas)
CREATE TABLE IF NOT EXISTS pedido_itens (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id    UUID NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  tipo         tipo_entrega NOT NULL,
  quantidade   INTEGER NOT NULL DEFAULT 1,
  volume_litros DOUBLE PRECISION NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- ÍNDICES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_pedidos_cliente      ON pedidos(cliente_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_motorista    ON pedidos(motorista_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_status       ON pedidos(status);
CREATE INDEX IF NOT EXISTS idx_pedidos_data         ON pedidos(data_entrega);
CREATE INDEX IF NOT EXISTS idx_pedidos_created      ON pedidos(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_pedido_itens_pedido  ON pedido_itens(pedido_id);

CREATE INDEX IF NOT EXISTS idx_clientes_nome        ON clientes(nome);
CREATE INDEX IF NOT EXISTS idx_clientes_ativo       ON clientes(ativo);

-- ============================================================
-- TRIGGERS
-- ============================================================

DROP TRIGGER IF EXISTS clientes_updated_at ON clientes;
CREATE TRIGGER clientes_updated_at
  BEFORE UPDATE ON clientes
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS pedidos_updated_at ON pedidos;
CREATE TRIGGER pedidos_updated_at
  BEFORE UPDATE ON pedidos
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- RLS (Row Level Security)
-- ============================================================

ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedido_itens ENABLE ROW LEVEL SECURITY;

-- Políticas para clientes (admin pode tudo, outros apenas leitura)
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

-- Políticas para pedidos (admin pode tudo, motorista vê seus)
CREATE POLICY "pedidos_select" ON pedidos
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND (
          'admin' = ANY(perfis)
          OR id = pedidos.motorista_id
        )
    )
  );

CREATE POLICY "pedidos_insert" ON pedidos
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

CREATE POLICY "pedidos_update" ON pedidos
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND (
          'admin' = ANY(perfis)
          OR id = pedidos.motorista_id
        )
    )
  );

CREATE POLICY "pedidos_delete" ON pedidos
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

-- Políticas para itens do pedido
CREATE POLICY "pedido_itens_select" ON pedido_itens
  FOR SELECT USING (true);

CREATE POLICY "pedido_itens_insert" ON pedido_itens
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

CREATE POLICY "pedido_itens_update" ON pedido_itens
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

CREATE POLICY "pedido_itens_delete" ON pedido_itens
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

-- ============================================================
-- FUNÇÕES AUXILIARES
-- ============================================================

-- Função para buscar pedidos com dados completos
CREATE OR REPLACE FUNCTION get_pedidos_completos(
  p_status status_pedido DEFAULT NULL,
  p_data DATE DEFAULT NULL,
  p_motorista_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  numero INTEGER,
  cliente_nome TEXT,
  cliente_telefone TEXT,
  motorista_id UUID,
  motorista_nome TEXT,
  motorista_iniciais TEXT,
  motorista_cor TEXT,
  veiculo_id UUID,
  veiculo_nome TEXT,
  status status_pedido,
  data_entrega DATE,
  hora_entrega TIME,
  endereco TEXT,
  complemento TEXT,
  distancia_km DOUBLE PRECISION,
  volume_litros DOUBLE PRECISION,
  observacao TEXT,
  reagendamentos INTEGER,
  created_at TIMESTAMPTZ,
  itens JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.numero,
    c.nome AS cliente_nome,
    c.telefone AS cliente_telefone,
    p.motorista_id,
    u.nome AS motorista_nome,
    u.iniciais AS motorista_iniciais,
    u.cor AS motorista_cor,
    p.veiculo_id,
    v.nome AS veiculo_nome,
    p.status,
    p.data_entrega,
    p.hora_entrega,
    p.endereco,
    p.complemento,
    p.distancia_km,
    p.volume_litros,
    p.observacao,
    p.reagendamentos,
    p.created_at,
    COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
        'tipo', pi.tipo,
        'quantidade', pi.quantidade,
        'volume_litros', pi.volume_litros
      )) FROM pedido_itens pi WHERE pi.pedido_id = p.id),
      '[]'::jsonb
    ) AS itens
  FROM pedidos p
  JOIN clientes c ON c.id = p.cliente_id
  LEFT JOIN usuarios u ON u.id = p.motorista_id
  LEFT JOIN veiculos v ON v.id = p.veiculo_id
  WHERE (p_status IS NULL OR p.status = p_status)
    AND (p_data IS NULL OR p.data_entrega = p_data)
    AND (p_motorista_id IS NULL OR p.motorista_id = p_motorista_id)
  ORDER BY p.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- Função para resumir pedidos por status (para dashboard)
CREATE OR REPLACE FUNCTION get_pedidos_resumo()
RETURNS TABLE (
  status status_pedido,
  count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.status,
    COUNT(*) AS count
  FROM pedidos p
  WHERE p.data_entrega = CURRENT_DATE
  GROUP BY p.status;
END;
$$ LANGUAGE plpgsql;
