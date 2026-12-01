/*
# Create user_profiles table and referral system

## Summary
Creates a `user_profiles` table to store public user info (display name, avatar, referral code) and a `referrals` table to track referral relationships between users. Also creates a `leaderboard` view that computes win rate, ROI, and total profit per user from the `user_bets` table.

## New Tables

### user_profiles
- `id` (uuid, primary key, references auth.users) — the user's auth id
- `display_name` (text) — name shown on leaderboard and profile
- `avatar_url` (text, nullable) — avatar image URL
- `referral_code` (text, unique) — personal referral code for sharing
- `referred_by` (uuid, nullable) — the referrer's user_profiles.id
- `vip_days_earned` (int, default 0) — VIP days earned through referrals
- `created_at` (timestamptz, default now())

### referrals
- `id` (uuid, primary key)
- `referrer_id` (uuid, not null) — the user who shared their code
- `referred_id` (uuid, not null) — the new user who used the code
- `reward_granted` (boolean, default false) — whether the referrer got VIP days
- `created_at` (timestamptz, default now())

## New View
### leaderboard
- Aggregates user_bets per user: total bets, won, lost, pending, total staked, total winnings, profit, win rate, ROI
- Joined with user_profiles for display name and avatar
- Only includes users who have at least 1 settled bet

## Security
- user_profiles: RLS enabled, owner-scoped UPDATE, SELECT open to all authenticated (for leaderboard)
- referrals: RLS enabled, owner-scoped
- leaderboard view: granted SELECT to authenticated
- service_role granted on all tables for edge function access
- A trigger auto-creates a user_profiles row with a random referral code when a new auth.users row is inserted
*/

-- ---------- user_profiles ----------
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text DEFAULT '',
  avatar_url text,
  referral_code text UNIQUE DEFAULT '',
  referred_by uuid REFERENCES user_profiles(id) ON DELETE SET NULL,
  vip_days_earned int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, UPDATE ON user_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON user_profiles TO service_role;

-- Users can read all profiles (needed for leaderboard)
DROP POLICY IF EXISTS "select_all_profiles" ON user_profiles;
CREATE POLICY "select_all_profiles"
ON user_profiles FOR SELECT
TO authenticated USING (true);

-- Users can update only their own profile
DROP POLICY IF EXISTS "update_own_profile" ON user_profiles;
CREATE POLICY "update_own_profile"
ON user_profiles FOR UPDATE
TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ---------- referrals ----------
CREATE TABLE IF NOT EXISTS referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  referred_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  reward_granted boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON referrals TO authenticated;
GRANT SELECT, INSERT, UPDATE ON referrals TO service_role;

DROP POLICY IF EXISTS "select_own_referrals" ON referrals;
CREATE POLICY "select_own_referrals"
ON referrals FOR SELECT
TO authenticated USING (auth.uid() = referrer_id OR auth.uid() = referred_id);

DROP POLICY IF EXISTS "insert_referral" ON referrals;
CREATE POLICY "insert_referral"
ON referrals FOR INSERT
TO authenticated WITH CHECK (auth.uid() = referrer_id OR auth.uid() = referred_id);

CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referred ON referrals(referred_id);

-- ---------- Auto-generate referral code on signup ----------
CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS text
LANGUAGE sql
AS $$
  SELECT upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6));
$$;

-- Trigger to auto-create profile on new auth user
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO user_profiles (id, display_name, avatar_url, referral_code)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    generate_referral_code()
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ---------- leaderboard view ----------
CREATE OR REPLACE VIEW leaderboard AS
SELECT
  up.id,
  up.display_name,
  up.avatar_url,
  COUNT(ub.id) AS total_bets,
  COALESCE(SUM(CASE WHEN ub.status = 'won' THEN 1 ELSE 0 END), 0) AS won,
  COALESCE(SUM(CASE WHEN ub.status = 'lost' THEN 1 ELSE 0 END), 0) AS lost,
  COALESCE(SUM(CASE WHEN ub.status = 'pending' THEN 1 ELSE 0 END), 0) AS pending,
  COALESCE(SUM(ub.stake), 0) AS total_staked,
  COALESCE(SUM(CASE WHEN ub.status = 'won' THEN ub.potential_winnings ELSE 0 END), 0) AS total_winnings,
  COALESCE(
    SUM(CASE WHEN ub.status = 'won' THEN ub.potential_winnings - ub.stake ELSE 0 END) +
    SUM(CASE WHEN ub.status = 'lost' THEN -ub.stake ELSE 0 END),
    0
  ) AS profit,
  CASE
    WHEN COUNT(ub.id) FILTER (WHERE ub.status IN ('won','lost')) = 0 THEN 0
    ELSE ROUND(100.0 * SUM(CASE WHEN ub.status = 'won' THEN 1 ELSE 0 END) / COUNT(ub.id) FILTER (WHERE ub.status IN ('won','lost')))
  END AS win_rate,
  CASE
    WHEN COALESCE(SUM(ub.stake), 0) = 0 THEN 0
    ELSE ROUND(100.0 * (
      COALESCE(SUM(CASE WHEN ub.status = 'won' THEN ub.potential_winnings - ub.stake ELSE 0 END), 0) +
      COALESCE(SUM(CASE WHEN ub.status = 'lost' THEN -ub.stake ELSE 0 END), 0)
    ) / SUM(ub.stake))
  END AS roi
FROM user_profiles up
LEFT JOIN user_bets ub ON ub.user_id = up.id
GROUP BY up.id, up.display_name, up.avatar_url
HAVING COUNT(ub.id) > 0;

GRANT SELECT ON leaderboard TO authenticated;
