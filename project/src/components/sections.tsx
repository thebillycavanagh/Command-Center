import { useEffect, useState } from 'react';
import { Bot, FileText, Layers, ClipboardList, CalendarDays, Monitor, Settings, ClipboardCheck, Upload, Eye, Pause, Play, FlaskConical, CheckCircle2, Rocket } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { updateAgentStatus, updateContentStatus, logActivity } from '@/lib/api';
import { Card, CardHeader, Loading, ErrorState, EmptyState, StatusBadge, PriorityBadge, ProgressBar, formatDueDate } from '@/components/ui';
import type { Agent, ContentItem, Project, Task } from '@/lib/types';

/* ---------- Departments ---------- */

export function DepartmentsSection({ onDelegate }: { onDelegate: (dept: string) => void }) {
  const depts = [
    { name: 'Administration', lead: 'Dana Cavanagh', count: 4, focus: 'Executive support, records, compliance' },
    { name: 'Marketing', lead: 'Marcus Lee', count: 6, focus: 'Brand, content, campaigns, social' },
    { name: 'Operations', lead: 'Priya Nair', count: 9, focus: 'Delivery, staffing coordination, process' },
    { name: 'IT and Tech', lead: 'Sofia Ortiz', count: 5, focus: 'Infrastructure, security, tooling' },
    { name: 'Revenue Growth and Strategy', lead: 'Dana Cavanagh', count: 3, focus: 'Pipeline, partnerships, planning' },
    { name: 'Staffing Services', lead: 'Alex Moore', count: 7, focus: 'Recruiting, placement, client staffing' },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {depts.map((d) => (
        <Card key={d.name} className="p-4 flex flex-col">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 className="text-sm font-semibold text-charcoal-900">{d.name}</h3>
              <p className="text-xs text-charcoal-400">{d.focus}</p>
            </div>
            <Layers size={16} className="text-blueprint-600 shrink-0" />
          </div>
          <div className="mt-auto pt-3 flex items-center justify-between border-t border-charcoal-100">
            <div>
              <p className="text-[11px] text-charcoal-400">Department lead</p>
              <p className="text-sm text-charcoal-800">{d.lead}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-charcoal-400">Team</p>
              <p className="text-sm text-charcoal-800">{d.count}</p>
            </div>
          </div>
          <button type="button" onClick={() => onDelegate(d.name)}
            className="mt-3 rounded-lg border border-blueprint-200 bg-blueprint-50 px-3 py-1.5 text-xs font-medium text-blueprint-700 hover:bg-blueprint-100 transition-colors">
            Delegate to {d.lead.split(' ')[0]}
          </button>
        </Card>
      ))}
    </div>
  );
}

/* ---------- Devices ---------- */

