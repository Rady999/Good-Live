import type { Priority, Task } from './types';

export interface CategoryDef {
  id: string;
  label: string;
  emoji: string;
  color: string; // tailwind bg class for chip
}

export const CATEGORIES: CategoryDef[] = [
  { id: 'work', label: 'عمل', emoji: '💼', color: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300' },
  { id: 'study', label: 'دراسة', emoji: '📚', color: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300' },
  { id: 'personal', label: 'شخصي', emoji: '🙋', color: 'bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300' },
  { id: 'health', label: 'صحة', emoji: '💪', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  { id: 'family', label: 'عائلة', emoji: '👨‍👩‍👧', color: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' },
  { id: 'shopping', label: 'تسوق', emoji: '🛒', color: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  { id: 'finance', label: 'مالية', emoji: '💰', color: 'bg-lime-100 text-lime-700 dark:bg-lime-500/15 dark:text-lime-300' },
  { id: 'social', label: 'تواصل', emoji: '🤝', color: 'bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300' },
  { id: 'home', label: 'منزل', emoji: '🏠', color: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300' },
  { id: 'other', label: 'أخرى', emoji: '✨', color: 'bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300' },
];

export const getCategory = (id: string): CategoryDef =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

export const PRIORITIES: { id: Priority; label: string; emoji: string; color: string }[] = [
  { id: 'high', label: 'عالية', emoji: '🔴', color: 'text-rose-600 dark:text-rose-400' },
  { id: 'medium', label: 'متوسطة', emoji: '🟠', color: 'text-amber-600 dark:text-amber-400' },
  { id: 'low', label: 'منخفضة', emoji: '🟢', color: 'text-emerald-600 dark:text-emerald-400' },
];

export const getPriority = (p: Priority) => PRIORITIES.find((x) => x.id === p) ?? PRIORITIES[1];

export const RECURRENCE_LABELS: Record<string, string> = {
  none: 'مرة واحدة',
  daily: 'يوميًا',
  weekly: 'أسبوعيًا',
  monthly: 'شهريًا',
};

export const GOAL_COLORS = [
  { id: 'violet', hex: '#8b5cf6' },
  { id: 'blue', hex: '#3b82f6' },
  { id: 'emerald', hex: '#10b981' },
  { id: 'amber', hex: '#f59e0b' },
  { id: 'rose', hex: '#f43f5e' },
  { id: 'cyan', hex: '#06b6d4' },
];

export const GOAL_ICONS = ['🎯', '🏆', '🚀', '📈', '🌱', '💎', '🔥', '⭐'];

export const MIN_YEAR = 2024;
export const MAX_YEAR = 2032;

export function taskKey(task: Pick<Task, 'day' | 'month' | 'year'>): string {
  return `${task.year}-${String(task.month).padStart(2, '0')}-${String(task.day).padStart(2, '0')}`;
}

export function todayKey(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
}

export function keyToDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatArabicDate(date: Date, opts: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...opts,
  }).format(date);
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit' }).format(date);
}

export const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const ARABIC_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function todayParts(): { day: number; month: number; year: number } {
  const n = new Date();
  return { day: n.getDate(), month: n.getMonth() + 1, year: n.getFullYear() };
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  );
}

export function isToday(task: Pick<Task, 'day' | 'month' | 'year'>): boolean {
  const t = todayParts();
  return task.day === t.day && task.month === t.month && task.year === t.year;
}

export function getProgressColor(percent: number): string {
  if (percent >= 80) return 'bg-emerald-500';
  if (percent >= 50) return 'bg-primary-500';
  if (percent >= 25) return 'bg-amber-500';
  return 'bg-rose-500';
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function monthKeyOf(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}
