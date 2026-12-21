import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, supabaseConfigured } from './supabase';
import type { ActivityEntry, Agent, AgendaEvent, ContentItem, Project, StickyNote, SortCategory, SortResult, Task } from './types';

export function useAsync<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const run = useCallback(() => {
    if (!supabaseConfigured) {
      setData([] as T);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    loaderRef.current()
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Something went wrong'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { run(); }, [run]);
  return { data, loading, error, reload: run };
}

export async function fetchStickyNotes(): Promise<StickyNote[]> {
  const { data, error } = await supabase.from('sticky_notes').select('*').order('created_at');
  if (error) throw error;
  return data ?? [];
}

export async function addStickyNote(pad: string, body: string): Promise<StickyNote> {
  const { data, error } = await supabase.from('sticky_notes').insert({ pad, body }).select().single();
  if (error) throw error;
  return data;
}

export async function deleteStickyNote(id: string): Promise<void> {
  const { error } = await supabase.from('sticky_notes').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchTasks(): Promise<Task[]> {
  const { data, error } = await supabase.from('tasks').select('*').order('due_date');
  if (error) throw error;
  return (data ?? []) as Task[];
}

export async function fetchProjects(): Promise<Project[]> {
  const { data, error } = await supabase.from('projects').select('*').order('due_date');
  if (error) throw error;
  return (data ?? []) as Project[];
}

export async function fetchAgenda(): Promise<AgendaEvent[]> {
  const { data, error } = await supabase.from('agenda_events').select('*').order('event_date').order('start_time');
  if (error) throw error;
  return (data ?? []) as AgendaEvent[];
}

export async function fetchContent(): Promise<ContentItem[]> {
  const { data, error } = await supabase.from('content_items').select('*').order('scheduled_for');
  if (error) throw error;
  return (data ?? []) as ContentItem[];
}

export async function fetchAgents(): Promise<Agent[]> {
  const { data, error } = await supabase.from('agents').select('*').order('name');
  if (error) throw error;
  return (data ?? []) as Agent[];
}

export async function fetchActivity(): Promise<ActivityEntry[]> {
  const { data, error } = await supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(8);
  if (error) throw error;
  return data ?? [];
}

export async function updateAgentStatus(id: string, status: Agent['status']): Promise<void> {
  const { error } = await supabase.from('agents').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function updateContentStatus(id: string, status: ContentItem['status']): Promise<void> {
  const { error } = await supabase.from('content_items').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function logActivity(actor: string, action: string, target?: string): Promise<void> {
  const { error } = await supabase.from('activity_log').insert({ actor, action, target });
  if (error) console.error('Failed to write activity:', error.message);
}

/* Local demo sorter — rules-based, runs entirely in the app. Replace with a
   connected AI service later without touching UI code. */
export function sortThought(text: string): SortResult {
  const t = text.toLowerCase();
  const rules: [string[], SortCategory][] = [
    [['revenue', 'pipeline', 'deal', 'proposal', 'quote', 'invoice', 'client', 'prospect', 'sale'], 'Revenue'],
    [['call', 'meeting', 'email', 'schedule', 'review', 'report', 'project', 'hire', 'interview', 'budget'], 'Work'],
    [['grocery', 'home', 'family', 'doctor', 'birthday', 'gift', 'repair', 'personal'], 'Personal'],
  ];
  for (const [words, category] of rules) {
    if (words.some((w) => t.includes(w))) return { category, confidence: 0.82 };
  }
  const choice: SortCategory = ['Work', 'Personal', 'Revenue'][text.length % 3] as SortCategory;
  return { category: choice, confidence: 0.34 };
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
