import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import { logActivity } from '@/lib/api';
import type { Task } from '@/lib/types';
import { PrioritySelect } from '@/components/TaskPriority';
import type { PriorityLevel } from '@/lib/task-priority/scoring';

function parseEstimate(value: string): number | null {
  if (!value.trim()) return null;
  const minutes = Number(value);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
    throw new Error('Enter an estimate between 1 and 1,440 whole minutes, or leave it blank.');
  }
  return minutes;
}

const inputClass = 'rounded-lg border border-charcoal-200 bg-white px-2.5 py-1.5 text-xs text-charcoal-800 focus:border-blueprint-500 focus:outline-none focus:ring-2 focus:ring-blueprint-100';

export function TaskEstimateEditor({ task, onSaved }: { task: Task; onSaved?: () => void }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [current, setCurrent] = useState(task.duration_minutes);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (saving) return;
    setError(null);
    try {
      const minutes = parseEstimate(value);
      if (!supabaseConfigured) throw new Error('Connect Supabase to save tasks.');
      setSaving(true);
      const { data, error: dbError } = await supabase.from('tasks')
        .update({ duration_minutes: minutes }).eq('id', task.id).select('id').single();
      if (dbError) throw new Error(dbError.message);
      if (!data) throw new Error('Unable to update this task.');
      setCurrent(minutes);
      setEditing(false);
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save the estimate.');
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <button type="button" disabled={!supabaseConfigured}
        aria-label={`Edit estimate for ${task.title}`}
        onClick={() => { setValue(current == null ? '' : String(current)); setError(null); setEditing(true); }}
        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-charcoal-200 px-2 py-1 text-[11px] text-charcoal-600 hover:bg-charcoal-50 disabled:opacity-40">
        <Pencil size={11} /> {current == null ? 'Add estimate' : `${current} min`}
      </button>
    );
  }
  return (
    <div className="max-w-full">
      <form className="flex flex-wrap items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <input type="number" min={1} max={1440} step={1} autoFocus value={value}
          onChange={(e) => setValue(e.target.value)} aria-label={`Estimated minutes for ${task.title}`}
          placeholder="Minutes" className={`${inputClass} w-24`} disabled={saving} />
        <button type="submit" disabled={saving} className="rounded-lg bg-charcoal-900 px-2.5 py-1.5 text-xs font-medium text-cream-100 disabled:opacity-40">{saving ? 'Saving…' : 'Save'}</button>
        <button type="button" disabled={saving} onClick={() => setEditing(false)} className="px-2 py-1.5 text-xs text-charcoal-500">Cancel</button>
      </form>
      {error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function NewTaskForm({ onSaved }: { onSaved?: () => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [estimate, setEstimate] = useState('');
  const [priority, setPriority] = useState<PriorityLevel | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    if (saving || !title.trim()) return;
    setError(null);
    try {
      const minutes = parseEstimate(estimate);
      if (!supabaseConfigured) throw new Error('Connect Supabase to save tasks.');
      setSaving(true);
      const { error: dbError } = await supabase.from('tasks').insert({
        title: title.trim(), duration_minutes: minutes, priority: 'medium', status: 'current', owner: 'You',
        ...(priority ? { priority_override: priority } : {}),
      });
      if (dbError) throw new Error(dbError.message);
      void logActivity('You', 'created task', title.trim());
      setTitle(''); setEstimate(''); setPriority(null); setOpen(false);
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create the task.');
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} disabled={!supabaseConfigured}
        className="ml-auto inline-flex items-center gap-1 rounded-lg bg-charcoal-900 px-3 py-1.5 text-xs font-medium text-cream-100 hover:bg-charcoal-800 disabled:opacity-40">
        <Plus size={13} /> New task
      </button>
    );
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); void create(); }} className="w-full space-y-2 pt-2">
      <div className="flex flex-wrap gap-2">
        <input autoFocus required value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Task title"
          placeholder="Task title" maxLength={200} className={`${inputClass} min-w-0 flex-1 basis-48`} disabled={saving} />
        <input type="number" min={1} max={1440} step={1} value={estimate} onChange={(e) => setEstimate(e.target.value)}
          aria-label="Estimated minutes (optional)" placeholder="Minutes (optional)" className={`${inputClass} w-36`} disabled={saving} />
        <PrioritySelect value={priority} onChange={setPriority} label="Task priority" disabled={saving} />
        <button type="submit" disabled={saving || !title.trim()} className="rounded-lg bg-charcoal-900 px-3 py-1.5 text-xs font-medium text-cream-100 disabled:opacity-40">{saving ? 'Saving…' : 'Create task'}</button>
        <button type="button" disabled={saving} onClick={() => { setOpen(false); setError(null); }} className="px-2 py-1.5 text-xs text-charcoal-500">Cancel</button>
      </div>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </form>
  );
}
