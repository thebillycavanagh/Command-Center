import { useState } from 'react';
import { TaskPriorityBadge } from '@/components/TaskPriority';
import { useTaskPriority } from '@/components/taskPriorityContext';
import { ClipboardList, FolderKanban, Zap, Activity, Bot, Wallet, Newspaper, GraduationCap, Link2 } from 'lucide-react';
import type { Task, Project, ActivityEntry, Agent } from '@/lib/types';
import { Card, CardHeader, Loading, ErrorState, EmptyState, ProgressBar, StatusBadge, formatDueDate } from '@/components/ui';

export function TodaysPriorities({ tasks, loading, error }: { tasks: Task[] | null; loading: boolean; error: string | null }) {
  const [pushBack, setPushBack] = useState(false);
  const { getPriority } = useTaskPriority();
  const open = (tasks ?? []).filter((t) => t.status !== 'done');
  const deferrable = open.filter((t) => getPriority(t).level === 'low');
  const top = pushBack ? deferrable : open.slice(0, 5);
  return (
    <Card className="flex flex-col overflow-hidden">
      <CardHeader title="Today's Priorities" icon={<ClipboardList size={16} />} />
      <div className="flex items-center gap-1.5 border-b border-charcoal-100 px-4 py-1.5" role="group" aria-label="Dashboard task filter">
        <button type="button" aria-pressed={!pushBack} onClick={() => setPushBack(false)}
          className={'rounded-full px-2.5 py-1 text-[11px] font-medium ' + (!pushBack ? 'bg-charcoal-900 text-cream-100' : 'text-charcoal-500 hover:bg-charcoal-50')}>
          Open tasks
        </button>
        <button type="button" aria-pressed={pushBack} onClick={() => setPushBack(true)}
          className={'rounded-full px-2.5 py-1 text-[11px] font-medium ' + (pushBack ? 'bg-gold-100 text-gold-800' : 'text-charcoal-500 hover:bg-charcoal-50')}>
          Can push back ({deferrable.length})
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
      {loading ? <Loading /> : error ? <ErrorState message={error} /> : top.length === 0 ? <EmptyState message={pushBack ? 'No open tasks can be pushed back right now.' : 'No open tasks. Clear runway.'} /> : (
        <ul className="divide-y divide-charcoal-100">
          {top.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-2.5 px-4 py-2.5 hover:bg-cream-50 transition-colors">
              <TaskPriorityBadge task={t} />
              <span className="text-sm text-charcoal-800 truncate flex-1 min-w-[100px]">{t.title}</span>
              <span className={'text-[11px] shrink-0 ' + (t.status === 'overdue' ? 'text-red-600 font-medium' : 'text-charcoal-400')}>
                {formatDueDate(t.due_date)}
              </span>
            </li>
          ))}
        </ul>
      )}
      </div>
    </Card>
  );
}

