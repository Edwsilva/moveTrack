-- 004_rls_insert_usuario.sql
-- Permite que admin insira novos usuários

CREATE POLICY "usuarios_insert_admin"
  ON usuarios FOR INSERT
  WITH CHECK (is_admin());
