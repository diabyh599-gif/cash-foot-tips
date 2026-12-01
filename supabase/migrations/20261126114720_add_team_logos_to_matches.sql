/*
# Add team logo columns to matches table

1. Changes
- Add `home_logo` (text, nullable) to `matches` — URL of the home team crest/emblem.
- Add `away_logo` (text, nullable) to `matches` — URL of the away team crest/emblem.

2. Security
- No policy changes. Existing RLS policies and grants already cover SELECT/INSERT/UPDATE/DELETE
  on all columns of `matches` for `anon, authenticated`. New nullable columns are automatically
  accessible under the existing column-agnostic grants.

3. Notes
- Columns are nullable so existing matches without logos are unaffected.
- Logos are populated when a match is published from the API Football admin tab,
  using the crest URLs returned by Football-Data.org.
*/

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'matches' AND column_name = 'home_logo') THEN
    ALTER TABLE matches ADD COLUMN home_logo text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'matches' AND column_name = 'away_logo') THEN
    ALTER TABLE matches ADD COLUMN away_logo text;
  END IF;
END $$;
