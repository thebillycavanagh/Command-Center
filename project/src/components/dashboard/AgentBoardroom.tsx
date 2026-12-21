import { useEffect, useRef, useState } from 'react';
import { X, Mic, MicOff, Minus, Users } from 'lucide-react';
import type { Agent } from '@/lib/types';

interface BoardroomProps {
  agents: Agent[];
  compact?: boolean;
}

export function AgentBoardroom({ agents }: BoardroomProps) {
  const active = agents.filter((a) => a.status !== 'paused');
  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-charcoal-500">
          <Users size={13} className="text-blueprint-600" />
          {active.length} available agents
        </div>
        <span className="rounded-full border border-gold-200 bg-gold-50 px-2 py-1 text-[10px] font-medium text-gold-800">
          Runtime not connected
        </span>
      </div>
      {agents.length === 0 ? (
        <p className="py-8 text-center text-sm text-charcoal-400">No agents have been registered yet.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => (
            <div key={agent.id} className="rounded-lg border border-charcoal-200 bg-white p-3">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-charcoal-900 text-xs font-semibold text-cream-100">
                  {agent.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-charcoal-800">{agent.name}</p>
                  <p className="truncate text-[11px] text-charcoal-400">{agent.department || 'Unassigned'}</p>
                </div>
              </div>
              <p className="mt-2 text-xs text-charcoal-500">{agent.role || 'Role not specified.'}</p>
              <p className="mt-2 text-[11px] text-charcoal-500">Status: <span className="font-medium capitalize">{agent.status}</span></p>
              {agent.current_task && <p className="mt-1 text-[11px] text-charcoal-500">Task: {agent.current_task}</p>}
            </div>
          ))}
        </div>
      )}
      <p className="rounded-lg border border-charcoal-100 bg-cream-50 px-3 py-2 text-xs text-charcoal-500">
        This boardroom displays registered agent records. Live agent execution and conversations are not connected yet.
      </p>
    </div>
  );
}

export function BoardroomQuickAccess({ agents }: { agents: Agent[] }) {
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  if (!open) {
    return (
      <div className="fixed bottom-4 right-4 z-40">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 rounded-full bg-charcoal-900 text-cream-100 px-4 py-2.5 text-xs font-medium shadow-card-hover hover:bg-charcoal-800 transition-colors"
        >
          <Users size={14} className="text-gold-300" /> Boardroom session
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 w-80 rounded-xl border border-charcoal-200 bg-white shadow-card-hover overflow-hidden">
      <div className="flex items-center justify-between bg-charcoal-900 px-3 py-2">
        <span className="text-xs font-semibold text-cream-100">Boardroom — live session</span>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setOpen(false)} className="rounded p-1 text-cream-100/70 hover:text-cream-100 hover:bg-white/10" aria-label="Minimize">
            <Minus size={13} />
          </button>
          <button type="button" onClick={() => setVisible(false)} className="rounded p-1 text-cream-100/70 hover:text-cream-100 hover:bg-white/10" aria-label="Close">
            <X size={13} />
          </button>
        </div>
      </div>
      <AgentBoardroom agents={agents} compact />
    </div>
  );
}
