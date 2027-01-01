import type { Agent } from '@/lib/types';
import type { AgentBackend, AgentReply, ChatMessage, SendMessageOptions } from './types';

export const PLACEHOLDER_AGENTS: Agent[] = [
  { id: 'placeholder-chief-of-staff', name: 'Atlas', department: 'Administration', role: 'Chief of staff assistant', status: 'active', current_task: null, last_activity: null },
  { id: 'placeholder-research', name: 'Scout', department: 'Marketing', role: 'Research assistant', status: 'active', current_task: null, last_activity: null },
  { id: 'placeholder-operations', name: 'Anchor', department: 'Operations', role: 'Operations coordinator', status: 'idle', current_task: null, last_activity: null },
];

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Request cancelled', 'AbortError'));
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Request cancelled', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export class MockAgentBackend implements AgentBackend {
  readonly id = 'mock';
  readonly label = 'Demo mode';
  readonly isDemo = true;
  private agents = new Map<string, Agent>();
  private readonly delayMs: number;

  constructor(delayMs = 450) {
    this.delayMs = delayMs;
  }

  async listAgents(registeredAgents: readonly Agent[] = []): Promise<Agent[]> {
    const agents = registeredAgents.length > 0 ? [...registeredAgents] : PLACEHOLDER_AGENTS.map((a) => ({ ...a }));
    this.agents = new Map(agents.map((a) => [a.id, a]));
    return agents;
  }

  async sendMessage(agentId: string, history: readonly ChatMessage[], options: SendMessageOptions = {}): Promise<AgentReply> {
    const agent = options.agent?.id === agentId ? options.agent : this.agents.get(agentId);
    if (!agent) throw new Error('This agent is no longer available.');
    if (agent.status === 'paused') throw new Error(`${agent.name} is paused. Activate this agent in Agent Factory to chat.`);

    const last = history[history.length - 1];
    if (!last || last.role !== 'user' || !last.content.trim()) throw new Error('Enter a message to send.');

    await delay(this.delayMs, options.signal);

    const text = last.content.trim();
    let body: string;
    if (/^(hi|hello|hey)[!.\s]*$/i.test(text)) {
      body = `Hello! I'm ${agent.name}${agent.role ? `, your ${agent.role.toLowerCase()}` : ''}. What would you like to work on?`;
    } else if (/what can you do|help/i.test(text)) {
      body = `My role is ${agent.role || 'assistant'}${agent.department ? ` in ${agent.department}` : ''}. Once a live backend is connected, you can ask me to help with tasks in this area.`;
    } else if (/status|current task/i.test(text)) {
      body = agent.current_task
        ? `My recorded status is ${agent.status}. Current task: ${agent.current_task}.`
        : `My recorded status is ${agent.status}, and I don't have a current task.`;
    } else {
      body = `You said: "${text}"`;
    }
    const content = `${body}\n\nThis is a demo reply. No AI service is connected yet.`;

    if (options.onChunk) {
      const chunks = content.match(/\S+\s*|\s+/g) ?? [content];
      for (let i = 0; i < chunks.length; i += 5) {
        await delay(Math.min(this.delayMs / 15, 30), options.signal);
        options.onChunk(chunks.slice(i, i + 5).join(''));
      }
    }
    return { content };
  }
}
