-- Define edwsilva@gmail.com como admin
-- Execute no SQL Editor do Supabase

UPDATE usuarios
SET perfis = ARRAY['admin']::perfil_usuario[]
WHERE email = 'edwsilva@gmail.com';

-- Se não existir registro na tabela usuarios, cria um vinculado ao auth.users
INSERT INTO usuarios (user_id, nome, iniciais, email, perfis, status)
SELECT
  au.id,
  COALESCE(au.raw_user_meta_data->>'full_name', au.raw_user_meta_data->>'name', au.email),
  UPPER(SUBSTRING(COALESCE(au.raw_user_meta_data->>'full_name', au.email) FROM 1 FOR 2)),
  au.email,
  ARRAY['admin']::perfil_usuario[],
  'ativo'
FROM auth.users au
WHERE au.email = 'edwsilva@gmail.com'
  AND NOT EXISTS (
    SELECT 1 FROM usuarios u WHERE u.user_id = au.id
  );
