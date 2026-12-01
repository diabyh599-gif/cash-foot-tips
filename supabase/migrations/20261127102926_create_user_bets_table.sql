/*
# Create user_bets table — personal betting history for logged-in users

1. New Tables
- `user_bets`: stores individual bets placed by authenticated users
  - `id` (uuid, primary key)
  - `user_id` (uuid, NOT NULL, defaults to auth.uid(), references auth.users ON DELETE CASCADE)
  - `match_label` (text) — e.g. "Arsenal vs Chelsea" — the match description
  - `competition` (text) — league/competition name
  - `prediction` (text) — what the user bet on, e.g. "Victoire domicile"
  - `odds` (numeric) — the odds the user took
  - `stake` (numeric) — amount wagered in FCFA
  - `status` (text) — 'pending' | 'won' | 'lost'
  - `potential_winnings` (numeric) — stake * odds, computed at insert time
  - `created_at` (timestamptz, default now())

2. Security
- RLS enabled on `user_bets`.
- Grants: SELECT, INSERT, UPDATE, DELETE to `authenticated` only (no anon — requires sign-in).
- Owner-scoped policies: each authenticated user can only CRUD their own rows (auth.uid() = user_id).
- `user_id` has `DEFAULT auth.uid()` so frontend inserts without explicitly passing user_id succeed.

3. Notes
- This table is per-user and private: no other user can see your bets.
- The `potential_winnings` column is computed client-side at insert time (stake * odds).
- The user can update the status (pending → won/lost) as results come in.
- An index on `user_id` + `created_at` optimizes the user's history query.
*/

CREATE TABLE IF NOT EXISTS user_bets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  match_label text NOT NULL DEFAULT '',
  competition text NOT NULL DEFAULT '',
  prediction text NOT NULL DEFAULT '',
  odds numeric NOT NULL DEFAULT 1.0,
  stake numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  potential_winnings numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE user_bets ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON user_bets TO authenticated;

DROP POLICY IF EXISTS "select_own_bets" ON user_bets;
CREATE POLICY "select_own_bets" ON user_bets FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_bets" ON user_bets;
CREATE POLICY "insert_own_bets" ON user_bets FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_bets" ON user_bets;
CREATE POLICY "update_own_bets" ON user_bets FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_bets" ON user_bets;
CREATE POLICY "delete_own_bets" ON user_bets FOR DELETE
TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_user_bets_user ON user_bets (user_id, created_at DESC);
