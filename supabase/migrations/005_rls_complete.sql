-- 005_rls_complete.sql
-- Políticas completas para todas as tabelas
-- Execute no SQL Editor do Supabase

-- ============================================================
-- USUARIOS - falta DELETE admin
-- ============================================================

CREATE POLICY "usuarios_delete_admin"
  ON usuarios FOR DELETE
  USING (is_admin());

-- ============================================================
-- VEICULOS - falta DELETE admin
-- ============================================================

CREATE POLICY "veiculos_delete_admin"
  ON veiculos FOR DELETE
  USING (is_admin());

-- ============================================================
-- USUARIO_VEICULO - falta DELETE admin
-- ============================================================

CREATE POLICY "usuario_veiculo_delete_admin"
  ON usuario_veiculo FOR DELETE
  USING (is_admin());

-- ============================================================
-- LOCALIZACOES - falta DELETE admin
-- ============================================================

CREATE POLICY "localizacoes_delete_admin"
  ON localizacoes FOR DELETE
  USING (is_admin());

-- ============================================================
-- BASES - falta DELETE admin
-- ============================================================

CREATE POLICY "bases_delete_admin"
  ON bases FOR DELETE
  USING (is_admin());

-- ============================================================
-- EVENTOS_BASE - falta DELETE admin
-- ============================================================

CREATE POLICY "eventos_base_delete_admin"
  ON eventos_base FOR DELETE
  USING (is_admin());
