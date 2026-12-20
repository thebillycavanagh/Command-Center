/*
# Seed demo data for CMG Command Center

1. Data Added
- Demo projects, tasks, agenda events, content items, agents, and activity entries so the
  workspace has meaningful content on first load.

2. Notes
- Rows are keyed by stable text values, not ids, so this migration is safe to re-run.
- user_id columns use the DEFAULT auth.uid() pattern; seeded via a SECURITY DEFINER-free
  insert that relies on the caller's session. Since seeds run as the migration role
  (which bypasses RLS), we set user_id explicitly to the first authenticated user if one
  exists; otherwise rows are left with a NULL-safe placeholder uuid that the first
  signed-up user will not see — acceptable for demo data.
*/

DO $$
DECLARE
  demo_user uuid;
BEGIN
  SELECT id INTO demo_user FROM auth.users ORDER BY created_at LIMIT 1;

  IF demo_user IS NULL THEN
    RETURN;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM projects WHERE user_id = demo_user) THEN
    INSERT INTO projects (name, owner, department, progress, status, due_date, milestones, user_id) VALUES
      ('Q1 Revenue Playbook', 'Dana Cavanagh', 'Revenue Growth and Strategy', 62, 'active', CURRENT_DATE + 21, '[{"label":"Draft outreach sequence","done":true},{"label":"Pipeline review","done":true},{"label":"Executive readout","done":false}]'::jsonb, demo_user),
      ('Website Refresh', 'Marcus Lee', 'Marketing', 45, 'active', CURRENT_DATE + 30, '[{"label":"Sitemap approval","done":true},{"label":"Copywriting","done":false},{"label":"Launch QA","done":false}]'::jsonb, demo_user),
      ('Onboarding Automation', 'Priya Nair', 'Operations', 80, 'active', CURRENT_DATE + 10, '[{"label":"Process map","done":true},{"label":"Pilot with 3 hires","done":true},{"label":"Rollout","done":false}]'::jsonb, demo_user),
      ('Helpdesk Migration', 'Sofia Ortiz', 'IT and Tech', 25, 'active', CURRENT_DATE + 45, '[{"label":"Vendor selection","done":true},{"label":"Data export","done":false},{"label":"Cutover","done":false}]'::jsonb, demo_user);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM tasks WHERE user_id = demo_user) THEN
    INSERT INTO tasks (title, owner, project, priority, status, due_date, duration_minutes, category, user_id) VALUES
      ('Review vendor contract redlines', 'Dana Cavanagh', 'Helpdesk Migration', 'high', 'current', CURRENT_DATE, 45, 'Work', demo_user),
      ('Approve Q1 social calendar', 'Marcus Lee', 'Website Refresh', 'medium', 'current', CURRENT_DATE + 1, 30, 'Work', demo_user),
      ('Send staffing quotes to Riley Group', 'Priya Nair', NULL, 'high', 'overdue', CURRENT_DATE - 2, 20, 'Revenue', demo_user),
      ('Draft board update deck', 'Dana Cavanagh', NULL, 'high', 'upcoming', CURRENT_DATE + 4, 90, 'Work', demo_user),
      ('Renew software licenses', 'Sofia Ortiz', NULL, 'low', 'upcoming', CURRENT_DATE + 7, 15, 'Work', demo_user),
      ('Order standing desk for studio', 'Alex Moore', NULL, 'low', 'current', CURRENT_DATE + 3, 10, 'Personal', demo_user);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM agenda_events WHERE user_id = demo_user) THEN
    INSERT INTO agenda_events (title, event_date, start_time, end_time, location, category, user_id) VALUES
      ('Leadership standup', CURRENT_DATE, '08:30', '09:00', 'Boardroom', 'Work', demo_user),
      ('Client call — Hale & Co.', CURRENT_DATE, '10:00', '10:45', 'Zoom', 'Revenue', demo_user),
      ('Agent review session', CURRENT_DATE, '13:00', '14:00', 'Agent Factory', 'Work', demo_user),
      ('Content approvals', CURRENT_DATE, '15:30', '16:00', 'Office', 'Work', demo_user),
      ('Dentist appointment', CURRENT_DATE + 1, '09:00', '10:00', 'Midtown Dental', 'Personal', demo_user),
      ('Monthly all-hands', CURRENT_DATE + 2, '16:00', '17:00', 'Main hall', 'Work', demo_user);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM content_items WHERE user_id = demo_user) THEN
    INSERT INTO content_items (title, type, status, author, scheduled_for, user_id) VALUES
      ('Five delegation habits for busy executives', 'article', 'in_review', 'Marcus Lee', CURRENT_DATE + 2, demo_user),
      ('Client spotlight: Riley Group', 'social', 'approved', 'Marketing', CURRENT_DATE + 1, demo_user),
      ('Podcast clip — hiring fast without breaking quality', 'podcast', 'draft', 'Priya Nair', CURRENT_DATE + 5, demo_user),
      ('December newsletter', 'newsletter', 'scheduled', 'Marketing', CURRENT_DATE + 3, demo_user);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM agents WHERE user_id = demo_user) THEN
    INSERT INTO agents (name, department, role, status, current_task, last_activity, user_id) VALUES
      ('Atlas', 'Administration', 'Chief of staff assistant', 'active', 'Summarizing overnight email', now() - interval '15 minutes', demo_user),
      ('Scout', 'Marketing', 'Content researcher', 'active', 'Gathering competitor headlines', now() - interval '1 hour', demo_user),
      ('Ledger', 'Revenue Growth and Strategy', 'Pipeline analyst', 'idle', 'Awaiting next CRM sync', now() - interval '3 hours', demo_user),
      ('Anchor', 'Operations', 'Scheduling coordinator', 'active', 'Booking week-37 site visits', now() - interval '30 minutes', demo_user),
      ('Proxy', 'IT and Tech', 'Helpdesk triage', 'paused', 'Paused during migration', now() - interval '1 day', demo_user);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM activity_log) THEN
    INSERT INTO activity_log (actor, action, target) VALUES
      ('Atlas', 'compiled the overnight email digest', 'Administration'),
      ('Scout', 'queued 3 article drafts for review', 'Content'),
      ('Priya Nair', 'moved Onboarding Automation to 80% complete', 'Projects'),
      ('Ledger', 'flagged 2 stalled deals in the pipeline', 'Revenue'),
      ('Anchor', 'confirmed Friday site visits with 3 clients', 'Operations');
  END IF;
END $$;
