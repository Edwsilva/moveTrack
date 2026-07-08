-- 006_rls_fix_insert.sql
-- Corrige política INSERT de usuarios usando verificação inline

-- Remove política antiga que usa is_admin()
DROP POLICY IF EXISTS "usuarios_insert_admin" ON usuarios;

-- Cria política com verificação inline (sem função)
CREATE POLICY "usuarios_insert_admin"
  ON usuarios FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );
