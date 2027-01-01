import { useState } from 'react';
import { Activity, Bot, CalendarDays, CheckSquare, ChevronRight, Command, FolderKanban, LayoutDashboard, Menu, Monitor, Newspaper, Settings, Users, X } from 'lucide-react';
import { DashboardGrid, AgentBoardroom } from '@/components/dashboard/DashboardGrid';
import { ThoughtSorter } from '@/components/dashboard/ThoughtSorter';
import { StickyPad } from '@/components/StickyPad';
import {
  AgentDirectory, AgentFactory, CalendarSection, ContentSection, DepartmentsSection,
  DevicesSection, ProjectsSection, SettingsSection, ShiftLogPanel, TasksSection,
} from '@/components/sections';
import { Card, CardHeader, EmptyState } from '@/components/ui';
import {
  addStickyNote, deleteStickyNote, fetchActivity, fetchAgents, fetchAgenda,
  fetchContent, fetchProjects, fetchStickyNotes, fetchTasks, useAsync,
} from '@/lib/api';
import { supabaseConfigured } from '@/lib/supabase';
import type { Agent } from '@/lib/types';
import { TaskPriorityProvider } from '@/components/TaskPriority';

type Page = 'overview' | 'projects' | 'tasks' | 'content' | 'agents' | 'factory' | 'departments' | 'calendar' | 'shift-log' | 'devices' | 'settings' | 'boardroom';

const navigation: { id: Page; label: string; icon: typeof LayoutDashboard; group: string }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Workspace' },
  { id: 'projects', label: 'Projects', icon: FolderKanban, group: 'Workspace' },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare, group: 'Workspace' },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays, group: 'Workspace' },
  { id: 'content', label: 'Content Studio', icon: Newspaper, group: 'Workspace' },
  { id: 'agents', label: 'Agent Directory', icon: Bot, group: 'AI Operations' },
  { id: 'factory', label: 'Agent Factory', icon: Command, group: 'AI Operations' },
  { id: 'boardroom', label: 'Agent Boardroom', icon: Users, group: 'AI Operations' },
  { id: 'departments', label: 'Departments', icon: Users, group: 'Administration' },
  { id: 'shift-log', label: 'Shift Log', icon: Activity, group: 'Administration' },
  { id: 'devices', label: 'Devices', icon: Monitor, group: 'Administration' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'Administration' },
];

