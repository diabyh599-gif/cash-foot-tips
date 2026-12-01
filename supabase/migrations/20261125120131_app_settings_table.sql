/*
# App settings table — API-Football key storage

1. New Tables
- `app_settings`: key-value store for sensitive app configuration (API keys, etc.)
  - `key` (text, primary key) — setting name, e.g. 'api_football_key'
  - `value` (text, not null) — the secret value
  - `updated_at` (timestamptz)

2. Security
- RLS enabled. Only `service_role` (edge functions using SUPABASE_SERVICE_ROLE_KEY)
  can read/write the table — the browser (anon role) cannot access it at all.
- This keeps the API-Football key server-side only: the admin writes it through
  an edge function (which runs as service_role), and the proxy edge function reads
  it to call API-Football. The key never reaches the browser.

3. Notes
- INSERT/UPDATE/DELETE/SELECT all granted ONLY to service_role.
- No anon or authenticated grants — the table is invisible to the frontend.
*/

CREATE TABLE IF NOT EXISTS app_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

-- Only service_role can access (edge functions)
GRANT SELECT, INSERT, UPDATE, DELETE ON app_settings TO service_role;

-- Explicitly do NOT grant to anon/authenticated
DROP POLICY IF EXISTS "app_settings_select" ON app_settings;
DROP POLICY IF EXISTS "app_settings_insert" ON app_settings;
DROP POLICY IF EXISTS "app_settings_update" ON app_settings;
DROP POLICY IF EXISTS "app_settings_delete" ON app_settings;

-- service_role bypasses RLS, so no policies needed for it.
-- But we add a deny-by-default for anon/authenticated by having NO policies for them.
