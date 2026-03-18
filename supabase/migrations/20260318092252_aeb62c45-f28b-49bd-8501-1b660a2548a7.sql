UPDATE public.user_subscriptions
SET plan = 'premium', status = 'active', updated_at = now()
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'felixngurez@gmail.com' LIMIT 1
);