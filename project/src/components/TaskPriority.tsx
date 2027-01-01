import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { AgendaEvent, Delegation, Task } from '@/lib/types';
import type { PriorityLevel } from '@/lib/task-priority/scoring';
import { TaskPriorityContext, useTaskPriority } from '@/components/taskPriorityContext';
import { PriorityBadge } from '@/components/ui';

export function TaskPriorityProvider({ children, events, delegations }: {
  children: ReactNode; events: AgendaEvent[]; delegations?: Delegation[];
}) {
  const [now, setNow] = useState(() => new Date());
  const [overrides, setOverrides] = useState<Record<string, Task['priority_override']>>({});

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const value = useMemo(() => ({
    context: { now, events, delegations },
    overrides,
    setOverride: (id: string, priority: Task['priority_override']) => {
      setOverrides((prev) => ({ ...prev, [id]: priority }));
    },
  }), [now, events, delegations, overrides]);

  return <TaskPriorityContext.Provider value={value}>{children}</TaskPriorityContext.Provider>;
}

export function TaskPriorityBadge({ task }: { task: Task }) {
  const { getPriority } = useTaskPriority();
  const p = getPriority(task);
  return (
    <span className="inline-flex shrink-0 items-center gap-1" title={(p.manual ? 'Manual: ' : 'Automatic: ') + p.reasons.join('; ')}>
      <PriorityBadge priority={p.level} />
      {p.level === 'low' && (
        <span className="inline-flex items-center whitespace-nowrap rounded-full border border-gold-200 bg-gold-50 px-2 py-0.5 text-[10px] font-medium text-gold-800">
          Can push back
        </span>
      )}
      {p.manual && <span className="text-[10px] text-charcoal-400">manual</span>}
    </span>
  );
}

export function PrioritySelect({ value, onChange, label, disabled = false }: {
  value: PriorityLevel | null;
  onChange: (value: PriorityLevel | null) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <select aria-label={label} value={value ?? 'auto'} disabled={disabled}
      onChange={(e) => onChange(e.target.value === 'auto' ? null : e.target.value as PriorityLevel)}
      className="shrink-0 rounded-lg border border-charcoal-200 bg-white px-2 py-1 text-[11px] text-charcoal-600 focus:border-blueprint-500 focus:outline-none focus:ring-2 focus:ring-blueprint-100 disabled:opacity-40">
      <option value="auto">Automatic</option>
      <option value="high">Manual: high</option>
      <option value="normal">Manual: normal</option>
      <option value="low">Manual: low</option>
    </select>
  );
}

export function TaskPriorityEditor({ task, onSaved }: { task: Task; onSaved?: () => void }) {
  const { getPriority, setOverride, overrides } = useTaskPriority();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const p = getPriority(task);
  const stored = Object.prototype.hasOwnProperty.call(overrides, task.id) ? overrides[task.id] : task.priority_override;

  const change = async (value: PriorityLevel | null) => {
    setSaving(true);
    setError(null);
    try {
      if (!supabaseConfigured) throw new Error('Connect Supabase to save task priority.');
      const { error: dbError } = await supabase.from('tasks').update({ priority_override: value })
        .eq('id', task.id).select('id').single();
      if (dbError) throw new Error(dbError.message);
      setOverride(task.id, value);
      onSaved?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to save priority.';
      setError(message.includes('priority_override')
        ? 'Priority override is unavailable. Run the task priority migration in Supabase.'
        : message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PrioritySelect value={p.manual ? stored ?? null : null} onChange={(v) => { void change(v); }}
        label={'Priority for ' + task.title} disabled={saving || !supabaseConfigured} />
      {error && <p role="alert" className="mt-1 max-w-xs text-xs text-red-600">{error}</p>}
    </div>
  );
}
