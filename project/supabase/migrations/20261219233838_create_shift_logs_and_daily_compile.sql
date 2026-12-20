/*
# Shift logs + scheduled daily compile

1. New Tables
- `shift_log_entries` — individual chat session summaries captured when a session with a
  connected AI platform (e.g. Claude, ChatGPT) completes. Columns: id, platform, session_ref,
  summary, logged_at.
- `shift_logs` — the compiled 24-hour Operational Shift Log. Columns: id, log_date (unique),
  compiled_at, entry_count, content (markdown).

2. Automation
- pg_cron job `cmg-compile-shift-log` runs daily at 23:55 UTC, gathering all
  shift_log_entries from the past 24 hours into one shift_logs row (upsert on log_date).

3. Security
- RLS enabled on both tables.
- shift_log_entries: authenticated insert (capture) and select. No update/delete needed.
- shift_logs: authenticated select only; the cron job writes with elevated privileges.

4. Grants
- SELECT/INSERT on shift_log_entries to authenticated; SELECT on shift_logs to authenticated;
  service_role granted full access for the cron compile.
*/

CREATE TABLE IF NOT EXISTS shift_log_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL,
  session_ref text,
  summary text NOT NULL,
  logged_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_shift_entries_logged ON shift_log_entries (logged_at DESC);

CREATE TABLE IF NOT EXISTS shift_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  log_date date NOT NULL UNIQUE,
  compiled_at timestamptz NOT NULL DEFAULT now(),
  entry_count int NOT NULL DEFAULT 0,
  content text NOT NULL DEFAULT ''
);

ALTER TABLE shift_log_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE shift_logs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON shift_log_entries TO authenticated;
GRANT SELECT ON shift_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON shift_log_entries TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON shift_logs TO service_role;

DROP POLICY IF EXISTS "insert_shift_entries" ON shift_log_entries;
CREATE POLICY "insert_shift_entries" ON shift_log_entries FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "select_shift_entries" ON shift_log_entries;
CREATE POLICY "select_shift_entries" ON shift_log_entries FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "select_shift_logs" ON shift_logs;
CREATE POLICY "select_shift_logs" ON shift_logs FOR SELECT TO authenticated USING (true);

CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.unschedule('cmg-compile-shift-log')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'cmg-compile-shift-log');

SELECT cron.schedule(
  'cmg-compile-shift-log',
  '55 23 * * *',
  $$
  WITH day_entries AS (
    SELECT summary, platform, logged_at
    FROM shift_log_entries
    WHERE logged_at >= (now() - interval '24 hours')
  ),
  compiled AS (
    SELECT
      CURRENT_DATE AS log_date,
      count(*)::int AS entry_count,
      CASE WHEN count(*) = 0 THEN 'No chat session summaries were captured in the last 24 hours.'
      ELSE '24-Hour Operational Shift Log — ' || CURRENT_DATE::text || E'\n\n' ||
        string_agg(
          '- [' || platform || E'] \u2022 ' || summary,
          E'\n' ORDER BY logged_at
        )
      END AS content
    FROM day_entries
  )
  INSERT INTO shift_logs (log_date, entry_count, content)
  SELECT log_date, entry_count, content FROM compiled
  ON CONFLICT (log_date) DO UPDATE
  SET entry_count = EXCLUDED.entry_count,
      content = EXCLUDED.content,
      compiled_at = now();
  $$
);
