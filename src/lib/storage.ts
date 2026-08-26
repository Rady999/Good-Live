import type { Goal, Task } from './types';

export interface StorageAdapter {
  loadTasks(): Promise<Task[]>;
  loadGoals(): Promise<Goal[]>;
  saveTask(task: Task): Promise<void>;
  updateTask(id: string, patch: Partial<Task>): Promise<void>;
  deleteTask(id: string): Promise<void>;
  saveGoal(goal: Goal): Promise<void>;
  updateGoal(id: string, patch: Partial<Goal>): Promise<void>;
  deleteGoal(id: string): Promise<void>;
}

/** Serialize a Task for persistence (drop undefined fields). */
export function serializeTask(task: Task): Record<string, unknown> {
  const out: Record<string, unknown> = { ...task };
  for (const k of Object.keys(out)) {
    if (out[k] === undefined) delete out[k];
  }
  return out;
}
