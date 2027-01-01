import { createContext, useContext } from 'react';
import type { Task } from '@/lib/types';
import { effectivePriority, type PriorityContext } from '@/lib/task-priority/scoring';

export interface TaskPriorityState {
  context: PriorityContext;
  overrides: Record<string, Task['priority_override']>;
  setOverride: (id: string, value: Task['priority_override']) => void;
}

export const TaskPriorityContext = createContext<TaskPriorityState>({
  context: { now: new Date(), events: [] },
  overrides: {},
  setOverride: () => {},
});

export function useTaskPriority() {
  const state = useContext(TaskPriorityContext);
  return {
    ...state,
    getPriority(task: Task) {
      const taskWithOverride = Object.prototype.hasOwnProperty.call(state.overrides, task.id)
        ? { ...task, priority_override: state.overrides[task.id] }
        : task;
      return effectivePriority(taskWithOverride, state.context);
    },
  };
}
