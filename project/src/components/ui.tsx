import { type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-charcoal-200/60 bg-white shadow-card ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, icon, action }: { title: string; subtitle?: string; icon?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-charcoal-100 px-4 py-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && <span className="text-blueprint-600 shrink-0">{icon}</span>}
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-charcoal-900 truncate">{title}</h3>
          {subtitle && <p className="text-xs text-charcoal-400 truncate">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm text-charcoal-400">
      <Loader2 size={15} className="animate-spin" /> {label}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center py-8 px-4">
      <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 text-center">{message}</p>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <p className="text-sm text-charcoal-400 text-center py-8 px-4">{message}</p>;
}

const priorityStyles: Record<string, string> = {
  high: 'bg-red-50 text-red-700 border-red-200',
  medium: 'bg-gold-50 text-gold-700 border-gold-200',
  low: 'bg-charcoal-50 text-charcoal-500 border-charcoal-200',
};

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${priorityStyles[priority] ?? priorityStyles.low}`}>
      {priority}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: 'bg-green-50 text-green-700 border-green-200',
    current: 'bg-blueprint-50 text-blueprint-700 border-blueprint-200',
    upcoming: 'bg-charcoal-50 text-charcoal-500 border-charcoal-200',
    overdue: 'bg-red-50 text-red-700 border-red-200',
    paused: 'bg-gold-50 text-gold-800 border-gold-200',
    idle: 'bg-charcoal-50 text-charcoal-500 border-charcoal-200',
    draft: 'bg-charcoal-50 text-charcoal-500 border-charcoal-200',
    in_review: 'bg-gold-50 text-gold-800 border-gold-200',
    approved: 'bg-green-50 text-green-700 border-green-200',
    scheduled: 'bg-blueprint-50 text-blueprint-700 border-blueprint-200',
    published: 'bg-charcoal-800 text-cream-100 border-charcoal-800',
    sent: 'bg-green-50 text-green-700 border-green-200',
    preview: 'bg-gold-50 text-gold-800 border-gold-200',
    healthy: 'bg-green-50 text-green-700 border-green-200',
    attention: 'bg-gold-50 text-gold-800 border-gold-200',
    offline: 'bg-red-50 text-red-700 border-red-200',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${styles[status] ?? styles.draft}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-charcoal-100 overflow-hidden">
      <div className="h-full rounded-full bg-gradient-to-r from-blueprint-500 to-blueprint-600 transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function formatDueDate(due: string | null): string {
  if (!due) return 'No due date';
  const today = new Date().toISOString().slice(0, 10);
  if (due === today) return 'Today';
  const d = new Date(due + 'T00:00:00');
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
