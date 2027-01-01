import type { Agent } from '@/lib/types';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  status?: 'complete' | 'pending' | 'error';
}

export interface AgentReply {
  content: string;
}

export interface SendMessageOptions {
  /** The selected agent, including its display name and role. */
  agent?: Agent;
  signal?: AbortSignal;
  /** Optional incremental text. Resolve with the complete reply when finished. */
  onChunk?: (delta: string) => void;
}

export interface AgentBackend {
  readonly id: string;
  readonly label: string;
  readonly isDemo: boolean;
  /**
   * Return the agents available for chat. The default backend reuses the
   * registered agents already loaded by the app; remote backends may ignore them.
   */
  listAgents(registeredAgents?: readonly Agent[]): Promise<Agent[]>;
  /** History includes the new user message as its final entry. */
  sendMessage(agentId: string, history: readonly ChatMessage[], options?: SendMessageOptions): Promise<AgentReply>;
}
