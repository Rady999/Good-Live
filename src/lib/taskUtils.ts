import type { Priority, Recurrence, Task, TaskInput } from './types';
import { MAX_YEAR, MIN_YEAR, todayParts, uid } from './constants';

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function isValidDay(year: number, month: number, day: number): boolean {
  return day >= 1 && day <= daysInMonth(year, month);
}

export function defaultTaskInput(overrides: Partial<TaskInput> = {}): TaskInput {
  const t = todayParts();
  return {
    title: '',
    description: '',
    day: t.day,
    month: t.month,
    year: t.year,
    completed: false,
    priority: 'medium' as Priority,
    category: 'other',
    recurrence: 'none' as Recurrence,
    duration: 30,
    completedAt: null,
    ...overrides,
  };
}

export function validateTaskInput(input: TaskInput): string | null {
  if (!input.title || !input.title.trim()) return 'عنوان المهمة مطلوب.';
  if (input.title.length > 200) return 'عنوان المهمة يجب ألا يتجاوز 200 حرف.';
  if (input.description && input.description.length > 1000) return 'الوصف يجب ألا يتجاوز 1000 حرف.';
  if (input.month < 1 || input.month > 12) return 'الشهر غير صالح.';
  if (input.year < MIN_YEAR || input.year > MAX_YEAR) return `السنة يجب أن تكون بين ${MIN_YEAR} و${MAX_YEAR}.`;
  if (!isValidDay(input.year, input.month, input.day))
    return `التاريخ غير صالح: ${input.year}/${input.month}/${input.day}`;
  if (!['low', 'medium', 'high'].includes(input.priority)) return 'أولوية غير صالحة.';
  if (input.category && input.category.length > 64) return 'التصنيف غير صالح.';
  if (input.duration !== undefined && (input.duration < 1 || input.duration > 1440))
    return 'المدة يجب أن تكون بين دقيقة و1440 دقيقة.';
  return null;
}

/**
 * Expand a recurring task into concrete Task objects for every occurrence
 * between start date and today. `origin` seeds ids/createdAt of the first occurrence.
 */
export function expandRecurringTask(
  input: TaskInput,
  origin: { id: string; createdAt: string; userId: string },
): Task[] {
  const out: Task[] = [];
  if (!input.recurrence || input.recurrence === 'none') {
    out.push({ ...input, ...origin });
    return out;
  }
  const group = origin.id;
  let cursor = new Date(input.year, input.month - 1, input.day);
  const today = new Date();
  today.setHours(23, 59, 59, 999);

  const step = (): void => {
    if (input.recurrence === 'daily') cursor.setDate(cursor.getDate() + 1);
    else if (input.recurrence === 'weekly') cursor.setDate(cursor.getDate() + 7);
    else cursor.setMonth(cursor.getMonth() + 1);
  };

  for (let i = 0; i < 500; i++) {
    if (cursor.getTime() > today.getTime()) break;
    const d = cursor.getDate();
    const m = cursor.getMonth() + 1;
    const y = cursor.getFullYear();
    out.push({
      ...input,
      // Rules-safe doc id (only [a-zA-Z0-9_-] allowed)
      id: `${group}-occ-${i}`,
      day: d,
      month: m,
      year: y,
      recurrenceGroup: group,
      createdAt: origin.createdAt,
      userId: origin.userId,
    });
    step();
  }
  return out;
}

/** Parse "YYYY-M-D" (or "YYYY-MM-DD") to parts. */
export function parseDateKey(key: string): { day: number; month: number; year: number } {
  const [y, m, d] = key.split('-').map(Number);
  return { day: d, month: m, year: y };
}

export function buildTaskFromPartial(patch: Partial<Task>): Partial<Task> {
  const allowed: (keyof Task)[] = [
    'title',
    'description',
    'day',
    'month',
    'year',
    'completed',
    'priority',
    'category',
    'goalId',
    'recurrence',
    'duration',
    'completedAt',
    'updatedAt',
  ];
  const clean: Partial<Task> = {};
  for (const k of allowed) {
    if (patch[k] !== undefined) (clean as Record<string, unknown>)[k] = patch[k];
  }
  return clean;
}
