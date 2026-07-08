-- 003_rls_policies.sql
-- Políticas de Row Level Security para o sistema

-- ============================================================
-- FUNÇÃO AUXILIAR (evita recursão no RLS)
-- ============================================================

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM usuarios
    WHERE user_id = auth.uid()
      AND 'admin' = ANY(perfis)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================
-- USUARIOS
-- ============================================================

DROP POLICY IF EXISTS "usuarios_select_own" ON usuarios;
DROP POLICY IF EXISTS "usuarios_select_authenticated" ON usuarios;
DROP POLICY IF EXISTS "usuarios_update_own" ON usuarios;
DROP POLICY IF EXISTS "usuarios_admin_all" ON usuarios;

CREATE POLICY "usuarios_select_own"
  ON usuarios FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "usuarios_select_authenticated"
  ON usuarios FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "usuarios_update_own"
  ON usuarios FOR UPDATE
  USING (auth.uid() = user_id);

-- ============================================================
-- VEICULOS
-- ============================================================

DROP POLICY IF EXISTS "veiculos_select_authenticated" ON veiculos;
DROP POLICY IF EXISTS "veiculos_admin_all" ON veiculos;

CREATE POLICY "veiculos_select_authenticated"
  ON veiculos FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "veiculos_admin_all"
  ON veiculos FOR ALL
  USING (is_admin());

-- ============================================================
-- USUARIO_VEICULO
-- ============================================================

DROP POLICY IF EXISTS "usuario_veiculo_select_authenticated" ON usuario_veiculo;
DROP POLICY IF EXISTS "usuario_veiculo_admin_all" ON usuario_veiculo;

CREATE POLICY "usuario_veiculo_select_authenticated"
  ON usuario_veiculo FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "usuario_veiculo_admin_all"
  ON usuario_veiculo FOR ALL
  USING (is_admin());

-- ============================================================
-- LOCALIZACOES
-- ============================================================

DROP POLICY IF EXISTS "localizacoes_select_authenticated" ON localizacoes;
DROP POLICY IF EXISTS "localizacoes_insert_authenticated" ON localizacoes;
DROP POLICY IF EXISTS "localizacoes_update_authenticated" ON localizacoes;

CREATE POLICY "localizacoes_select_authenticated"
  ON localizacoes FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "localizacoes_insert_authenticated"
  ON localizacoes FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "localizacoes_update_authenticated"
  ON localizacoes FOR UPDATE
  USING (auth.uid() IS NOT NULL);

-- ============================================================
-- BASES
-- ============================================================

DROP POLICY IF EXISTS "bases_select_authenticated" ON bases;
DROP POLICY IF EXISTS "bases_admin_all" ON bases;

CREATE POLICY "bases_select_authenticated"
  ON bases FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "bases_admin_all"
  ON bases FOR ALL
  USING (is_admin());

-- ============================================================
-- EVENTOS_BASE
-- ============================================================

DROP POLICY IF EXISTS "eventos_base_select_authenticated" ON eventos_base;
DROP POLICY IF EXISTS "eventos_base_insert_authenticated" ON eventos_base;
DROP POLICY IF EXISTS "eventos_base_update_authenticated" ON eventos_base;

CREATE POLICY "eventos_base_select_authenticated"
  ON eventos_base FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "eventos_base_insert_authenticated"
  ON eventos_base FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "eventos_base_update_authenticated"
  ON eventos_base FOR UPDATE
  USING (auth.uid() IS NOT NULL);
