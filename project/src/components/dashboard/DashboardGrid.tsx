import { useEffect, useRef, useState } from 'react';
import { GridLayout, type Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { Lock, Unlock, RotateCcw, Command } from 'lucide-react';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { ActivityEntry, Agent, Project, Task } from '@/lib/types';
import { logActivity } from '@/lib/api';
import { TodaysPriorities, ProjectTrackerCard, QuickActions, RecentActivity, AgentCommandCard, FinanceSnapshot, QuickArticles, LearningDev, LaunchChain } from '@/components/dashboard/Cards';
import { TimePlanner } from '@/components/dashboard/TimePlanner';
import { AgentBoardroom } from '@/components/dashboard/AgentBoardroom';
import { Card, Loading } from '@/components/ui';

const ReactGridLayout = GridLayout as unknown as React.ComponentType<{
  width: number;
  layout: Layout;
  gridConfig: { cols: number; rowHeight: number };
  dragConfig: { enabled: boolean; handle: string };
  resizeConfig: { enabled: boolean };
  onLayoutChange: (layout: Layout) => void;
  children: React.ReactNode;
  className?: string;
}>;

export const CARD_DEFS = [
  { key: 'priorities', title: "Today's Priorities", w: 2, minW: 2, h: 4 },
  { key: 'tracker', title: 'Project Tracker', w: 2, minW: 2, h: 5 },
  { key: 'actions', title: 'Quick Actions', w: 1, minW: 1, h: 3 },
  { key: 'activity', title: 'Recent Activity', w: 2, minW: 2, h: 4 },
  { key: 'agents', title: 'AI Agent Command Center', w: 2, minW: 2, h: 4 },
  { key: 'finance', title: 'Finance Snapshot', w: 2, minW: 2, h: 3 },
  { key: 'time', title: 'Time Planner', w: 2, minW: 2, h: 13 },
  { key: 'articles', title: 'Quick Articles', w: 2, minW: 2, h: 4 },
  { key: 'learning', title: 'Learning & Development', w: 2, minW: 2, h: 3 },
  { key: 'chain', title: 'Agent Launch Chain', w: 2, minW: 2, h: 4 },
] as const;

export type CardKey = (typeof CARD_DEFS)[number]['key'];

function defaultLayout(): Layout {
  return CARD_DEFS.map((c, i) => ({ i: c.key, x: (i % 2) * 2, y: Math.floor(i / 2) * 4, w: c.w, h: c.h, minW: c.minW }));
}

interface DashboardGridProps {
  tasks: Task[] | null;
  projects: Project[] | null;
  agents: Agent[] | null;
  activity: ActivityEntry[] | null;
  loading: Record<string, boolean>;
  errors: Record<string, string | null>;
  privateMode: boolean;
  onOpenBoardroom: () => void;
  onOpenTasks?: () => void;
}

export function DashboardGrid({ tasks, projects, agents, activity, loading, errors, privateMode, onOpenBoardroom, onOpenTasks }: DashboardGridProps) {
  const [locked, setLocked] = useState(true);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [saving, setSaving] = useState(false);
  const saveTimer = useRef<number | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1280);

  useEffect(() => {
    const element = gridRef.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const measured = entries[0]?.contentRect.width;
      if (measured && measured > 0) setWidth(measured);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!supabaseConfigured) {
      setLayout(defaultLayout());
      setMounted(true);
      return;
    }
    const load = async () => {
      const { data } = await supabase.from('dashboard_layout').select('layout').limit(1).maybeSingle();
      const saved = (data?.layout as Layout | undefined) ?? [];
      const keys = new Set(saved.map((l) => l.i));
      const merged = saved.filter((l) => CARD_DEFS.some((c) => c.key === l.i)).map((l) => ({ ...l }));
      // Enlarge planner cards saved before the card became interactive.
      const planner = merged.find((l) => l.i === 'time');
      if (planner && planner.h < 6) {
        const delta = 13 - planner.h;
        merged.forEach((l) => {
          if (l !== planner && l.y > planner.y) l.y += delta;
        });
        planner.h = 13;
      }
      CARD_DEFS.forEach((c, i) => {
        if (!keys.has(c.key)) merged.push({ i: c.key, x: (i % 2) * 2, y: 100 + i * 4, w: c.w, h: c.h, minW: c.minW });
      });
      setLayout(merged);
      setMounted(true);
    };
    load();
  }, []);

  const handleLayoutChange = (next: Layout) => {
    if (!mounted || locked || !supabaseConfigured) return;
    setLayout(next);
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      setSaving(true);
      const payload = next.map((l) => ({ i: l.i, x: l.x, y: l.y, w: l.w, h: l.h }));
      const { data: existing } = await supabase.from('dashboard_layout').select('id').limit(1).maybeSingle();
      if (existing) {
        await supabase.from('dashboard_layout').update({ layout: payload, updated_at: new Date().toISOString() }).eq('id', existing.id);
      } else {
        await supabase.from('dashboard_layout').insert({ layout: payload });
      }
      setSaving(false);
    }, 800);
  };

  const resetLayout = () => {
    const fresh = defaultLayout();
    if (!supabaseConfigured) { setLayout(fresh); return; }
    setLayout(fresh);
    logActivity('You', 'reset the dashboard layout', 'Dashboard');
    const payload = fresh.map((l) => ({ i: l.i, x: l.x, y: l.y, w: l.w, h: l.h }));
    (async () => {
      const { data: existing } = await supabase.from('dashboard_layout').select('id').limit(1).maybeSingle();
      if (existing) {
        await supabase.from('dashboard_layout').update({ layout: payload, updated_at: new Date().toISOString() }).eq('id', existing.id);
      } else {
        await supabase.from('dashboard_layout').insert({ layout: payload });
      }
    })();
  };

  const renderCard = (key: string) => {
    switch (key) {
      case 'priorities': return <TodaysPriorities tasks={tasks} loading={!!loading.tasks} error={errors.tasks ?? null} />;
      case 'tracker': return <ProjectTrackerCard projects={projects} loading={!!loading.projects} error={errors.projects ?? null} />;
      case 'actions': return <QuickActions />;
      case 'activity': return <RecentActivity entries={activity} loading={!!loading.activity} error={errors.activity ?? null} />;
      case 'agents': return <AgentCommandCard agents={agents} loading={!!loading.agents} error={errors.agents ?? null} onOpenBoardroom={onOpenBoardroom} />;
      case 'finance': return privateMode ? <Card className="p-6 text-center text-sm text-charcoal-400">Hidden in client-facing view</Card> : <FinanceSnapshot />;
      case 'time': return <TimePlanner onOpenTasks={onOpenTasks} />;
      case 'articles': return <QuickArticles />;
      case 'learning': return <LearningDev />;
      case 'chain': return <LaunchChain agents={agents} />;
      default: return null;
    }
  };

  if (!layout) return <Loading label="Preparing dashboard…" />;

  return (
    <div ref={gridRef}>
      <div className="flex items-center justify-between mb-3 px-1">
        <p className="text-xs text-charcoal-400 flex items-center gap-1.5">
          <Command size={12} />
          {locked ? 'Layout locked — unlock to rearrange cards' : saving ? 'Saving layout…' : 'Drag cards by their header to rearrange'}
        </p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={resetLayout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-charcoal-200 px-2.5 py-1.5 text-xs font-medium text-charcoal-500 hover:bg-charcoal-50 transition-colors">
            <RotateCcw size={12} /> Reset
          </button>
          <button type="button" onClick={() => setLocked((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              locked ? 'bg-charcoal-100 text-charcoal-600 hover:bg-charcoal-200' : 'bg-gold-100 text-gold-800 border border-gold-300'}`}>
            {locked ? <Lock size={12} /> : <Unlock size={12} />} {locked ? 'Locked' : 'Unlocked'}
          </button>
        </div>
      </div>
      <ReactGridLayout
        width={width}
        layout={layout}
        gridConfig={{ cols: width < 560 ? 1 : width < 768 ? 2 : 4, rowHeight: 28 }}
        dragConfig={{ enabled: !locked, handle: ".grid-drag" }}
        resizeConfig={{ enabled: !locked }}
        onLayoutChange={handleLayoutChange}
        className="cmg-grid"
      >
        {CARD_DEFS.map((c) => (
          <div key={c.key} className="h-full flex flex-col">
            <div className="grid-drag cursor-grab active:cursor-grabbing flex items-center gap-1.5 px-3 pt-2 text-[10px] font-semibold uppercase tracking-wide text-charcoal-400 hover:text-blueprint-600 transition-colors">
              <span className="flex gap-0.5"><span className="h-1 w-1 rounded-full bg-current" /><span className="h-1 w-1 rounded-full bg-current" /><span className="h-1 w-1 rounded-full bg-current" /></span>
              {c.title}
            </div>
            <div className="flex-1 min-h-0 flex flex-col [&>*]:flex-1 [&>*]:min-h-0 overflow-hidden">
              {renderCard(c.key)}
            </div>
          </div>
        ))}
      </ReactGridLayout>
    </div>
  );
}

export { AgentBoardroom };