export function ProjectTrackerCard({ projects, loading, error }: { projects: Project[] | null; loading: boolean; error: string | null }) {
  const top = (projects ?? []).slice(0, 4);
  return (
    <Card>
      <CardHeader title="Project Tracker" icon={<FolderKanban size={16} />} />
      {loading ? <Loading /> : error ? <ErrorState message={error} /> : top.length === 0 ? <EmptyState message="No projects yet." /> : (
        <ul className="divide-y divide-charcoal-100">
          {top.map((p) => (
            <li key={p.id} className="px-4 py-2.5 hover:bg-cream-50 transition-colors">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-sm text-charcoal-800 truncate">{p.name}</span>
                <span className="text-[11px] font-semibold text-blueprint-700 shrink-0">{p.progress}%</span>
              </div>
              <ProgressBar value={p.progress} />
              <div className="mt-1 flex items-center justify-between text-[11px] text-charcoal-400">
                <span className="truncate">{p.owner}</span>
                <span>{formatDueDate(p.due_date)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

const QUICK_ACTIONS = [
  { label: 'New task', hint: 'Add to today' },
  { label: 'Delegate', hint: 'Assign to a lead' },
  { label: 'Draft content', hint: 'Article or post' },
  { label: 'Launch agent', hint: 'From Agent Factory' },
];

export function QuickActions() {
  return (
    <Card>
      <CardHeader title="Quick Actions" icon={<Zap size={16} />} />
      <div className="grid grid-cols-2 gap-2 p-3">
        {QUICK_ACTIONS.map((a) => (
          <button key={a.label} type="button"
            className="rounded-lg border border-charcoal-200 bg-cream-50 px-3 py-2.5 text-left hover:border-blueprint-300 hover:bg-blueprint-50 transition-colors">
            <p className="text-sm font-medium text-charcoal-800">{a.label}</p>
            <p className="text-[11px] text-charcoal-400">{a.hint}</p>
          </button>
        ))}
      </div>
    </Card>
  );
}

export function RecentActivity({ entries, loading, error }: { entries: ActivityEntry[] | null; loading: boolean; error: string | null }) {
  return (
    <Card>
      <CardHeader title="Recent Activity" icon={<Activity size={16} />} />
      {loading ? <Loading /> : error ? <ErrorState message={error} /> : (entries ?? []).length === 0 ? <EmptyState message="No activity yet." /> : (
        <ul className="divide-y divide-charcoal-100">
          {entries!.map((e) => (
            <li key={e.id} className="px-4 py-2.5 text-sm hover:bg-cream-50 transition-colors">
              <span className="font-medium text-charcoal-800">{e.actor}</span>{' '}
              <span className="text-charcoal-600">{e.action}</span>
              {e.target && <span className="text-charcoal-400"> · {e.target}</span>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function AgentCommandCard({ agents, loading, error, onOpenBoardroom }: { agents: Agent[] | null; loading: boolean; error: string | null; onOpenBoardroom: () => void }) {
  return (
    <Card>
      <CardHeader
        title="AI Agent Command Center"
        icon={<Bot size={16} />}
        action={
          <button type="button" onClick={onOpenBoardroom}
            className="rounded-md border border-gold-300 bg-gold-50 px-2.5 py-1 text-[11px] font-medium text-gold-800 hover:bg-gold-100 transition-colors">
            Open boardroom
          </button>
        }
      />
      {loading ? <Loading /> : error ? <ErrorState message={error} /> : (
        <ul className="divide-y divide-charcoal-100">
          {(agents ?? []).slice(0, 4).map((a) => (
            <li key={a.id} className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-cream-50 transition-colors">
              <StatusBadge status={a.status} />
              <span className="text-sm font-medium text-charcoal-800">{a.name}</span>
              <span className="text-xs text-charcoal-400 truncate flex-1 min-w-0">{a.current_task}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function FinanceSnapshot() {
  return (
    <Card>
      <CardHeader title="Finance Snapshot" icon={<Wallet size={16} />} />
      <EmptyState message="No financial data is connected." />
    </Card>
  );
}

export function QuickArticles() {
  return (
    <Card>
      <CardHeader title="Quick Articles" icon={<Newspaper size={16} />} />
      <EmptyState message="No content items are available yet." />
    </Card>
  );
}

export function LearningDev() {
  return (
    <Card>
      <CardHeader title="Learning & Development" icon={<GraduationCap size={16} />} />
      <EmptyState message="No learning plans have been added." />
    </Card>
  );
}

export function LaunchChain({ agents }: { agents: Agent[] | null }) {
  const chain = (agents ?? []).filter((a) => a.status === 'active').slice(0, 3);
  return (
    <Card>
      <CardHeader title="Agent Launch Chain" icon={<Link2 size={16} />} subtitle="Chained automation sequence" />
      {chain.length === 0 ? <EmptyState message="No active agents to chain." /> : (
        <div className="p-4 space-y-0">
          {chain.map((a, i) => (
            <div key={a.id} className="flex items-start gap-3">
              <div className="flex flex-col items-center">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-charcoal-900 text-[11px] font-semibold text-cream-100">{i + 1}</span>
                {i < chain.length - 1 && <span className="h-8 w-px bg-charcoal-200" />}
              </div>
              <div className="pb-3 min-w-0">
                <p className="text-sm font-medium text-charcoal-800">{a.name}</p>
                <p className="text-xs text-charcoal-400 truncate">{a.current_task}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
