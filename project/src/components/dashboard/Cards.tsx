import { ClipboardList, FolderKanban, Zap, Activity, Bot, Wallet, Clock3, Newspaper, GraduationCap, Link2, FileDown } from 'lucide-react';
import type { Task, Project, ActivityEntry, Agent } from '@/lib/types';
import { Card, CardHeader, Loading, ErrorState, EmptyState, PriorityBadge, ProgressBar, StatusBadge, formatDueDate } from '@/components/ui';

export function TodaysPriorities({ tasks, loading, error }: { tasks: Task[] | null; loading: boolean; error: string | null }) {
  const top = (tasks ?? []).filter((t) => t.status !== 'done').slice(0, 5);
  return (
    <Card>
      <CardHeader title="Today's Priorities" icon={<ClipboardList size={16} />} />
      {loading ? <Loading /> : error ? <ErrorState message={error} /> : top.length === 0 ? <EmptyState message="No open tasks. Clear runway." /> : (
        <ul className="divide-y divide-charcoal-100">
          {top.map((t) => (
            <li key={t.id} className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-cream-50 transition-colors">
              <PriorityBadge priority={t.priority} />
              <span className="text-sm text-charcoal-800 truncate flex-1 min-w-0">{t.title}</span>
              <span className={`text-[11px] shrink-0 ${t.status === 'overdue' ? 'text-red-600 font-medium' : 'text-charcoal-400'}`}>
                {formatDueDate(t.due_date)}
              </span>
            </li>
          ))}
        </ul>
      )}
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
  const rows = [
    { label: 'Revenue MTD', value: '$182,400', delta: '+8.2%', up: true },
    { label: 'Expenses MTD', value: '$96,150', delta: '+2.1%', up: false },
    { label: 'Open invoices', value: '7', delta: '$23,800 outstanding', up: null },
    { label: 'Runway', value: '14 mo', delta: 'stable', up: null },
  ];
  return (
    <Card>
      <CardHeader title="Finance Snapshot" icon={<Wallet size={16} />} subtitle="Placeholder figures until accounting connects" />
      <div className="grid grid-cols-2 gap-px bg-charcoal-100">
        {rows.map((r) => (
          <div key={r.label} className="bg-white px-4 py-3">
            <p className="text-[11px] text-charcoal-400">{r.label}</p>
            <p className="text-lg font-semibold text-charcoal-900">{r.value}</p>
            <p className={`text-[11px] ${r.up === true ? 'text-green-600' : r.up === false ? 'text-red-600' : 'text-charcoal-400'}`}>{r.delta}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function TimePlanner() {
  const blocks = [
    { label: 'Deep work', pct: 35 },
    { label: 'Meetings', pct: 30 },
    { label: 'Review & approvals', pct: 20 },
    { label: 'Buffer', pct: 15 },
  ];
  const colors = ['bg-blueprint-500', 'bg-gold-400', 'bg-charcoal-500', 'bg-charcoal-200'];
  return (
    <Card>
      <CardHeader title="Time Planner" icon={<Clock3 size={16} />} subtitle="How today is allocated" />
      <div className="p-4 space-y-3">
        <div className="flex h-3 w-full overflow-hidden rounded-full">
          {blocks.map((b, i) => (
            <div key={b.label} className={colors[i]} style={{ width: `${b.pct}%` }} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {blocks.map((b, i) => (
            <div key={b.label} className="flex items-center gap-1.5 text-xs text-charcoal-600">
              <span className={`h-2 w-2 rounded-full ${colors[i]}`} /> {b.label} · {b.pct}%
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

export function QuickArticles() {
  const drafts = [
    { title: 'Five delegation habits for busy executives', stage: 'In review' },
    { title: 'Q1 outlook: where staffing demand is heading', stage: 'Outline' },
    { title: 'Client spotlight: Riley Group', stage: 'Approved' },
  ];
  return (
    <Card>
      <CardHeader title="Quick Articles" icon={<Newspaper size={16} />} />
      <ul className="divide-y divide-charcoal-100">
        {drafts.map((d) => (
          <li key={d.title} className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-cream-50 transition-colors">
            <FileDown size={13} className="text-charcoal-400 shrink-0" />
            <span className="text-sm text-charcoal-800 truncate flex-1 min-w-0">{d.title}</span>
            <StatusBadge status={d.stage === 'Approved' ? 'approved' : d.stage === 'In review' ? 'in_review' : 'draft'} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function LearningDev() {
  const items = [
    { name: 'Executive negotiation series', progress: 60 },
    { name: 'AI operations certification', progress: 25 },
  ];
  return (
    <Card>
      <CardHeader title="Learning & Development" icon={<GraduationCap size={16} />} />
      <div className="p-4 space-y-3">
        {items.map((i) => (
          <div key={i.name}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-charcoal-700">{i.name}</span>
              <span className="text-charcoal-400">{i.progress}%</span>
            </div>
            <ProgressBar value={i.progress} />
          </div>
        ))}
      </div>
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