function App() {
  const [page, setPage] = useState<Page>('overview');
  const [menuOpen, setMenuOpen] = useState(false);
  const [privateMode, setPrivateMode] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);

  const tasks = useAsync(fetchTasks);
  const projects = useAsync(fetchProjects);
  const agents = useAsync(fetchAgents);
  const activity = useAsync(fetchActivity);
  const agenda = useAsync(fetchAgenda);
  const content = useAsync(fetchContent);
  const stickyNotes = useAsync(fetchStickyNotes);

  const go = (next: Page) => { setPage(next); setMenuOpen(false); };
  const title = navigation.find((item) => item.id === page)?.label ?? 'Command Center';

  const renderPage = () => {
    switch (page) {
      case 'overview':
        return (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {[
                { label: 'Open tasks', value: (tasks.data ?? []).filter((t) => t.status !== 'done').length, icon: CheckSquare },
                { label: 'Projects', value: (projects.data ?? []).length, icon: FolderKanban },
                { label: 'Agents', value: (agents.data ?? []).length, icon: Bot },
                { label: 'Content items', value: (content.data ?? []).length, icon: Newspaper },
                { label: 'Recent updates', value: (activity.data ?? []).length, icon: Activity },
              ].map((stat) => (
                <Card key={stat.label} className="p-4">
                  <div className="flex items-center justify-between text-charcoal-400"><span className="text-xs">{stat.label}</span><stat.icon size={15} /></div>
                  <p className="mt-1 text-2xl font-semibold text-charcoal-900">{stat.value}</p>
                </Card>
              ))}
            </div>
            <DashboardGrid tasks={tasks.data} projects={projects.data} agents={agents.data} activity={activity.data}
              loading={{ tasks: tasks.loading, projects: projects.loading, agents: agents.loading, activity: activity.loading }}
              errors={{ tasks: tasks.error, projects: projects.error, agents: agents.error, activity: activity.error }}
              privateMode={privateMode} onOpenBoardroom={() => go('boardroom')} onOpenTasks={() => go('tasks')} />
            <div className="grid gap-4 xl:grid-cols-2">
              <ThoughtSorter />
              <Card className="p-4">
                <CardHeader title="Quick capture" subtitle="Save a note to the right workspace pad" />
                <div className="grid gap-3 sm:grid-cols-2">
                  {(['calls', 'tasks', 'supplies', 'ideas', 'inbox'] as const).map((pad) => (
                    <StickyPad key={pad} padId={pad} label={pad[0].toUpperCase() + pad.slice(1)}
                      notes={(stickyNotes.data ?? []).filter((n) => n.pad === pad)}
                      onAdd={async (p, body) => { await addStickyNote(p, body); stickyNotes.reload(); }}
                      onDelete={async (id) => { await deleteStickyNote(id); stickyNotes.reload(); }} />
                  ))}
                </div>
              </Card>
            </div>
          </div>
        );
      case 'projects': return <ProjectsSection projects={projects.data ?? []} tasks={tasks.data ?? []} loading={projects.loading} error={projects.error} />;
      case 'tasks': return <TasksSection tasks={tasks.data ?? []} loading={tasks.loading} error={tasks.error} reload={tasks.reload} />;
      case 'content': return <ContentSection items={content.data ?? []} reload={content.reload} loading={content.loading} error={content.error} />;
      case 'agents': return <AgentDirectory agents={agents.data ?? []} onPreview={setSelectedAgent} onOpen={setSelectedAgent} />;
      case 'factory': return <AgentFactory agents={agents.data ?? []} reload={agents.reload} />;
      case 'departments': return <DepartmentsSection onDelegate={() => go('tasks')} />;
      case 'calendar': return <CalendarSection events={agenda.data ?? []} loading={agenda.loading} error={agenda.error} />;
      case 'shift-log': return <ShiftLogPanel />;
      case 'devices': return <DevicesSection />;
      case 'settings': return <SettingsSection />;
      case 'boardroom': return <AgentBoardroom agents={agents.data ?? []} />;
      default: return <EmptyState message="Choose a section from the navigation." />;
    }
  };

  const groups = ['Workspace', 'AI Operations', 'Administration'];
  return (
    <TaskPriorityProvider events={agenda.data ?? []}>
    <div className="min-h-screen bg-cream-100 text-charcoal-900">
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-charcoal-200 bg-white transition-transform lg:translate-x-0 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center gap-3 border-b border-charcoal-100 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-charcoal-900 text-cream-100"><Command size={18} /></div>
          <div><p className="text-sm font-bold tracking-wide">CMG</p><p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-400">Command Center</p></div>
          <button className="ml-auto rounded p-1 text-charcoal-400 lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>
        <nav className="space-y-5 overflow-y-auto p-3">
          {groups.map((group) => (
            <div key={group}>
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-charcoal-400">{group}</p>
              <div className="space-y-0.5">
                {navigation.filter((item) => item.group === group).map((item) => {
                  const Icon = item.icon;
                  return <button key={item.id} onClick={() => go(item.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${page === item.id ? 'bg-blueprint-50 font-semibold text-blueprint-800' : 'text-charcoal-600 hover:bg-charcoal-50'}`}>
                    <Icon size={16} /><span className="flex-1">{item.label}</span>{page === item.id && <ChevronRight size={14} />}
                  </button>;
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 border-t border-charcoal-100 px-5 py-3 text-[11px] text-charcoal-400">CMG · Strategy · Growth · Evolution</div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-charcoal-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 text-charcoal-600 hover:bg-charcoal-50 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={19} /></button>
            <div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-charcoal-400">CMG Command Center</p><h1 className="text-lg font-semibold text-charcoal-900">{title}</h1></div>
          </div>
          <label className="flex items-center gap-2 text-xs text-charcoal-500">
            <span>Private view</span>
            <button type="button" role="switch" aria-checked={privateMode} onClick={() => setPrivateMode((v) => !v)}
              className={`relative h-5 w-9 rounded-full transition-colors ${privateMode ? 'bg-blueprint-600' : 'bg-charcoal-200'}`}>
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${privateMode ? 'left-[18px]' : 'left-0.5'}`} />
            </button>
          </label>
        </header>
        {!supabaseConfigured && <div className="border-b border-gold-200 bg-gold-50 px-4 py-2.5 text-xs text-gold-900 sm:px-6">
          Database connection is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the Vercel project environment variables to enable saved data and live records.
        </div>}
        <main className="mx-auto max-w-[1600px] space-y-5 p-4 sm:p-6">
          {renderPage()}
        </main>
      </div>
      {selectedAgent && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal-950/50 p-4" onClick={() => setSelectedAgent(null)}>
        <Card className="w-full max-w-md p-5" >
          <div className="flex items-start justify-between"><div><h2 className="text-lg font-semibold">{selectedAgent.name}</h2><p className="text-xs text-charcoal-400">{selectedAgent.department}</p></div><button onClick={() => setSelectedAgent(null)} aria-label="Close agent details"><X size={18} /></button></div>
          <p className="mt-4 text-sm text-charcoal-700">{selectedAgent.role || 'Role not specified.'}</p>
          <p className="mt-2 text-xs text-charcoal-500">Status: {selectedAgent.status}</p>
          <p className="mt-1 text-xs text-charcoal-500">Current task: {selectedAgent.current_task || 'No current task recorded.'}</p>
        </Card>
      </div>}
    </div>
    </TaskPriorityProvider>
  );
}

export default App;
