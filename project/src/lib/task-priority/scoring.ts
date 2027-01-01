import type { AgendaEvent, Delegation, Task } from '@/lib/types';

export type PriorityLevel = 'high' | 'normal' | 'low';

export interface PriorityContext {
  now: Date;
  events: readonly AgendaEvent[];
  delegations?: readonly Delegation[];
}

export interface PriorityScore {
  level: PriorityLevel;
  reasons: string[];
}

export type TaskPriorityScorer = (task: Task, context: PriorityContext) => PriorityScore;

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function related(a: string, b: string): boolean {
  const x = normalize(a), y = normalize(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const shorter = x.length <= y.length ? x : y;
  if (shorter.length < 5) return false;
  return (' ' + x + ' ').includes(' ' + y + ' ') || (' ' + y + ' ').includes(' ' + x + ' ');
}

function daysUntil(date: string, now: Date): number | null {
  const m = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const target = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86_400_000);
}

export const ruleBasedPriority: TaskPriorityScorer = (task, { now, events, delegations = [] }) => {
  let score = 0;
  const reasons: string[] = [];
  const add = (points: number, reason: string) => {
    score += points;
    reasons.push(reason);
  };
  const text = (task.title + ' ' + (task.category ?? '')).toLowerCase();
  const due = task.due_date ? daysUntil(task.due_date, now) : null;

  if (task.status === 'overdue' || (due !== null && due < 0)) add(4, 'Overdue');
  else if (due === 0) add(4, 'Due today');
  else if (due !== null && due <= 2) add(3, 'Due within two days');
  else if (due !== null && due <= 7) add(1, 'Due within a week');
  else if (due !== null && due > 30) add(-1, 'Due more than a month away');
  else if (due === null) add(-1, 'No due date');

  if (/\b(urgent|asap|immediately|critical|emergency)\b/.test(text)) add(4, 'Marked urgent in task text');
  if (/\b(someday|some day|maybe|when i get a chance|whenever|no rush|optional|low priority)\b/.test(text)) {
    add(-4, 'Task text suggests it can wait');
  }

  if (task.priority === 'high') add(2, 'Originally marked high priority');
  else if (task.priority === 'low') add(-2, 'Originally marked low priority');

  const event = events.find((e) => {
    const days = daysUntil(e.event_date, now);
    return days !== null && days >= 0 && days <= 7 && related(task.title, e.title);
  });
  if (event) add(2, 'Related calendar event: ' + event.title);

  const delegated = delegations.some((d) => d.status === 'sent' && related(task.title, d.instruction))
    || normalize(task.category ?? '') === 'delegated';
  if (delegated) add(-2, 'Delegated to someone else');

  return {
    level: score >= 3 ? 'high' : score <= -2 ? 'low' : 'normal',
    reasons: reasons.length ? reasons : ['No strong priority signals'],
  };
};

// Replace this scorer to change automatic prioritization across the app.
export const taskPriorityScorer: TaskPriorityScorer = ruleBasedPriority;

export function effectivePriority(task: Task, context: PriorityContext): PriorityScore & { manual: boolean } {
  if (task.priority_override === 'high' || task.priority_override === 'normal' || task.priority_override === 'low') {
    return { level: task.priority_override, reasons: ['Manually set priority'], manual: true };
  }
  return { ...taskPriorityScorer(task, context), manual: false };
}
