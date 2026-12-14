-- 016_remove_pin_hash.sql
-- Remove o campo de PIN do cadastro/login de usuários

ALTER TABLE usuarios DROP COLUMN IF EXISTS pin_hash;
