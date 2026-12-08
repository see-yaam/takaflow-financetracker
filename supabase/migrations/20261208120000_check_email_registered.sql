-- Check whether a confirmed account already exists for an email without
-- dispatching an OTP email or triggering Auth's 60-second email rate limit.
CREATE OR REPLACE FUNCTION public.check_email_registered(target_email text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users
    WHERE lower(email) = lower(trim(coalesce(target_email, '')))
      AND email_confirmed_at IS NOT NULL
  );
$$;

REVOKE ALL ON FUNCTION public.check_email_registered(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_email_registered(text) TO anon, authenticated;

