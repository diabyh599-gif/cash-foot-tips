/*
# Create notifications table — real-time in-app notifications for logged-in users

1. New Tables
- `notifications`: stores notifications shown to authenticated users
  - `id` (uuid, primary key)
  - `user_id` (uuid, NOT NULL, defaults to auth.uid(), references auth.users ON DELETE CASCADE)
  - `type` (text) — notification category: 'new_match' | 'bet_won' | 'bet_lost' | 'result_auto' | 'info'
  - `title` (text) — short headline
  - `message` (text) — detail text
  - `read` (boolean, default false) — whether the user has seen it
  - `created_at` (timestamptz, default now())

2. Security
- RLS enabled on `notifications`.
- Grants: SELECT, INSERT, UPDATE, DELETE to `authenticated` only.
- Owner-scoped policies: each authenticated user can only access their own notifications.
- `user_id` has `DEFAULT auth.uid()` so service_role inserts with explicit user_id also work.
- service_role gets full grants so the edge function can insert notifications for any user.

3. Notes
- Notifications are private per user — no one else can see them.
- The edge function that auto-validates results will insert 'bet_won'/'bet_lost' notifications.
- An index on user_id + created_at optimizes the user's notification feed.
*/

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'info',
  title text NOT NULL DEFAULT '',
  message text NOT NULL DEFAULT '',
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON notifications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notifications TO service_role;

DROP POLICY IF EXISTS "select_own_notifications" ON notifications;
CREATE POLICY "select_own_notifications" ON notifications FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_notifications" ON notifications;
CREATE POLICY "insert_own_notifications" ON notifications FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_notifications" ON notifications;
CREATE POLICY "update_own_notifications" ON notifications FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_notifications" ON notifications;
CREATE POLICY "delete_own_notifications" ON notifications FOR DELETE
TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, created_at DESC);
