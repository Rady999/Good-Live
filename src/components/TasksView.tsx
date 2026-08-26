import { useMemo, useState } from 'react';
import { Download, FileUp, Plus, Search, SlidersHorizontal } from 'lucide-react';
import type { Goal, Task } from '../lib/types';
import { ARABIC_MONTHS, CATEGORIES, getCategory, PRIORITIES, todayParts } from '../lib/constants';
import { EmptyState, toast } from './ui';
import TaskCard from './TaskCard';
import { store } from '../lib/store';

export default function TasksView({
  tasks,
  goals,
  onOpenTaskForm,
}: {
  tasks: Task[];
  goals: Goal[];
  onOpenTaskForm: (task?: Task) => void;
}): React.JSX.Element {
  const t = todayParts();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [priority, setPriority] = useState('all');
  const [month, setMonth] = useState<number | 'all'>(t.month);
  const [status, setStatus] = useState<'all' | 'pending' | 'done'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks
      .filter((x) => {
        if (month !== 'all' && (x.month !== month || x.year !== t.year)) return false;
        if (category !== 'all' && x.category !== category) return false;
        if (priority !== 'all' && x.priority !== priority) return false;
        if (status === 'pending' && x.completed) return false;
        if (status === 'done' && !x.completed) return false;
        if (q && !x.title.toLowerCase().includes(q) && !(x.description ?? '').toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const p = { high: 0, medium: 1, low: 2 };
        return p[a.priority] - p[b.priority] || b.year - a.year || b.month - a.month || b.day - a.day;
      });
  }, [tasks, query, category, priority, month, status, t]);

  const doneCount = filtered.filter((x) => x.completed).length;
  const pct = filtered.length ? Math.round((doneCount / filtered.length) * 100) : 0;

  function exportJSON(): void {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tasks-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('success', 'تم تصدير المهام بنجاح ✓');
  }

  function importJSON(file: File): void {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error('bad');
        let count = 0;
        const pending: Promise<void>[] = [];
        for (const item of parsed as Partial<Task>[]) {
          if (!item.title || !item.day || !item.month || !item.year) continue;
          const input = {
            title: String(item.title).slice(0, 200),
            description: item.description ? String(item.description).slice(0, 1000) : undefined,
            day: Number(item.day),
            month: Number(item.month),
            year: Number(item.year),
            category: item.category && CATEGORIES.some((c) => c.id === item.category) ? item.category : 'other',
            priority: item.priority === 'high' || item.priority === 'medium' || item.priority === 'low' ? item.priority : 'medium',
            duration: typeof item.duration === 'number' ? Math.min(1440, Math.max(1, item.duration)) : undefined,
            recurrence: item.recurrence,
            goalId: item.goalId,
            completed: Boolean(item.completed),
            completedAt: typeof item.completedAt === 'string' ? item.completedAt : null,
          };
          pending.push(
            store.addTask(input).then(() => {
              count++;
            }),
          );
        }
        Promise.allSettled(pending).then(() => {
          toast('success', `تم استيراد ${count} مهام ✓`);
        });
      } catch {
        toast('error', 'ملف غير صالح — يجب أن يكون ملف JSON يحتوي على مصفوفة مهام.');
      }
    };
    reader.readAsText(file);
  }

  function toggleTask(task: Task, completed: boolean): void {
    store.toggleTask(task, completed).catch((e) => toast('error', e.message));
  }

  return (
    <div className="anim-fade-up space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100">كل المهام</h1>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            {filtered.length} مهمة • {doneCount} منجزة ({pct}%)
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={exportJSON} title="تصدير">
            <Download className="h-4 w-4" /> تصدير
          </button>
          <label className="btn-ghost cursor-pointer">
            <FileUp className="h-4 w-4" /> استيراد
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importJSON(f);
                e.target.value = '';
              }}
            />
          </label>
          <button className="btn-primary" onClick={() => onOpenTaskForm()}>
            <Plus className="h-4 w-4" /> مهمة جديدة
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card space-y-3 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pr-9"
              placeholder="ابحث في المهام..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
            <SlidersHorizontal className="h-4 w-4" /> تصفية
          </div>
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          <FilterChip active={month === 'all'} onClick={() => setMonth('all')}>
            كل الشهور
          </FilterChip>
          {ARABIC_MONTHS.map((m, i) => (
            <FilterChip key={m} active={month === i + 1} onClick={() => setMonth(i + 1)}>
              {m.slice(0, 6)}
            </FilterChip>
          ))}
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          <FilterChip active={category === 'all'} onClick={() => setCategory('all')}>
            كل التصنيفات
          </FilterChip>
          {CATEGORIES.map((c) => (
            <FilterChip key={c.id} active={category === c.id} onClick={() => setCategory(c.id)}>
              {c.emoji} {c.label}
            </FilterChip>
          ))}
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          <FilterChip active={priority === 'all'} onClick={() => setPriority('all')}>
            كل الأولويات
          </FilterChip>
          {PRIORITIES.map((p) => (
            <FilterChip key={p.id} active={priority === p.id} onClick={() => setPriority(p.id)}>
              {p.emoji} {p.label}
            </FilterChip>
          ))}
          <div className="mx-1 h-6 w-px bg-surface-200 dark:bg-white/10" />
          <FilterChip active={status === 'all'} onClick={() => setStatus('all')}>
            الكل
          </FilterChip>
          <FilterChip active={status === 'pending'} onClick={() => setStatus('pending')}>
            غير منجزة
          </FilterChip>
          <FilterChip active={status === 'done'} onClick={() => setStatus('done')}>
            منجزة
          </FilterChip>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <EmptyState
          emoji="🔍"
          title="لا توجد نتائج مطابقة"
          subtitle="جرّب تغيير التصفية أو أضف مهمة جديدة."
          action={
            <button className="btn-primary" onClick={() => onOpenTaskForm()}>
              <Plus className="h-4 w-4" /> إضافة مهمة
            </button>
          }
        />
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              goal={goals.find((g) => g.id === task.goalId)}
              showDate
              onToggle={toggleTask}
              onEdit={(x) => onOpenTaskForm(x)}
              onDelete={(x) => store.deleteTask(x.id).catch((e) => toast('error', e.message))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <button
      onClick={onClick}
      className={`chip shrink-0 ${
        active ? 'bg-primary-600 text-white shadow-sm' : 'bg-surface-100 text-slate-500 hover:bg-surface-200 dark:bg-white/8 dark:text-slate-400 dark:hover:bg-white/12'
      }`}
    >
      {children}
    </button>
  );
}
