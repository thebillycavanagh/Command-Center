import { useEffect, useMemo, useRef, useState } from 'react';
import { X, Minus, Users, MessageSquare, Send, Loader2, Trash2, RotateCcw, ChevronDown } from 'lucide-react';
import type { Agent } from '@/lib/types';
import { Card, CardHeader, EmptyState, ErrorState, Loading, StatusBadge } from '@/components/ui';
import { getAgentBackend, type AgentBackend } from '@/lib/agents';
import { useAgentChat } from '@/lib/agents/chatStore';

interface BoardroomProps {
  agents: Agent[];
  compact?: boolean;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-charcoal-900 text-xs font-medium text-cream-100">
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}

function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function AgentBoardroom({ agents, compact = false, loading = false, error = null, onRetry }: BoardroomProps) {
  const config = useMemo(() => {
    try {
      return { backend: getAgentBackend(), error: null };
    } catch (err) {
      return { backend: null, error: err instanceof Error ? err.message : 'Unable to configure agent chat.' };
    }
  }, []);

  if (!config.backend) return <Card><ErrorState message={config.error ?? 'Unable to configure agent chat.'} /></Card>;
  return <BoardroomChat agents={agents} compact={compact} loading={loading} error={error} onRetry={onRetry} backend={config.backend} />;
}

