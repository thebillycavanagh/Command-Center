import { useEffect, useRef, useState } from 'react';
import { Plus, X, Loader2 } from 'lucide-react';
import type { StickyPadId } from '@/lib/types';
import type { StickyNote } from '@/lib/types';

const padStyles: Record<StickyPadId, { bg: string; header: string }> = {
  calls: { bg: 'bg-gold-50 border-gold-200', header: 'bg-gold-100 text-gold-800' },
  tasks: { bg: 'bg-blueprint-50 border-blueprint-200', header: 'bg-blueprint-100 text-blueprint-800' },
  supplies: { bg: 'bg-green-50 border-green-200', header: 'bg-green-100 text-green-800' },
  ideas: { bg: 'bg-cream-200 border-cream-300', header: 'bg-cream-300 text-charcoal-800' },
  inbox: { bg: 'bg-charcoal-50 border-charcoal-200', header: 'bg-charcoal-100 text-charcoal-700' },
};

interface StickyPadProps {
  padId: StickyPadId;
  label: string;
  editableLabel?: boolean;
  notes: StickyNote[];
  onAdd: (pad: string, body: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onRename?: (label: string) => void;
}

export function StickyPad({ padId, label, editableLabel, notes, onAdd, onDelete, onRename }: StickyPadProps) {
  const [draft, setDraft] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingLabel, setEditingLabel] = useState(false);
  const [labelDraft, setLabelDraft] = useState(label);
  const listRef = useRef<HTMLDivElement>(null);
  const styles = padStyles[padId];

  useEffect(() => { setLabelDraft(label); }, [label]);

  const handleAdd = async () => {
    const body = draft.trim();
    if (!body || adding) return;
    setAdding(true);
    try {
      await onAdd(padId, body);
      setDraft('');
      requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }));
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className={`flex flex-col rounded-xl border shadow-sm ${styles.bg}`}>
      <div className={`flex items-center justify-between px-3 py-2 rounded-t-xl ${styles.header}`}>
        {editingLabel && onRename ? (
          <input
            autoFocus
            value={labelDraft}
            onChange={(e) => setLabelDraft(e.target.value)}
            onBlur={() => { setEditingLabel(false); onRename(labelDraft.trim() || label); }}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
            className="w-full bg-transparent text-xs font-semibold outline-none border-b border-current/30"
          />
        ) : (
          <button
            type="button"
            onDoubleClick={editableLabel ? () => setEditingLabel(true) : undefined}
            className="text-xs font-semibold text-left truncate cursor-default"
            title={editableLabel ? 'Double-click to rename' : undefined}
          >
            {label}
          </button>
        )}
        <span className="text-[10px] font-medium opacity-60 shrink-0 ml-2">{notes.length}</span>
      </div>

      <div ref={listRef} className="flex-1 min-h-[92px] max-h-32 overflow-y-auto px-2.5 py-2 space-y-1.5">
        {notes.length === 0 && (
          <p className="text-[11px] text-charcoal-400 italic px-1 py-2">Nothing captured yet.</p>
        )}
        {notes.map((n) => (
          <div key={n.id} className="group flex items-start gap-1.5 text-[12px] leading-snug text-charcoal-800">
            <span className="flex-1 min-w-0 break-words">{n.body}</span>
            <button
              type="button"
              onClick={() => onDelete(n.id)}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-charcoal-400 hover:text-red-600 shrink-0"
              aria-label="Delete note"
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-1.5 border-t border-black/5 px-2 py-1.5">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }}
          placeholder="Quick note…"
          className="flex-1 min-w-0 bg-transparent text-[12px] placeholder:text-charcoal-400 outline-none"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!draft.trim() || adding}
          className="shrink-0 rounded-md p-1 text-charcoal-500 hover:text-blueprint-600 hover:bg-white/60 disabled:opacity-30 transition-colors"
          aria-label={`Add note to ${label}`}
        >
          {adding ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
        </button>
      </div>
    </div>
  );
}
