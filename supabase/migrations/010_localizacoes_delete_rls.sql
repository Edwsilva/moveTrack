-- 010_localizacoes_delete_rls.sql
-- Adiciona política de DELETE para localizacoes

-- Permite que o motorista delete sua própria localização
CREATE POLICY "localizacoes_delete_own"
  ON localizacoes FOR DELETE
  USING (
    usuario_id IN (
      SELECT id FROM usuarios WHERE user_id = auth.uid()
    )
  );

-- Permite que admin delete qualquer localização
CREATE POLICY "localizacoes_delete_admin"
  ON localizacoes FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE user_id = auth.uid()
        AND 'admin' = ANY(perfis)
    )
  );
