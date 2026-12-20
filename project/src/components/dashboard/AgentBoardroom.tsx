import { useEffect, useRef, useState } from 'react';
import { X, Mic, MicOff, Minus, Users } from 'lucide-react';
import type { Agent } from '@/lib/types';

const AVATAR_HUES = [210, 28, 152, 340, 262, 18];
const SAMPLE_LINES = [
  'Pipeline is trending 12% above target for the quarter.',
  'Two content pieces cleared review and are ready to schedule.',
  'Onboarding automation hit 80% — rollout planned for Friday.',
  'Helpdesk migration is on hold until vendor sign-off lands.',
  'Three site visits confirmed for next week with no conflicts.',
];

interface BoardroomProps {
  agents: Agent[];
  compact?: boolean;
}

export function AgentBoardroom({ agents, compact }: BoardroomProps) {
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [line, setLine] = useState<string>('');
  const [muted, setMuted] = useState(false);
  const idx = useRef(0);
  const active = agents.filter((a) => a.status !== 'paused');

  useEffect(() => {
    if (active.length === 0) return;
    const timer = window.setInterval(() => {
      const agent = active[idx.current % active.length];
      idx.current += 1;
      setSpeaking(agent.name);
      setLine(SAMPLE_LINES[idx.current % SAMPLE_LINES.length]);
      if (!muted && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(line ?? '');
        utter.rate = 1.02;
        utter.pitch = 1;
        window.speechSynthesis.speak(utter);
      }
      window.setTimeout(() => setSpeaking((s) => (s === agent.name ? null : s)), 4200);
    }, compact ? 9000 : 6000);
    return () => { window.clearInterval(timer); window.speechSynthesis?.cancel(); };
  }, [active, muted, compact, line]);

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-charcoal-500">
          <Users size={13} className="text-blueprint-600" />
          {active.length} agents in session
        </div>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="inline-flex items-center gap-1 rounded-md border border-charcoal-200 px-2 py-1 text-[11px] font-medium text-charcoal-600 hover:bg-charcoal-50 transition-colors"
        >
          {muted ? <MicOff size={12} /> : <Mic size={12} />} {muted ? 'Voice off' : 'Voice on'}
        </button>
      </div>

      <div className="flex flex-wrap justify-center gap-4 py-2">
        {active.map((a, i) => {
          const hue = AVATAR_HUES[i % AVATAR_HUES.length];
          const isSpeaking = speaking === a.name;
          return (
            <div key={a.id} className="flex flex-col items-center gap-1.5 w-20">
              <div
                className={`relative flex h-14 w-14 items-center justify-center rounded-full text-sm font-semibold text-white transition-transform duration-300 ${isSpeaking ? 'scale-110' : ''}`}
                style={{ background: `hsl(${hue} 45% 42%)` }}
              >
                {a.name.slice(0, 2).toUpperCase()}
                {isSpeaking && (
                  <span className="absolute inset-0 rounded-full animate-ping" style={{ background: `hsl(${hue} 45% 42% / 0.35)` }} />
                )}
              </div>
              <span className="text-[11px] font-medium text-charcoal-700">{a.name}</span>
              <span className="text-[10px] text-charcoal-400 text-center leading-tight">{a.role}</span>
            </div>
          );
        })}
        {active.length === 0 && <p className="text-sm text-charcoal-400 py-4">No agents in the room yet.</p>}
      </div>

      <div className="min-h-[48px] rounded-lg bg-cream-100 border border-cream-300 px-3 py-2">
        {speaking ? (
          <p className="text-sm text-charcoal-800">
            <span className="font-semibold text-blueprint-700">{speaking}:</span> {line}
          </p>
        ) : (
          <p className="text-xs text-charcoal-400 italic">Agents take turns reporting around the table…</p>
        )}
      </div>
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
