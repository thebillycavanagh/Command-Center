import { useSyncExternalStore } from 'react';
import type { Agent } from '@/lib/types';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { AgentBackend, ChatMessage } from './types';

export interface Conversation {
  messages: ChatMessage[];
  sending: boolean;
  streaming: string;
  error: string | null;
  draft: string;
}

const EMPTY: Conversation = { messages: [], sending: false, streaming: '', error: null, draft: '' };
const conversations = new Map<string, Conversation>();
const listeners = new Set<() => void>();
let version = 0;
let scope: string | null = supabaseConfigured ? null : 'local';
let authError: string | null = null;
let storageWarning = false;
let initialized = false;

function emit() {
  version++;
  listeners.forEach((listener) => listener());
}

function initialize() {
  if (initialized || !supabaseConfigured) return;
  initialized = true;
  supabase.auth.onAuthStateChange((_event, session) => {
    const next = session?.user.id ?? 'local';
    if (scope !== next || authError) {
      scope = next;
      authError = null;
      emit();
    }
  });
  supabase.auth.getSession().then(({ data, error }) => {
    if (error) throw error;
    if (scope === null) {
      scope = data.session?.user.id ?? 'local';
      emit();
    }
  }).catch(() => {
    if (scope === null) {
      authError = 'Unable to load your session. Reload the page to try again.';
      emit();
    }
  });
}

function subscribe(listener: () => void) {
  initialize();
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function isMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== 'object') return false;
  const m = value as Record<string, unknown>;
  return typeof m.id === 'string' && (m.role === 'user' || m.role === 'assistant')
    && typeof m.content === 'string' && typeof m.createdAt === 'string'
    && (m.status === undefined || m.status === 'complete' || m.status === 'pending' || m.status === 'error');
}

function keyFor(backend: AgentBackend, agentId: string): string | null {
  if (scope === null) return null;
  return `cmg-agent-chat:v1:${encodeURIComponent(scope)}:${encodeURIComponent(backend.id)}:${encodeURIComponent(agentId)}`;
}

function get(key: string | null): Conversation {
  if (!key) return EMPTY;
  const existing = conversations.get(key);
  if (existing) return existing;
  let conversation = EMPTY;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const messages = parsed.filter(isMessage).map((m): ChatMessage =>
          m.status === 'pending' ? { ...m, status: 'error' } : m);
        const last = messages[messages.length - 1];
        conversation = {
          ...EMPTY,
          messages,
          error: last?.role === 'user' && last.status === 'error' ? 'The previous reply was interrupted. You can retry this message.' : null,
        };
      }
    }
  } catch {
    storageWarning = true;
  }
  conversations.set(key, conversation);
  return conversation;
}

function set(key: string, next: Conversation, persist = true) {
  conversations.set(key, next);
  if (persist) {
    try {
      if (next.messages.length === 0) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(next.messages));
    } catch {
      storageWarning = true;
    }
  }
  emit();
}

function newId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function deliver(backend: AgentBackend, agent: Agent, key: string, messages: ChatMessage[], draft = '') {
  const current = get(key);
  set(key, { ...current, messages, sending: true, streaming: '', error: null, draft });
  try {
    const history = messages.filter((m) => m.status !== 'error');
    const reply = await backend.sendMessage(agent.id, history, {
      agent,
      onChunk: (delta) => {
        const now = get(key);
        set(key, { ...now, streaming: now.streaming + delta }, false);
      },
    });
    if (!reply || typeof reply.content !== 'string' || !reply.content.trim()) {
      throw new Error('The agent returned an empty reply. Please try again.');
    }
    const now = get(key);
    set(key, {
      ...now,
      sending: false,
      streaming: '',
      error: null,
      messages: [
        ...now.messages.map((m) => m.status === 'pending' ? { ...m, status: 'complete' as const } : m),
        { id: newId(), role: 'assistant', content: reply.content, createdAt: new Date().toISOString(), status: 'complete' },
      ],
    });
  } catch (error) {
    const now = get(key);
    set(key, {
      ...now,
      sending: false,
      streaming: '',
      error: error instanceof Error ? error.message : 'Unable to get a reply. Please try again.',
      messages: now.messages.map((m) => m.status === 'pending' ? { ...m, status: 'error' as const } : m),
    });
  }
}

export function useAgentChat(backend: AgentBackend | null, agent: Agent | undefined) {
  useSyncExternalStore(subscribe, () => version, () => version);
  const key = backend && agent ? keyFor(backend, agent.id) : null;
  const conversation = get(key);
  const ready = scope !== null;
  const paused = agent?.status === 'paused';

  return {
    ...conversation,
    ready,
    authError,
    storageWarning,
    pendingFor(agentId: string) {
      if (!backend) return false;
      return get(keyFor(backend, agentId)).sending;
    },
    setDraft(draft: string) {
      if (!key) return;
      set(key, { ...get(key), draft }, false);
    },
    send(text = conversation.draft) {
      if (!backend || !agent || !key || paused) return;
      const now = get(key);
      const content = text.trim();
      if (!content || now.sending) return;
      const message: ChatMessage = { id: newId(), role: 'user', content, createdAt: new Date().toISOString(), status: 'pending' };
      void deliver(backend, agent, key, [...now.messages, message]);
    },
    retry() {
      if (!backend || !agent || !key || paused) return;
      const now = get(key);
      const last = now.messages[now.messages.length - 1];
      if (now.sending || !last || last.role !== 'user' || last.status !== 'error') return;
      void deliver(backend, agent, key, [...now.messages.slice(0, -1), { ...last, status: 'pending' }], now.draft);
    },
    clear() {
      if (!key || get(key).sending) return;
      set(key, EMPTY);
    },
  };
}