function BoardroomChat({ agents, compact, loading, error, onRetry, backend }: Omit<BoardroomProps, 'compact' | 'loading' | 'error'> & {
  compact: boolean; loading: boolean; error: string | null; backend: AgentBackend;
}) {
  const [available, setAvailable] = useState<Agent[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const historyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (loading) return;
    let cancelled = false;
    setListLoading(true);
    setListError(null);
    Promise.resolve().then(() => backend.listAgents(agents)).then((result) => {
      if (!cancelled) setAvailable(result);
    }).catch((err: unknown) => {
      if (!cancelled) setListError(err instanceof Error ? err.message : 'Unable to load agents.');
    }).finally(() => {
      if (!cancelled) setListLoading(false);
    });
    return () => { cancelled = true; };
  }, [agents, backend, loading, attempt]);

  const selected = available.find((a) => a.id === selectedId)
    ?? available.find((a) => a.status !== 'paused')
    ?? available[0];
  const chat = useAgentChat(backend, selected);
  const paused = selected?.status === 'paused';
  const last = chat.messages[chat.messages.length - 1];
  const canRetry = last?.role === 'user' && last.status === 'error';
  const usingPlaceholders = backend.isDemo && agents.length === 0;

  useEffect(() => {
    const el = historyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [selected?.id, chat.messages, chat.streaming, chat.sending, listLoading]);

  useEffect(() => { setConfirmClear(false); }, [selected?.id]);

  if (loading || listLoading) return <Card><Loading label="Loading agents…" /></Card>;
  if (listError) {
    return (
      <Card>
        <ErrorState message={listError} />
        <div className="pb-4 text-center">
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="text-xs font-medium text-blueprint-600 hover:underline">Try again</button>
        </div>
      </Card>
    );
  }
  if (!selected) return <Card><EmptyState message="No agents have been registered yet." /></Card>;

  return (
    <div className={compact ? 'space-y-3 p-3' : 'space-y-5'}>
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-xs text-red-700">
          <span>Unable to load registered agents: {error}</span>
          {onRetry && <button type="button" onClick={onRetry} className="font-medium underline">Retry</button>}
        </div>
      )}

      <Card className="overflow-hidden">
        <CardHeader
          title="Agent conversations"
          subtitle={backend.isDemo ? 'Demo replies only. A live AI service is not connected yet.' : 'Choose an agent and start a conversation.'}
          icon={<MessageSquare size={16} />}
          action={
            <span className="shrink-0 rounded-full border border-gold-200 bg-gold-50 px-2 py-1 text-[10px] font-medium text-gold-800">
              {backend.label}
            </span>
          }
        />
        <div className={compact ? '' : 'grid md:grid-cols-[260px_minmax(0,1fr)]'}>
          <div className={compact ? 'border-b border-charcoal-100 p-3' : 'border-b border-charcoal-100 bg-cream-50 p-3 md:border-b-0 md:border-r'}>
            <div className={compact ? '' : 'md:hidden'}>
              <label htmlFor={compact ? 'compact-agent-picker' : 'agent-picker'} className="mb-1.5 block text-xs font-medium text-charcoal-600">Choose an agent</label>
              <select
                id={compact ? 'compact-agent-picker' : 'agent-picker'}
                value={selected.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full rounded-lg border border-charcoal-200 bg-white px-3 py-2 text-sm text-charcoal-800 focus:border-blueprint-500 focus:outline-none focus:ring-2 focus:ring-blueprint-100"
              >
                {available.map((a) => <option key={a.id} value={a.id}>{a.name} — {a.status}{chat.pendingFor(a.id) ? ' (replying)' : ''}</option>)}
              </select>
            </div>
            {!compact && (
              <div className="hidden md:block">
                <p className="mb-2 px-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-charcoal-500">
                  {available.filter((a) => a.status !== 'paused').length} available agents
                </p>
                {usingPlaceholders && <p className="mb-2 px-2 text-[11px] text-charcoal-500">Showing sample agents because no registered agents are available.</p>}
                <div className="max-h-[500px] space-y-1 overflow-y-auto" aria-label="Agents">
                  {available.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      aria-pressed={a.id === selected.id}
                      onClick={() => setSelectedId(a.id)}
                      className={`flex w-full items-center gap-3 rounded-lg border p-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blueprint-500 ${a.id === selected.id ? 'border-blueprint-200 bg-blueprint-50' : 'border-transparent hover:bg-white'}`}
                    >
                      <Avatar name={a.name} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-charcoal-900">{a.name}</span>
                        <span className="block truncate text-xs text-charcoal-500">{a.department || 'Unassigned'}</span>
                        <span className="mt-0.5 block text-[11px] capitalize text-charcoal-500">{chat.pendingFor(a.id) ? 'Replying…' : a.status}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <section aria-label={`Conversation with ${selected.name}`} className={`flex min-w-0 flex-col ${compact ? 'h-[55vh] min-h-[300px]' : 'h-[560px] min-h-[420px]'}`}>
            <div className="flex items-center justify-between gap-3 border-b border-charcoal-100 px-4 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate font-display text-lg font-semibold text-charcoal-900">{selected.name}</h3>
                  <StatusBadge status={selected.status} />
                </div>
                <p className="truncate text-xs text-charcoal-500">{selected.role || 'Role not specified.'}</p>
              </div>
              <button type="button" onClick={() => setConfirmClear(true)}
                disabled={chat.sending || !chat.ready || chat.messages.length === 0}
                aria-label={`Clear conversation with ${selected.name}`}
                title="Clear conversation"
                className="rounded-lg p-2 text-charcoal-500 hover:bg-charcoal-50 hover:text-charcoal-800 disabled:cursor-not-allowed disabled:opacity-40">
                <Trash2 size={15} />
              </button>
            </div>

            {confirmClear && (
              <div className="flex flex-wrap items-center gap-3 border-b border-charcoal-100 bg-cream-50 px-4 py-2 text-xs text-charcoal-700">
                <span>Clear this conversation?</span>
                <button type="button" disabled={chat.sending} onClick={() => { chat.clear(); setConfirmClear(false); }} className="font-semibold text-red-600 disabled:opacity-40">Clear</button>
                <button type="button" onClick={() => setConfirmClear(false)} className="font-medium text-charcoal-600">Cancel</button>
              </div>
            )}

            <div ref={historyRef} role="log" aria-label="Message history" aria-live="polite" className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {!chat.ready && !chat.authError && <Loading label="Loading conversation…" />}
              {chat.authError && <ErrorState message={chat.authError} />}
              {chat.ready && chat.messages.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-blueprint-50 text-blueprint-600"><MessageSquare size={20} /></span>
                  <p className="text-sm font-medium text-charcoal-800">{paused ? `${selected.name} is paused` : `Start a conversation with ${selected.name}`}</p>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-charcoal-500">
                    {paused ? 'Activate this agent in Agent Factory to send messages.' : 'Send a message or choose a suggestion below.'}
                  </p>
                  {!paused && (
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      {['Hello', 'What can you do?', 'What is your current status?'].map((suggestion) => (
                        <button key={suggestion} type="button" onClick={() => chat.send(suggestion)}
                          className="rounded-full border border-charcoal-200 bg-white px-3 py-1.5 text-xs text-charcoal-600 hover:border-blueprint-200 hover:bg-blueprint-50 hover:text-blueprint-800">
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {chat.messages.map((m) => (
                <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[85%] whitespace-pre-wrap break-words rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'rounded-br-sm bg-charcoal-900 text-cream-100' : 'rounded-bl-sm border border-charcoal-100 bg-cream-50 text-charcoal-800'}`}>
                    <span className="sr-only">{m.role === 'user' ? 'You: ' : `${selected.name}: `}</span>
                    {m.content}
                  </div>
                  <span className="mt-1 px-1 text-[10px] text-charcoal-400">
                    {m.role === 'user' ? 'You' : selected.name} · {formatTime(m.createdAt)}
                    {m.status === 'error' && <span className="text-red-600"> · No reply</span>}
                  </span>
                </div>
              ))}
              {chat.sending && chat.streaming && (
                <div className="flex justify-start">
                  <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-xl rounded-bl-sm border border-charcoal-100 bg-cream-50 px-3.5 py-2.5 text-sm leading-relaxed text-charcoal-800">{chat.streaming}</div>
                </div>
              )}
              {chat.sending && (
                <div role="status" className="flex items-center gap-2 text-xs text-charcoal-500">
                  <Loader2 size={14} className="animate-spin" /> {selected.name} is typing…
                </div>
              )}
              {chat.error && (
                <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">
                  <span>{chat.error}</span>
                  {canRetry && !paused && (
                    <button type="button" onClick={chat.retry} className="inline-flex items-center gap-1 font-semibold underline">
                      <RotateCcw size={12} /> Retry
                    </button>
                  )}
                </div>
              )}
            </div>

            <form className="border-t border-charcoal-100 p-3 sm:p-4" onSubmit={(e) => { e.preventDefault(); chat.send(); }}>
              <label htmlFor={compact ? 'compact-agent-message' : 'agent-message'} className="sr-only">Message {selected.name}</label>
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  id={compact ? 'compact-agent-message' : 'agent-message'}
                  rows={compact ? 1 : 2}
                  maxLength={4000}
                  value={chat.draft}
                  disabled={paused || !chat.ready}
                  onChange={(e) => chat.setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      chat.send();
                    }
                  }}
                  placeholder={paused ? 'This agent is paused' : `Message ${selected.name}…`}
                  className="min-w-0 flex-1 resize-none rounded-lg border border-charcoal-200 bg-white px-3 py-2 text-sm text-charcoal-800 placeholder:text-charcoal-400 focus:border-blueprint-500 focus:outline-none focus:ring-2 focus:ring-blueprint-100 disabled:cursor-not-allowed disabled:bg-charcoal-50"
                />
                <button type="submit" disabled={paused || !chat.ready || chat.sending || !chat.draft.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-charcoal-900 px-3.5 py-2.5 text-xs font-medium text-cream-100 hover:bg-charcoal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blueprint-500 disabled:cursor-not-allowed disabled:opacity-40">
                  {chat.sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  Send
                </button>
              </div>
              <div className="mt-2 flex flex-wrap justify-between gap-1 text-[10px] text-charcoal-400">
                <span>Enter to send · Shift + Enter for a new line</span>
                <span>{chat.storageWarning ? 'Browser storage unavailable; some messages may not be saved.' : 'History saved in this browser'}</span>
              </div>
            </form>
          </section>
        </div>
      </Card>

      {!compact && (
        <Card>
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold text-charcoal-900 [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2"><Users size={16} className="text-blueprint-600" /> Registered agent overview</span>
              <ChevronDown size={16} className="text-charcoal-400 transition-transform group-open:rotate-180" />
            </summary>
            <div className="border-t border-charcoal-100 p-4">
              {agents.length === 0 ? <EmptyState message="No agents have been registered yet." /> : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {agents.map((agent) => (
                    <div key={agent.id} className="rounded-lg border border-charcoal-200 bg-white p-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={agent.name} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-charcoal-800">{agent.name}</p>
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
            </div>
          </details>
        </Card>
      )}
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
          className="flex items-center gap-2 rounded-full bg-charcoal-900 text-cream-100 px-4 py-2.5 text-xs font-medium shadow-card-hover hover:bg-charcoal-800"
        >
          <Users size={14} className="text-gold-300" /> Boardroom session
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 max-h-[calc(100vh-2rem)] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-charcoal-200 bg-white shadow-card-hover">
      <div className="flex items-center justify-between bg-charcoal-900 px-4 py-2.5">
        <span className="text-xs font-medium text-cream-100">Boardroom</span>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setOpen(false)} className="text-cream-100/70 hover:text-cream-100" aria-label="Minimize">
            <Minus size={13} />
          </button>
          <button type="button" onClick={() => setVisible(false)} className="text-cream-100/70 hover:text-cream-100" aria-label="Close">
            <X size={13} />
          </button>
        </div>
      </div>
      <AgentBoardroom agents={agents} compact />
    </div>
  );
}
