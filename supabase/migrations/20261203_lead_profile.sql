-- Trade/role/tenure answers. Saved after phone verify via save-profile. Not required for drawing eligibility.
-- The plaintext profile token is never stored; only a hash and expiry are.
alter table public.giveaway_leads
  add column if not exists profile jsonb,
  add column if not exists profile_saved_at timestamptz,
  add column if not exists profile_token_hash text,
  add column if not exists profile_token_expires_at timestamptz;
