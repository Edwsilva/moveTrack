-- 008_add_pin.sql
-- Adiciona campo pin_hash para login por PIN

ALTER TABLE usuarios ADD COLUMN pin_hash TEXT;

-- Preencher user_id faltante para o edwsilva@gmail.com se necessário
UPDATE usuarios
SET user_id = (
  SELECT id FROM auth.users WHERE email = 'edwsilva@gmail.com'
)
WHERE email = 'edwsilva@gmail.com'
  AND user_id IS NULL;
