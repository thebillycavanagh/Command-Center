import { MockAgentBackend } from './mock';
import type { AgentBackend } from './types';

export * from './types';
export { MockAgentBackend } from './mock';

// Add real backend implementations here. Never put provider API keys in VITE_ variables.
const backends: Record<string, () => AgentBackend> = {
  mock: () => new MockAgentBackend(),
};

export function createAgentBackend(name = import.meta.env.VITE_AGENT_BACKEND || 'mock'): AgentBackend {
  const key = name.trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(backends, key)) {
    throw new Error(`Unknown agent backend "${name}". Check VITE_AGENT_BACKEND and rebuild the app.`);
  }
  return backends[key]();
}

let selected: { backend: AgentBackend } | { error: string } | undefined;

export function getAgentBackend(): AgentBackend {
  if (!selected) {
    try {
      selected = { backend: createAgentBackend() };
    } catch (error) {
      selected = { error: error instanceof Error ? error.message : 'Unable to configure the agent backend.' };
    }
  }
  if ('error' in selected) throw new Error(selected.error);
  return selected.backend;
}
