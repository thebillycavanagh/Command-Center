# Agent chat backend

Agent Boardroom uses the `AgentBackend` interface in `types.ts`. The backend is selected in one place: `VITE_AGENT_BACKEND`, configured in `index.ts`. The default is `mock`, which returns demo replies and does not call an AI service.

Conversations are stored separately for each user, backend, and agent in the browser's localStorage. No Supabase migration is required.

## Connect a real backend

1. Implement `AgentBackend` in a new file in this directory. `listAgents()` returns the existing `Agent` type. `sendMessage(agentId, history, options)` receives the conversation, including the latest user message, and resolves to `{ content: string }`. Optionally call `options.onChunk(delta)` while streaming. Throw an error to show the UI's error and retry controls.
2. Register its factory in the `backends` object in `index.ts`.
3. Set `VITE_AGENT_BACKEND` locally in `project/.env.local` and in Vercel, then restart the dev server or rebuild and redeploy.

For example, an HTTP backend can call your own authenticated server:

```ts
import type { AgentBackend } from './types';
import { supabase } from '@/lib/supabase';

export const httpBackend: AgentBackend = {
  id: 'http',
  label: 'Connected',
  isDemo: false,
  async listAgents(registeredAgents = []) {
    return [...registeredAgents];
  },
  async sendMessage(agentId, history, options = {}) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error('Sign in to contact this agent.');
    const response = await fetch('/api/agent-chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ agentId, messages: history }),
      signal: options.signal,
    });
    if (!response.ok) throw new Error(`Agent request failed (${response.status}).`);
    const reply: unknown = await response.json();
    if (!reply || typeof reply !== 'object' || !('content' in reply) || typeof reply.content !== 'string') {
      throw new Error('Invalid agent response.');
    }
    return { content: reply.content };
  },
};
```

This example is documentation only; the server endpoint does not exist yet. Create a Vercel function or Supabase Edge Function that verifies the user and calls the chosen agent service or LLM provider. Keep provider API keys in server-side environment variables. All `VITE_` variables are exposed to the browser.
