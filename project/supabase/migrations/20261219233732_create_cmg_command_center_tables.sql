/*
# CMG Command Center — base tables

1. New Tables
- `sticky_notes` — sticky pad notes (calls/follow-ups, tasks, supplies, ideas, inbox). Columns: id, pad (which pad), body, color, user_id (owner, defaults to authenticated user), created_at.
- `dashboard_layout` — one saved layout row per user storing the react-grid-layout card arrangement as JSON. Columns: id, user_id, layout (jsonb), created_at.
- `tasks` — task tracker rows. Columns: id, title, owner, project, priority, status, due_date, duration_minutes, category, user_id, created_at.
- `projects` — project rows. Columns: id, name, owner, department, progress, status, due_date, user_id, created_at.
- `agenda_events` — calendar/agenda events. Columns: id, title, event_date, start_time, end_time, location, category, user_id, created_at.
- `content_items` — content review workflow items. Columns: id, title, type, status, author, scheduled_for, user_id, created_at.
- `agents` — AI agent directory entries. Columns: id, name, department, role, status, current_task, last_activity, user_id, created_at.
- `activity_log` — recent activity feed. Columns: id, actor, action, target, created_at (shared, not user scoped).

2. Security
- RLS enabled on all tables.
- sticky_notes, tasks, projects, agenda_events, content_items, agents, dashboard_layout are owner-scoped to authenticated users via auth.uid() = user_id.
- activity_log is intentionally shared read/write for authenticated users (a workspace-wide feed).

3. Grants
- All tables granted SELECT/INSERT/UPDATE/DELETE to authenticated only, since the app has a sign-in flow.
- activity_log granted SELECT/INSERT to authenticated.
*/

CREATE TABLE IF NOT EXISTS sticky_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pad text NOT NULL,
  body text NOT NULL DEFAULT '',
  color text,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sticky_notes_user_pad ON sticky_notes (user_id, pad);

CREATE TABLE IF NOT EXISTS dashboard_layout (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  layout jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_dashboard_layout_user ON dashboard_layout (user_id);

CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  owner text,
  project text,
  priority text NOT NULL DEFAULT 'medium',
  status text NOT NULL DEFAULT 'current',
  due_date date,
  duration_minutes int,
  category text,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tasks_user_status ON tasks (user_id, status);

CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  owner text,
  department text,
  progress int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active',
  due_date date,
  milestones jsonb NOT NULL DEFAULT '[]'::jsonb,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_projects_user ON projects (user_id);

CREATE TABLE IF NOT EXISTS agenda_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  event_date date NOT NULL DEFAULT CURRENT_DATE,
  start_time text,
  end_time text,
  location text,
  category text,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_agenda_user_date ON agenda_events (user_id, event_date);

CREATE TABLE IF NOT EXISTS content_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  type text NOT NULL DEFAULT 'article',
  status text NOT NULL DEFAULT 'draft',
  author text,
  scheduled_for date,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_content_user ON content_items (user_id);

CREATE TABLE IF NOT EXISTS agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  department text,
  role text,
  status text NOT NULL DEFAULT 'idle',
  current_task text,
  last_activity timestamptz,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_agents_user ON agents (user_id);

CREATE TABLE IF NOT EXISTS activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor text NOT NULL,
  action text NOT NULL,
  target text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_log (created_at DESC);

ALTER TABLE sticky_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE dashboard_layout ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE agenda_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON sticky_notes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON dashboard_layout TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON projects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON agenda_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON content_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON agents TO authenticated;
GRANT SELECT, INSERT ON activity_log TO authenticated;

DROP POLICY IF EXISTS "select_own_sticky_notes" ON sticky_notes;
CREATE POLICY "select_own_sticky_notes" ON sticky_notes FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_sticky_notes" ON sticky_notes;
CREATE POLICY "insert_own_sticky_notes" ON sticky_notes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_sticky_notes" ON sticky_notes;
CREATE POLICY "update_own_sticky_notes" ON sticky_notes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_sticky_notes" ON sticky_notes;
CREATE POLICY "delete_own_sticky_notes" ON sticky_notes FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_layout" ON dashboard_layout;
CREATE POLICY "select_own_layout" ON dashboard_layout FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_layout" ON dashboard_layout;
CREATE POLICY "insert_own_layout" ON dashboard_layout FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_layout" ON dashboard_layout;
CREATE POLICY "update_own_layout" ON dashboard_layout FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_layout" ON dashboard_layout;
CREATE POLICY "delete_own_layout" ON dashboard_layout FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_tasks" ON tasks;
CREATE POLICY "select_own_tasks" ON tasks FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_tasks" ON tasks;
CREATE POLICY "insert_own_tasks" ON tasks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_tasks" ON tasks;
CREATE POLICY "update_own_tasks" ON tasks FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_tasks" ON tasks;
CREATE POLICY "delete_own_tasks" ON tasks FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_projects" ON projects;
CREATE POLICY "select_own_projects" ON projects FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_projects" ON projects;
CREATE POLICY "insert_own_projects" ON projects FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_projects" ON projects;
CREATE POLICY "update_own_projects" ON projects FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_projects" ON projects;
CREATE POLICY "delete_own_projects" ON projects FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_agenda" ON agenda_events;
CREATE POLICY "select_own_agenda" ON agenda_events FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_agenda" ON agenda_events;
CREATE POLICY "insert_own_agenda" ON agenda_events FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_agenda" ON agenda_events;
CREATE POLICY "update_own_agenda" ON agenda_events FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_agenda" ON agenda_events;
CREATE POLICY "delete_own_agenda" ON agenda_events FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_content" ON content_items;
CREATE POLICY "select_own_content" ON content_items FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_content" ON content_items;
CREATE POLICY "insert_own_content" ON content_items FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_content" ON content_items;
CREATE POLICY "update_own_content" ON content_items FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_content" ON content_items;
CREATE POLICY "delete_own_content" ON content_items FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_agents" ON agents;
CREATE POLICY "select_own_agents" ON agents FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_agents" ON agents;
CREATE POLICY "insert_own_agents" ON agents FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_agents" ON agents;
CREATE POLICY "update_own_agents" ON agents FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_agents" ON agents;
CREATE POLICY "delete_own_agents" ON agents FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_activity" ON activity_log;
CREATE POLICY "select_activity" ON activity_log FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_activity" ON activity_log;
CREATE POLICY "insert_activity" ON activity_log FOR INSERT TO authenticated WITH CHECK (true);
