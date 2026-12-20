import { useState } from 'react';
import { CalendarDays, Clock, MapPin, Plus, FileText, Send, Eye } from 'lucide-react';
import type { AgendaEvent, DelegationStatus, Delegation } from '@/lib/types';
import { Card, CardHeader, Loading, ErrorState, EmptyState } from '@/components/ui';

export function TodaysAgenda({ events, loading, error, today }: { events: AgendaEvent[] | null; loading: boolean; error: string | null; today: string }) {
  const todays = (events ?? []).filter((e) => e.event_date === today);
  return (
    <Card>
      <CardHeader title="Today's Agenda" icon={<CalendarDays size={16} />} subtitle={new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} />
      {loading ? <Loading /> : error ? <ErrorState message={error} /> : todays.length === 0 ? <EmptyState message="No events scheduled today." /> : (
        <ul className="divide-y divide-charcoal-100">
          {todays.map((ev) => (
            <li key={ev.id} className="flex items-start gap-3 px-4 py-2.5 hover:bg-cream-50 transition-colors">
              <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-blueprint-700 w-24 shrink-0">
                <Clock size={11} /> {ev.start_time}–{ev.end_time}
              </span>
              <div className="min-w-0">
                <p className="text-sm text-charcoal-800 truncate">{ev.title}</p>
                {ev.location && (
                  <p className="text-[11px] text-charcoal-400 flex items-center gap-1"><MapPin size={10} /> {ev.location}</p>
                )}
              </div>
              {ev.category && (
                <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                  ev.category === 'Revenue' ? 'bg-gold-50 text-gold-700 border-gold-200' :
                  ev.category === 'Personal' ? 'bg-green-50 text-green-700 border-green-200' :
                  'bg-blueprint-50 text-blueprint-700 border-blueprint-200'}`}>
                  {ev.category}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

interface DepartmentHead { name: string; dept: string }

const HEADS: DepartmentHead[] = [
  { name: 'Dana Cavanagh', dept: 'Administration' },
  { name: 'Marcus Lee', dept: 'Marketing' },
  { name: 'Priya Nair', dept: 'Operations' },
  { name: 'Sofia Ortiz', dept: 'IT and Tech' },
];

export function QuickDelegation({ onSend }: { onSend: (d: Delegation) => void }) {
  const [target, setTarget] = useState<DepartmentHead | null>(null);
  const [instruction, setInstruction] = useState('');
  const [delegations, setDelegations] = useState<Delegation[]>([]);

  const commit = (status: DelegationStatus) => {
    if (!target || !instruction.trim()) return;
    const d: Delegation = {
      id: crypto.randomUUID(),
      to_whom: target.name,
      instruction: instruction.trim(),
      status,
      created_at: new Date().toISOString(),
    };
    setDelegations((prev) => [d, ...prev].slice(0, 5));
    onSend(d);
    setInstruction('');
  };

  const statusLabel: Record<DelegationStatus, { label: string; cls: string }> = {
    draft: { label: 'Draft saved', cls: 'bg-charcoal-100 text-charcoal-600' },
    preview: { label: 'Preview only — not sent', cls: 'bg-gold-100 text-gold-800' },
    sent: { label: 'Sent', cls: 'bg-green-100 text-green-700' },
  };

  return (
    <Card>
      <CardHeader title="Quick Delegation" subtitle="Fast lane to department heads" />
      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {HEADS.map((h) => (
            <button
              key={h.name}
              type="button"
              onClick={() => setTarget(target?.name === h.name ? null : h)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                target?.name === h.name
                  ? 'bg-charcoal-800 text-cream-100 border-charcoal-800'
                  : 'bg-white text-charcoal-600 border-charcoal-200 hover:border-blueprint-300'}`}
            >
              {h.name.split(' ')[0]} · {h.dept.split(' ')[0]}
            </button>
          ))}
        </div>
        <textarea
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          rows={2}
          placeholder={target ? `What should ${target.name.split(' ')[0]} pick up?` : 'Pick a department head, then describe the task…'}
          className="w-full rounded-lg border border-charcoal-200 bg-cream-50 px-3 py-2 text-sm outline-none focus:border-blueprint-400 focus:ring-2 focus:ring-blueprint-100 transition resize-none"
        />
        <div className="flex gap-2">
          <button type="button" onClick={() => commit('draft')} disabled={!target || !instruction.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-charcoal-200 px-3 py-1.5 text-xs font-medium text-charcoal-600 hover:bg-charcoal-50 disabled:opacity-40 transition-colors">
            <FileText size={13} /> Save draft
          </button>
          <button type="button" onClick={() => commit('preview')} disabled={!target || !instruction.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gold-300 px-3 py-1.5 text-xs font-medium text-gold-800 hover:bg-gold-50 disabled:opacity-40 transition-colors">
            <Eye size={13} /> Preview
          </button>
          <button type="button" onClick={() => commit('sent')} disabled={!target || !instruction.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blueprint-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blueprint-700 disabled:opacity-40 transition-colors">
            <Send size={13} /> Send
          </button>
        </div>
        {delegations.length > 0 && (
          <ul className="space-y-1.5 pt-1 border-t border-charcoal-100">
            {delegations.map((d) => (
              <li key={d.id} className="flex items-start gap-2 text-xs">
                <span className={`shrink-0 rounded-full px-2 py-0.5 font-medium ${statusLabel[d.status].cls}`}>{statusLabel[d.status].label}</span>
                <span className="text-charcoal-600 min-w-0 truncate">{d.to_whom.split(' ')[0]}: {d.instruction}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

export function AddEventButton({ onAdd }: { onAdd: () => void }) {
  return (
    <button type="button" onClick={onAdd}
      className="inline-flex items-center gap-1.5 rounded-lg border border-charcoal-200 px-2.5 py-1 text-xs font-medium text-charcoal-600 hover:border-blueprint-300 hover:text-blueprint-700 transition-colors">
      <Plus size={12} /> Add event
    </button>
  );
}
