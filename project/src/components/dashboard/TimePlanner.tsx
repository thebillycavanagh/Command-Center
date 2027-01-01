import { useEffect, useId, useState } from 'react';
import { CalendarClock, Clock3, ListChecks, RefreshCw } from 'lucide-react';
import { Card, CardHeader, EmptyState, ErrorState, Loading, formatDueDate } from '@/components/ui';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { Task } from '@/lib/types';
import { TaskPriorityBadge } from '@/components/TaskPriority';
import { useTaskPriority } from '@/components/taskPriorityContext';
import {
  calendarSource, DURATIONS, findOpenBlocks, formatDuration, localDate,
  planningRange, TIME_PLANNER_CONFIG, type BusyInterval,
} from '@/lib/time-planner';

type Tab = 'time' | 'tasks';

async function fetchPlannerTasks(signal: AbortSignal): Promise<Task[]> {
  if (!supabaseConfigured) throw new Error('Connect Supabase to see tasks that fit your available time.');
  const tasks: Task[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from('tasks').select('*')
      .order('id').range(offset, offset + pageSize - 1).abortSignal(signal);
    if (error) throw new Error(error.message);
    const page = (data ?? []) as Task[];
    tasks.push(...page);
    if (page.length < pageSize) return tasks;
  }
}