export function DevicesSection() {
  const devices = [
    { id: 'd1', name: 'CMG-EXEC-01', owner: 'Dana Cavanagh', type: 'Laptop', status: 'healthy', lastSeen: '12 min ago' },
    { id: 'd2', name: 'CMG-MKT-04', owner: 'Marcus Lee', type: 'Laptop', status: 'healthy', lastSeen: '1 hr ago' },
    { id: 'd3', name: 'CMG-OPS-07', owner: 'Priya Nair', type: 'Tablet', status: 'attention', lastSeen: '3 hrs ago' },
    { id: 'd4', name: 'CMG-IT-02', owner: 'Sofia Ortiz', type: 'Workstation', status: 'healthy', lastSeen: '8 min ago' },
    { id: 'd5', name: 'CMG-CONF-A', owner: 'Boardroom', type: 'Conference display', status: 'offline', lastSeen: '2 days ago' },
    { id: 'd6', name: 'CMG-STF-11', owner: 'Alex Moore', type: 'Laptop', status: 'healthy', lastSeen: '26 min ago' },
  ];
  return (
    <Card>
      <CardHeader title="Managed Devices" icon={<Monitor size={16} />} subtitle="Placeholders until real device connections are configured" />
      <ul className="divide-y divide-charcoal-100">
        {devices.map((d) => (
          <li key={d.id} className="flex items-center gap-3 px-4 py-3 hover:bg-cream-50 transition-colors">
            <Monitor size={15} className="text-charcoal-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-charcoal-800">{d.name}</p>
              <p className="text-[11px] text-charcoal-400">{d.type} · {d.owner} · last seen {d.lastSeen}</p>
            </div>
            <StatusBadge status={d.status} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ---------- Settings ---------- */

export function SettingsSection() {
  const [workMode, setWorkMode] = useState(true);
  const [privacy, setPrivacy] = useState(true);
  const integrations = ['Email', 'Calendar sync', 'Accounting', 'CRM', 'Social accounts'];
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader title="Workspace Preferences" icon={<Settings size={16} />} />
        <div className="p-4 space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-charcoal-800">Work mode</span>
            <button type="button" role="switch" aria-checked={workMode} onClick={() => setWorkMode((v) => !v)}
              className={`relative h-5 w-9 rounded-full transition-colors ${workMode ? 'bg-blueprint-600' : 'bg-charcoal-200'}`}>
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${workMode ? 'left-[18px]' : 'left-0.5'}`} />
            </button>
          </label>
          <p className="text-xs text-charcoal-400 -mt-1">Currently in {workMode ? 'Work' : 'Personal'} mode — affects which pads and alerts are emphasized.</p>
          <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-charcoal-100">
            <span className="text-sm text-charcoal-800">Private workspace (hide figures from client-facing view)</span>
            <button type="button" role="switch" aria-checked={privacy} onClick={() => setPrivacy((v) => !v)}
              className={`relative h-5 w-9 rounded-full transition-colors ${privacy ? 'bg-blueprint-600' : 'bg-charcoal-200'}`}>
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${privacy ? 'left-[18px]' : 'left-0.5'}`} />
            </button>
          </label>
        </div>
      </Card>
      <Card>
        <CardHeader title="Integrations & Connections" icon={<Layers size={16} />} subtitle="Future connection settings — placeholders for now" />
        <ul className="divide-y divide-charcoal-100">
          {integrations.map((i) => (
            <li key={i} className="flex items-center justify-between px-4 py-2.5">
              <span className="text-sm text-charcoal-800">{i}</span>
              <span className="text-[11px] font-medium text-charcoal-400">Not connected</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/* ---------- Calendar ---------- */

interface CalEvent { id: string; title: string; event_date: string; start_time: string | null; end_time: string | null; location: string | null; category: string | null }

export function CalendarSection({ events, loading, error }: { events: CalEvent[] | null; loading: boolean; error: string | null }) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const first = new Date(year, month, 1);
  const startDow = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayIso = now.toISOString().slice(0, 10);
  const cells: (number | null)[] = [...Array(startDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const monthEvents = (events ?? []).filter((e) => e.event_date.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`));

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Card>
        <CardHeader title={now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} icon={<CalendarDays size={16} />} subtitle={`${monthEvents.length} events this month`} />
        <div className="p-4">
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-charcoal-400 mb-1">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((c, i) => {
              const iso = c ? `${year}-${String(month + 1).padStart(2, '0')}-${String(c).padStart(2, '0')}` : null;
              const hasEvent = iso ? monthEvents.some((e) => e.event_date === iso) : false;
              const isToday = iso === todayIso;
              return (
                <div key={i} className={`aspect-square rounded-md flex items-center justify-center text-sm relative ${
                  isToday ? 'bg-charcoal-900 text-cream-100 font-semibold' :
                  hasEvent ? 'bg-blueprint-50 text-blueprint-800' : 'text-charcoal-600'}`}>
                  {c ?? ''}
                  {hasEvent && !isToday && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-blueprint-500" />}
                </div>
              );
            })}
          </div>
        </div>
      </Card>
      <Card>
        <CardHeader title="Today's Schedule" icon={<ClipboardList size={16} />} />
        {loading ? <Loading /> : error ? <ErrorState message={error} /> : (
          <ul className="divide-y divide-charcoal-100">
            {(events ?? []).filter((e) => e.event_date === todayIso).map((e) => (
              <li key={e.id} className="px-4 py-2.5">
                <p className="text-sm text-charcoal-800">{e.title}</p>
                <p className="text-[11px] text-charcoal-400">{e.start_time}–{e.end_time} · {e.location}</p>
              </li>
            ))}
            {(events ?? []).filter((e) => e.event_date === todayIso).length === 0 && (
              <p className="text-sm text-charcoal-400 text-center py-8">Nothing on today.</p>
            )}
          </ul>
        )}
      </Card>
    </div>
  );
}

/* ---------- Shift Log ---------- */

export function ShiftLogPanel() {
  const [platform, setPlatform] = useState('Claude');
  const [summary, setSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<{ id: string; platform: string; summary: string; logged_at: string }[]>([]);
  const [logs, setLogs] = useState<{ id: string; log_date: string; entry_count: number; content: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [entriesRes, logsRes] = await Promise.all([
      supabase.from('shift_log_entries').select('*').order('logged_at', { ascending: false }).limit(10),
      supabase.from('shift_logs').select('*').order('log_date', { ascending: false }).limit(5),
    ]);
    if (entriesRes.data) setEntries(entriesRes.data);
    if (logsRes.data) setLogs(logsRes.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const capture = async () => {
    if (!summary.trim()) return;
    setSaving(true);
    setError(null);
    const { error: err } = await supabase.from('shift_log_entries').insert({ platform, summary: summary.trim() });
    setSaving(false);
    if (err) { setError(err.message); return; }
    setSummary('');
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
    load();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Automated Shift Log" icon={<ClipboardCheck size={16} />} subtitle="Capture chat session summaries, compiled into a daily 24-hour Operational Shift Log" />
        <div className="p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {['Claude', 'ChatGPT', 'Custom'].map((p) => (
              <button key={p} type="button" onClick={() => setPlatform(p)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  platform === p ? 'bg-charcoal-800 text-cream-100 border-charcoal-800' : 'border-charcoal-200 text-charcoal-600 hover:border-blueprint-300'}`}>
                {p}
              </button>
            ))}
          </div>
          <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={3}
            placeholder="Paste or write the chat session summary to capture…"
            className="w-full rounded-lg border border-charcoal-200 bg-cream-50 px-3 py-2 text-sm outline-none focus:border-blueprint-400 focus:ring-2 focus:ring-blueprint-100 transition resize-none" />
          <div className="flex items-center gap-3">
            <button type="button" onClick={capture} disabled={!summary.trim() || saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blueprint-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blueprint-700 disabled:opacity-40 transition-colors">
              <Upload size={14} /> {saving ? 'Saving…' : 'Capture summary'}
            </button>
            {saved && <span className="text-xs font-medium text-green-600">Captured — will roll into today's shift log</span>}
            {error && <span className="text-xs text-red-600">{error}</span>}
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Compiled Shift Logs" icon={<FileText size={16} />} subtitle="A daily compile runs automatically each night at 23:55 UTC" />
        {loading ? <Loading /> : logs.length === 0 ? (
          <p className="text-sm text-charcoal-400 text-center py-8">No compiled logs yet. The first one generates when the nightly job next runs.</p>
        ) : (
          <ul className="divide-y divide-charcoal-100">
            {logs.map((l) => (
              <li key={l.id} className="px-4 py-3 hover:bg-cream-50 transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-charcoal-800">Operational Shift Log — {l.log_date}</span>
                  <span className="text-[11px] text-charcoal-400">{l.entry_count} summaries</span>
                </div>
                <p className="text-xs text-charcoal-500 whitespace-pre-line">{l.content}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {entries.length > 0 && (
        <Card>
          <CardHeader title="Recent Captures" icon={<Bot size={16} />} />
          <ul className="divide-y divide-charcoal-100">
            {entries.map((e) => (
              <li key={e.id} className="px-4 py-2.5 flex items-start gap-2.5">
                <span className="text-xs text-charcoal-400 w-14 shrink-0">{e.platform}</span>
                <span className="text-sm text-charcoal-700 flex-1 min-w-0">{e.summary}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

/* ---------- Agent directory & factory ---------- */

export function AgentDirectory({ agents, onPreview, onOpen }: { agents: Agent[]; onPreview: (a: Agent) => void; onOpen: (a: Agent) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {agents.map((a) => (
        <Card key={a.id} className="p-4">
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-charcoal-900 text-cream-100 text-xs font-semibold">
                {a.name.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-charcoal-900 truncate">{a.name}</h3>
                <p className="text-[11px] text-charcoal-400 truncate">{a.department}</p>
              </div>
            </div>
            <StatusBadge status={a.status} />
          </div>
          <p className="text-xs text-charcoal-500 mb-1">{a.role}</p>
          <p className="text-xs text-charcoal-600 truncate">Now: {a.current_task ?? '—'}</p>
          <p className="text-[11px] text-charcoal-400 mt-1">
            Last activity: {a.last_activity ? new Date(a.last_activity).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => onPreview(a)}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-charcoal-200 px-2.5 py-1.5 text-xs font-medium text-charcoal-600 hover:bg-charcoal-50 transition-colors">
              <Eye size={12} /> Preview
            </button>
            <button type="button" onClick={() => onOpen(a)}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-blueprint-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blueprint-700 transition-colors">
              <Bot size={12} /> Open
            </button>
          </div>
        </Card>
      ))}
      {agents.length === 0 && <EmptyState message="No agents yet. Create one in the Agent Factory." />}
    </div>
  );
}

export function AgentFactory({ agents, reload }: { agents: Agent[]; reload: () => void }) {
  const [name, setName] = useState('');
  const [dept, setDept] = useState('Administration');
  const [role, setRole] = useState('');
  const [stage, setStage] = useState<'configure' | 'test' | 'approved' | 'deployed'>('configure');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.from('agents').insert({ name: name.trim(), department: dept, role: role.trim() || 'Assistant', status: 'idle' });
    setBusy(false);
    if (err) { setError(err.message); return; }
    logActivity('You', 'created agent', name.trim());
    setName(''); setRole(''); setStage('test');
    reload();
  };

  const setStatus = async (a: Agent, status: Agent['status']) => {
    await updateAgentStatus(a.id, status);
    logActivity('You', status === 'paused' ? 'paused agent' : 'activated agent', a.name);
    reload();
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <Card>
        <CardHeader title="Create & Configure" icon={<Plus size={16} />} subtitle="Steps: configure → test → approve → deploy" />
        <div className="p-4 space-y-3">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Agent name"
            className="w-full rounded-lg border border-charcoal-200 bg-cream-50 px-3 py-2 text-sm outline-none focus:border-blueprint-400 transition" />
          <select value={dept} onChange={(e) => setDept(e.target.value)}
            className="w-full rounded-lg border border-charcoal-200 bg-cream-50 px-3 py-2 text-sm outline-none focus:border-blueprint-400 transition">
            {['Administration', 'Marketing', 'Operations', 'IT and Tech', 'Revenue Growth and Strategy', 'Staffing Services'].map((d) => <option key={d}>{d}</option>)}
          </select>
          <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role (e.g. Scheduling coordinator)"
            className="w-full rounded-lg border border-charcoal-200 bg-cream-50 px-3 py-2 text-sm outline-none focus:border-blueprint-400 transition" />
          <button type="button" onClick={create} disabled={!name.trim() || busy}
            className="w-full rounded-lg bg-charcoal-900 px-3.5 py-2 text-sm font-medium text-cream-100 hover:bg-charcoal-800 disabled:opacity-40 transition-colors">
            {busy ? 'Creating…' : 'Create agent'}
          </button>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <ol className="text-[11px] text-charcoal-400 pt-2 border-t border-charcoal-100 space-y-1">
            <li className={stage === 'configure' ? 'text-blueprint-700 font-medium' : ''}>1. Configure the basics above</li>
            <li className={stage === 'test' ? 'text-blueprint-700 font-medium' : ''}>2. Test with sample tasks</li>
            <li className={stage === 'approved' ? 'text-blueprint-700 font-medium' : ''}>3. Approve for deployment</li>
            <li className={stage === 'deployed' ? 'text-blueprint-700 font-medium' : ''}>4. Deploy and activate</li>
          </ol>
        </div>
      </Card>

      <Card>
        <CardHeader title="Manage Agents" icon={<FlaskConical size={16} />} subtitle="Test, approve, deploy, pause" />
        <ul className="divide-y divide-charcoal-100">
          {agents.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-4 py-3">
              <StatusBadge status={a.status} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-charcoal-800">{a.name}</p>
                <p className="text-[11px] text-charcoal-400 truncate">{a.department} · {a.role}</p>
              </div>
              {a.status === 'paused' ? (
                <button type="button" onClick={() => setStatus(a, 'active')}
                  className="inline-flex items-center gap-1 rounded-lg border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-100 transition-colors">
                  <Play size={12} /> Activate
                </button>
              ) : (
                <button type="button" onClick={() => setStatus(a, 'paused')}
                  className="inline-flex items-center gap-1 rounded-lg border border-gold-200 bg-gold-50 px-2.5 py-1 text-xs font-medium text-gold-800 hover:bg-gold-100 transition-colors">
                  <Pause size={12} /> Pause
                </button>
              )}
            </li>
          ))}
          {agents.length === 0 && <EmptyState message="No agents yet." />}
        </ul>
        <div className="flex items-center gap-2 border-t border-charcoal-100 px-4 py-3 text-[11px] text-charcoal-400">
          <CheckCircle2 size={13} className="text-green-600" /> Deployed agents can be paused or reactivated anytime.
          <Rocket size={13} className="ml-1 text-blueprint-500" />
        </div>
      </Card>
    </div>
  );
}

/* ---------- Projects ---------- */

export function ProjectsSection({ projects, tasks, loading, error }: { projects: Project[]; tasks: Task[]; loading: boolean; error: string | null }) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (loading) return <Card className="p-8"><Loading /></Card>;
  if (error) return <Card><ErrorState message={error} /></Card>;
  return (
    <div className="space-y-3">
      {projects.map((p) => {
        const related = tasks.filter((t) => t.project === p.name);
        const open = openId === p.id;
        return (
          <Card key={p.id}>
            <button type="button" onClick={() => setOpenId(open ? null : p.id)} className="w-full text-left px-4 py-3.5 hover:bg-cream-50 transition-colors rounded-xl">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-sm font-semibold text-charcoal-900 min-w-0 truncate flex-1">{p.name}</span>
                <StatusBadge status={p.status} />
                <span className="text-xs text-charcoal-400">{p.owner} · {p.department}</span>
                <span className="text-xs font-medium text-blueprint-700">{p.progress}%</span>
              </div>
              <div className="mt-2"><ProgressBar value={p.progress} /></div>
              <div className="mt-1.5 flex justify-between text-[11px] text-charcoal-400">
                <span>Due {formatDueDate(p.due_date)}</span>
                <span>{p.milestones.filter((m) => m.done).length}/{p.milestones.length} milestones · tap to {open ? 'collapse' : 'expand'}</span>
              </div>
            </button>
            {open && (
              <div className="border-t border-charcoal-100 px-4 py-3 grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-charcoal-500 uppercase tracking-wide mb-2">Milestones</p>
                  <ul className="space-y-1.5">
                    {p.milestones.map((m) => (
                      <li key={m.label} className="flex items-center gap-2 text-sm text-charcoal-700">
                        <span className={`h-4 w-4 rounded-full border flex items-center justify-center text-[9px] ${m.done ? 'bg-green-100 border-green-400 text-green-700' : 'border-charcoal-300'}`}>{m.done ? '✓' : ''}</span>
                        {m.label}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold text-charcoal-500 uppercase tracking-wide mb-2">Related tasks</p>
                  {related.length === 0 ? <p className="text-sm text-charcoal-400">No linked tasks.</p> : (
                    <ul className="space-y-1.5">
                      {related.map((t) => (
                        <li key={t.id} className="flex items-center gap-2 text-sm text-charcoal-700">
                          <PriorityBadge priority={t.priority} /> {t.title}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </Card>
        );
      })}
      {projects.length === 0 && <EmptyState message="No projects yet." />}
    </div>
  );
}

/* ---------- Tasks ---------- */

export function TasksSection({ tasks, loading, error }: { tasks: Task[]; loading: boolean; error: string | null }) {
  const [filter, setFilter] = useState<'all' | Task['status']>('all');
  if (loading) return <Card className="p-8"><Loading /></Card>;
  if (error) return <Card><ErrorState message={error} /></Card>;
  const shown = filter === 'all' ? tasks : tasks.filter((t) => t.status === filter);
  const filters: { key: 'all' | Task['status']; label: string }[] = [
    { key: 'all', label: 'All' }, { key: 'current', label: 'Current' }, { key: 'overdue', label: 'Overdue' }, { key: 'upcoming', label: 'Upcoming' },
  ];
  return (
    <Card>
      <div className="flex items-center gap-1.5 border-b border-charcoal-100 px-4 py-2.5 flex-wrap">
        {filters.map((f) => (
          <button key={f.key} type="button" onClick={() => setFilter(f.key)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filter === f.key ? 'bg-charcoal-900 text-cream-100' : 'text-charcoal-500 hover:bg-charcoal-50'}`}>
            {f.label}
          </button>
        ))}
      </div>
      <ul className="divide-y divide-charcoal-100">
        {shown.map((t) => (
          <li key={t.id} className="flex items-center gap-3 px-4 py-3 hover:bg-cream-50 transition-colors flex-wrap">
            <PriorityBadge priority={t.priority} />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-charcoal-800 truncate">{t.title}</p>
              <p className="text-[11px] text-charcoal-400">{t.owner} · {t.project ?? 'No project'} · {t.duration_minutes ?? '—'} min</p>
            </div>
            <span className={`text-xs shrink-0 ${t.status === 'overdue' ? 'text-red-600 font-medium' : 'text-charcoal-400'}`}>{formatDueDate(t.due_date)}</span>
            <StatusBadge status={t.status} />
          </li>
        ))}
        {shown.length === 0 && <EmptyState message="Nothing here." />}
      </ul>
    </Card>
  );
}

/* ---------- Content ---------- */

export function ContentSection({ items, reload, loading, error }: { items: ContentItem[]; reload: () => void; loading: boolean; error: string | null }) {
  if (loading) return <Card className="p-8"><Loading /></Card>;
  if (error) return <Card><ErrorState message={error} /></Card>;
  const advance: Record<ContentItem['status'], ContentItem['status']> = {
    draft: 'in_review', in_review: 'approved', approved: 'scheduled', scheduled: 'published', published: 'published',
  };
  const setStatus = async (item: ContentItem) => {
    await updateContentStatus(item.id, advance[item.status]);
    logActivity('You', 'moved content forward', item.title);
    reload();
  };
  return (
    <Card>
      <CardHeader title="Content Review & Publishing" subtitle="Blog articles, social posts, podcast clips, newsletters" />
      <ul className="divide-y divide-charcoal-100">
        {items.map((c) => (
          <li key={c.id} className="flex items-center gap-3 px-4 py-3 hover:bg-cream-50 transition-colors flex-wrap">
            <StatusBadge status={c.status} />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-charcoal-800 truncate">{c.title}</p>
              <p className="text-[11px] text-charcoal-400 capitalize">{c.type} · {c.author} · {formatDueDate(c.scheduled_for)}</p>
            </div>
            {c.status !== 'published' && (
              <button type="button" onClick={() => setStatus(c)}
                className="rounded-lg border border-blueprint-200 bg-blueprint-50 px-3 py-1.5 text-xs font-medium text-blueprint-700 hover:bg-blueprint-100 transition-colors">
                Move to {advance[c.status].replace('_', ' ')}
              </button>
            )}
          </li>
        ))}
        {items.length === 0 && <EmptyState message="No content in the pipeline." />}
      </ul>
    </Card>
  );
}
