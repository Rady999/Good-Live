import type { Goal, Task } from './types';
import type { StorageAdapter } from './storage';

const TASKS_KEY = 'nazzim.tasks.v1';
const GOALS_KEY = 'nazzim.goals.v1';
const PREFIX = 'nazzim.tasks.v1.';

function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, value: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('localStorage write failed', e);
  }
}

/** Lightweight per-id index so deletes/updates don't rewrite the whole array. */
function indexMap(): Record<string, number> {
  const map: Record<string, number> = {};
  read<Task>(TASKS_KEY).forEach((t, i) => {
    map[t.id] = i;
  });
  return map;
}

export const localAdapter: StorageAdapter = {
  async loadTasks() {
    return read<Task>(TASKS_KEY);
  },
  async loadGoals() {
    return read<Goal>(GOALS_KEY);
  },
  async saveTask(task: Task) {
    const tasks = read<Task>(TASKS_KEY);
    const i = tasks.findIndex((t) => t.id === task.id);
    if (i >= 0) tasks[i] = task;
    else tasks.push(task);
    write(TASKS_KEY, tasks);
  },
  async updateTask(id, patch) {
    const tasks = read<Task>(TASKS_KEY);
    const i = tasks.findIndex((t) => t.id === id);
    if (i < 0) return;
    tasks[i] = { ...tasks[i], ...patch };
    write(TASKS_KEY, tasks);
  },
  async deleteTask(id) {
    const tasks = read<Task>(TASKS_KEY).filter((t) => t.id !== id);
    write(TASKS_KEY, tasks);
    localStorage.removeItem(PREFIX + id);
  },
  async saveGoal(goal: Goal) {
    const goals = read<Goal>(GOALS_KEY);
    const i = goals.findIndex((g) => g.id === goal.id);
    if (i >= 0) goals[i] = goal;
    else goals.push(goal);
    write(GOALS_KEY, goals);
  },
  async updateGoal(id, patch) {
    const goals = read<Goal>(GOALS_KEY);
    const i = goals.findIndex((g) => g.id === id);
    if (i < 0) return;
    goals[i] = { ...goals[i], ...patch };
    write(GOALS_KEY, goals);
  },
  async deleteGoal(id) {
    write(
      GOALS_KEY,
      read<Goal>(GOALS_KEY).filter((g) => g.id !== id),
    );
  },
};

// Not really used for delete-index, keep as no-op helper for symmetry
export const unusedIndex = indexMap;