function clock(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${hour % 12 || 12}${minute ? ':' + String(minute).padStart(2, '0') : ''} ${hour >= 12 && hour < 24 ? 'PM' : 'AM'}`;
}

function timeLabel(date: Date): string {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function dayLabel(date: Date, now: Date): string {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const formatted = date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  if (localDate(date) === localDate(now)) return `Today · ${formatted}`;
  if (localDate(date) === localDate(tomorrow)) return `Tomorrow · ${formatted}`;
  return formatted;
}

function hasEstimate(task: Task): boolean {
  return typeof task.duration_minutes === 'number' && Number.isFinite(task.duration_minutes) && task.duration_minutes > 0;
}

function PlannerError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div role="alert">
      <ErrorState message={message} />
      {supabaseConfigured && (
        <div className="-mt-5 pb-3 text-center">
          <button type="button" onClick={retry} className="text-xs font-medium text-blueprint-600 hover:underline">Try again</button>
        </div>
      )}
    </div>
  );
}

export function TimePlanner({ onOpenTasks }: { onOpenTasks?: () => void }) {
  const [duration, setDuration] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>('time');
  const [visible, setVisible] = useState(5);
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [busy, setBusy] = useState<BusyInterval[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [tasksError, setTasksError] = useState<string | null>(null);
  const id = useId();

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (duration === null) return;
    const controller = new AbortController();
    const current = new Date();
    setNow(current);
    setCalendarLoading(true);
    setTasksLoading(true);
    setCalendarError(null);
    setTasksError(null);

    Promise.resolve().then(() => calendarSource.listBusy(planningRange(current), controller.signal))
      .then((result) => { if (!controller.signal.aborted) setBusy(result); })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setCalendarError(err instanceof Error ? err.message : 'Unable to load your calendar.');
      })
      .finally(() => { if (!controller.signal.aborted) setCalendarLoading(false); });

    fetchPlannerTasks(controller.signal)
      .then((result) => { if (!controller.signal.aborted) setTasks(result); })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setTasksError(err instanceof Error ? err.message : 'Unable to load your tasks.');
      })
      .finally(() => { if (!controller.signal.aborted) setTasksLoading(false); });

    return () => controller.abort();
  }, [duration, revision]);

  const refresh = () => setRevision((n) => n + 1);
  const selectDuration = (minutes: number) => {
    setDuration(minutes);
    setVisible(5);
    refresh();
  };

  const blocks = duration === null ? [] : findOpenBlocks(busy, duration, now);
  const openTasks = tasks.filter((t) => t.status !== 'done');
  const { getPriority } = useTaskPriority();
  const priority = { high: 0, normal: 1, low: 2 };
  const fitting = duration === null ? [] : openTasks
    .filter((t) => hasEstimate(t) && (t.duration_minutes as number) <= duration)
    .sort((a, b) =>
      (b.duration_minutes as number) - (a.duration_minutes as number)
      || (priority[getPriority(a).level] - priority[getPriority(b).level])
      || (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'));
  const unestimated = openTasks.filter((t) => !hasEstimate(t));

  const taskRow = (task: Task) => (
    <li key={task.id} className="flex items-center gap-3 rounded-lg border border-charcoal-100 bg-white px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium text-charcoal-800">{task.title}</p>
        <p className="mt-0.5 text-[11px] text-charcoal-500">
          {hasEstimate(task) ? formatDuration(task.duration_minutes as number) : 'No estimate'}
          {task.project ? ` · ${task.project}` : ''}
          {task.due_date && <span className={task.status === 'overdue' ? 'text-red-600' : ''}> · Due {formatDueDate(task.due_date)}</span>}
        </p>
      </div>
      <span className="shrink-0"><TaskPriorityBadge task={task} /></span>
    </li>
  );

  return (
    <Card className="flex flex-col overflow-hidden">
      <CardHeader title="Time Planner" subtitle="Choose how much time you have" icon={<Clock3 size={16} />}
        action={duration !== null && (
          <button type="button" onClick={refresh} disabled={calendarLoading || tasksLoading}
            aria-label="Refresh time planner" title="Refresh time planner"
            className="rounded-lg p-1.5 text-charcoal-500 hover:bg-charcoal-50 disabled:opacity-40">
            <RefreshCw size={14} />
          </button>
        )} />
      <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-4">
        <div role="group" aria-label="Available duration" className="grid grid-cols-8 gap-1 sm:gap-1.5">
          {DURATIONS.map((minutes) => (
            <button key={minutes} type="button" aria-pressed={duration === minutes}
              aria-label={`${minutes} minutes`} title={`${minutes} minutes`}
              onClick={() => selectDuration(minutes)}
              className={`rounded-lg border px-1 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blueprint-500 ${
                duration === minutes
                  ? 'border-charcoal-900 bg-charcoal-900 text-cream-100'
                  : 'border-charcoal-200 bg-white text-charcoal-600 hover:border-blueprint-200 hover:bg-blueprint-50 hover:text-blueprint-800'
              }`}>
              <span className="block">{minutes}</span>
              <span className="block text-[10px] font-normal opacity-80">min</span>
            </button>
          ))}
        </div>

        {duration === null ? (
          <EmptyState message="Select a duration to see your next open blocks and the tasks that fit." />
        ) : (
          <>
            <div role="tablist" aria-label="Time planner results" className="grid grid-cols-2 border-b border-charcoal-100">
              {([
                { key: 'time', label: 'Open Time', icon: CalendarClock },
                { key: 'tasks', label: 'Tasks That Fit', icon: ListChecks },
              ] as const).map(({ key, label, icon: Icon }) => {
                const loaded = key === 'time' ? !calendarLoading && !calendarError : !tasksLoading && !tasksError;
                const count = key === 'time' ? blocks.length : fitting.length;
                return (
                  <button key={key} type="button" role="tab" id={`${id}-tab-${key}`}
                    aria-selected={tab === key} aria-controls={`${id}-panel-${key}`}
                    tabIndex={tab === key ? 0 : -1}
                    onClick={() => setTab(key)}
                    onKeyDown={(e) => {
                      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
                        e.preventDefault();
                        const next: Tab = e.key === 'Home' ? 'time' : e.key === 'End' ? 'tasks' : key === 'time' ? 'tasks' : 'time';
                        setTab(next);
                        document.getElementById(`${id}-tab-${next}`)?.focus();
                      }
                    }}
                    className={`-mb-px flex items-center justify-center gap-1.5 border-b-2 px-2 py-2 text-xs font-medium transition-colors ${
                      tab === key ? 'border-blueprint-600 text-blueprint-800' : 'border-transparent text-charcoal-500 hover:text-charcoal-800'
                    }`}>
                    <Icon size={14} /> {label}
                    {loaded && <span className="rounded-full bg-charcoal-100 px-1.5 py-0.5 text-[10px] text-charcoal-600">{count}</span>}
                  </button>
                );
              })}
            </div>

            <div role="tabpanel" id={`${id}-panel-time`} aria-labelledby={`${id}-tab-time`} hidden={tab !== 'time'} tabIndex={0}>
              <p className="mb-3 text-[11px] text-charcoal-500">
                {calendarSource.label} · {clock(TIME_PLANNER_CONFIG.workdayStart)}–{clock(TIME_PLANNER_CONFIG.workdayEnd)} local time · Next {TIME_PLANNER_CONFIG.lookaheadDays} days
              </p>
              {calendarLoading ? <Loading label="Finding open time…" /> : calendarError ? <PlannerError message={calendarError} retry={refresh} /> : blocks.length === 0 ? (
                <EmptyState message={`No open blocks of at least ${duration} minutes in the next ${TIME_PLANNER_CONFIG.lookaheadDays} days. Try a shorter duration.`} />
              ) : (
                <>
                  <ul className="space-y-2" aria-label="Open time blocks">
                    {blocks.slice(0, visible).map((block) => (
                      <li key={block.start.toISOString()} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blueprint-100 bg-blueprint-50/50 px-3 py-2.5">
                        <div>
                          <p className="text-[11px] text-charcoal-500">{dayLabel(block.start, now)}</p>
                          <p className="mt-0.5 text-sm font-medium text-charcoal-800">{timeLabel(block.start)} – {timeLabel(block.end)}</p>
                        </div>
                        <span className="rounded-full border border-blueprint-100 bg-white px-2 py-0.5 text-[11px] font-medium text-blueprint-700">{formatDuration(block.durationMinutes)} free</span>
                      </li>
                    ))}
                  </ul>
                  {(visible < blocks.length || visible > 5) && (
                    <div className="mt-3 text-center">
                      <button type="button" onClick={() => setVisible((n) => n < blocks.length ? 10 : 5)}
                        className="text-xs font-medium text-blueprint-600 hover:underline">
                        {visible < blocks.length && visible < 10 ? 'Show 10 open blocks' : 'Show fewer'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            <div role="tabpanel" id={`${id}-panel-tasks`} aria-labelledby={`${id}-tab-tasks`} hidden={tab !== 'tasks'} tabIndex={0}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-[11px] text-charcoal-500">Unfinished tasks estimated at {duration} minutes or less</p>
                {onOpenTasks && <button type="button" onClick={onOpenTasks} className="shrink-0 text-[11px] font-medium text-blueprint-600 hover:underline">Manage tasks</button>}
              </div>
              {tasksLoading ? <Loading label="Finding matching tasks…" /> : tasksError ? <PlannerError message={tasksError} retry={refresh} /> : (
                <>
                  {fitting.length > 0 ? (
                    <ul className="space-y-2" aria-label="Tasks that fit">{fitting.map(taskRow)}</ul>
                  ) : (
                    <EmptyState message={`No tasks with an estimate fit within ${duration} minutes.`} />
                  )}
                  {unestimated.length > 0 && (
                    <details className="mt-3 rounded-lg border border-charcoal-100 bg-cream-50">
                      <summary className="cursor-pointer px-3 py-2.5 text-xs font-medium text-charcoal-600">Tasks without an estimate ({unestimated.length})</summary>
                      <div className="px-3 pb-3">
                        <p className="mb-2 text-[11px] text-charcoal-500">Add an estimate in Tasks to see whether these tasks fit.</p>
                        <ul className="space-y-2">{unestimated.map(taskRow)}</ul>
                      </div>
                    </details>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
