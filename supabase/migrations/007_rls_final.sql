-- 007_rls_final.sql
-- Políticas RLS consolidadas com verificação inline
-- Execute no SQL Editor do Supabase

-- ============================================================
-- LIMPAR POLÍTICAS EXISTENTES
-- ============================================================

-- Usuarios
DROP POLICY IF EXISTS "usuarios_select_own" ON usuarios;
DROP POLICY IF EXISTS "usuarios_select_authenticated" ON usuarios;
DROP POLICY IF EXISTS "usuarios_update_own" ON usuarios;
DROP POLICY IF EXISTS "usuarios_insert_admin" ON usuarios;
DROP POLICY IF EXISTS "usuarios_delete_admin" ON usuarios;

-- Veiculos
DROP POLICY IF EXISTS "veiculos_select_authenticated" ON veiculos;
DROP POLICY IF EXISTS "veiculos_admin_all" ON veiculos;
DROP POLICY IF EXISTS "veiculos_delete_admin" ON veiculos;

-- Usuario Veiculo
DROP POLICY IF EXISTS "usuario_veiculo_select_authenticated" ON usuario_veiculo;
DROP POLICY IF EXISTS "usuario_veiculo_admin_all" ON usuario_veiculo;
DROP POLICY IF EXISTS "usuario_veiculo_delete_admin" ON usuario_veiculo;

-- Localizacoes
DROP POLICY IF EXISTS "localizacoes_select_authenticated" ON localizacoes;
DROP POLICY IF EXISTS "localizacoes_insert_authenticated" ON localizacoes;
DROP POLICY IF EXISTS "localizacoes_update_authenticated" ON localizacoes;
DROP POLICY IF EXISTS "localizacoes_delete_admin" ON localizacoes;

-- Bases
DROP POLICY IF EXISTS "bases_select_authenticated" ON bases;
DROP POLICY IF EXISTS "bases_admin_all" ON bases;
DROP POLICY IF EXISTS "bases_delete_admin" ON bases;

-- Eventos Base
DROP POLICY IF EXISTS "eventos_base_select_authenticated" ON eventos_base;
DROP POLICY IF EXISTS "eventos_base_insert_authenticated" ON eventos_base;
DROP POLICY IF EXISTS "eventos_base_update_authenticated" ON eventos_base;
DROP POLICY IF EXISTS "eventos_base_delete_admin" ON eventos_base;

-- Remover função auxiliar
DROP FUNCTION IF EXISTS is_admin();

-- ============================================================
-- USUARIOS
-- ============================================================

-- Qualquer autenticado lê
CREATE POLICY "usuarios_select"
  ON usuarios FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Próprio usuário atualiza
CREATE POLICY "usuarios_update"
  ON usuarios FOR UPDATE
  USING (auth.uid() = user_id);

-- Admin insere
CREATE POLICY "usuarios_insert"
  ON usuarios FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

-- Admin deleta
CREATE POLICY "usuarios_delete"
  ON usuarios FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

-- ============================================================
-- VEICULOS
-- ============================================================

CREATE POLICY "veiculos_select"
  ON veiculos FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "veiculos_insert"
  ON veiculos FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

CREATE POLICY "veiculos_update"
  ON veiculos FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

CREATE POLICY "veiculos_delete"
  ON veiculos FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

-- ============================================================
-- USUARIO_VEICULO
-- ============================================================

CREATE POLICY "usuario_veiculo_select"
  ON usuario_veiculo FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "usuario_veiculo_insert"
  ON usuario_veiculo FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

CREATE POLICY "usuario_veiculo_update"
  ON usuario_veiculo FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

CREATE POLICY "usuario_veiculo_delete"
  ON usuario_veiculo FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

-- ============================================================
-- LOCALIZACOES
-- ============================================================

CREATE POLICY "localizacoes_select"
  ON localizacoes FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "localizacoes_insert"
  ON localizacoes FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "localizacoes_update"
  ON localizacoes FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "localizacoes_delete"
  ON localizacoes FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

-- ============================================================
-- BASES
-- ============================================================

CREATE POLICY "bases_select"
  ON bases FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "bases_insert"
  ON bases FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

CREATE POLICY "bases_update"
  ON bases FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

CREATE POLICY "bases_delete"
  ON bases FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );

-- ============================================================
-- EVENTOS_BASE
-- ============================================================

CREATE POLICY "eventos_base_select"
  ON eventos_base FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "eventos_base_insert"
  ON eventos_base FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "eventos_base_update"
  ON eventos_base FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "eventos_base_delete"
  ON eventos_base FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );
