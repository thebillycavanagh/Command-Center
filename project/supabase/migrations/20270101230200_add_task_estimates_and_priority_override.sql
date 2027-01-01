-- duration_minutes already exists in the base schema; ensure it is present.
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS duration_minutes integer,
  ADD COLUMN IF NOT EXISTS priority_override text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'tasks_priority_override_check'
      AND conrelid = 'public.tasks'::regclass
  ) THEN
    ALTER TABLE public.tasks
      ADD CONSTRAINT tasks_priority_override_check
      CHECK (priority_override IS NULL OR priority_override IN ('high', 'normal', 'low'));
  END IF;
END $$;

COMMENT ON COLUMN public.tasks.priority_override IS
  'Manual task priority. NULL means the app computes priority automatically.';

NOTIFY pgrst, 'reload schema';
