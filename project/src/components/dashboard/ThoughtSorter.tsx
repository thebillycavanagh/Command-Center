import { useState } from 'react';
import { Sparkles, ArrowRight, Check } from 'lucide-react';
import { sortThought } from '@/lib/api';
import { Card } from '@/components/ui';

const categoryColor: Record<string, string> = {
  Work: 'bg-blueprint-50 text-blueprint-700 border-blueprint-200',
  Personal: 'bg-green-50 text-green-700 border-green-200',
  Revenue: 'bg-gold-50 text-gold-700 border-gold-200',
};

export function ThoughtSorter() {
  const [thought, setThought] = useState('');
  const [result, setResult] = useState<ReturnType<typeof sortThought> | null>(null);

  const handleSort = () => {
    const t = thought.trim();
    if (!t) return;
    setResult(sortThought(t));
  };

  return (
    <Card className="p-3.5">
      <div className="flex items-center gap-2 mb-2">
        <Sparkles size={14} className="text-gold-500" />
        <span className="text-xs font-semibold text-charcoal-700">Sort a thought</span>
        <span className="ml-auto text-[10px] uppercase tracking-wide text-charcoal-400">Local preview — no AI service connected</span>
      </div>
      <div className="flex gap-2">
        <input
          value={thought}
          onChange={(e) => { setThought(e.target.value); setResult(null); }}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSort(); }}
          placeholder="Type a thought and sort it instantly…"
          className="flex-1 min-w-0 rounded-lg border border-charcoal-200 bg-cream-50 px-3 py-2 text-sm outline-none focus:border-blueprint-400 focus:ring-2 focus:ring-blueprint-100 transition"
        />
        <button
          type="button"
          onClick={handleSort}
          disabled={!thought.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-charcoal-800 px-3.5 py-2 text-sm font-medium text-cream-100 hover:bg-charcoal-700 disabled:opacity-40 transition-colors"
        >
          Sort <ArrowRight size={14} />
        </button>
      </div>
      {result && (
        <div className={`mt-2.5 inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium ${categoryColor[result.category]}`}>
          <Check size={14} />
          {result.category}
          <span className="text-[11px] font-normal opacity-70">
            {result.confidence >= 0.7 ? 'confident match' : 'best guess — local demo'}
          </span>
        </div>
      )}
    </Card>
  );
}
