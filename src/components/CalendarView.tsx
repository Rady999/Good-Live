import { useMemo, useState } from 'react';
import { ChevronLeft, Plus } from 'lucide-react';
import type { Goal, Task } from '../lib/types';
import { formatArabicDate, keyToDate, todayKey } from '../lib/constants';
import Calendar from './Calendar';
import TaskCard from './TaskCard';
import { EmptyState, ProgressBar, toast } from './ui';
import { store } from '../lib/store';

export default function CalendarView({
  tasks,
  goals,
  onOpenTaskForm,
  onOpenDay,
}: {
  tasks: Task[];
  goals: Goal[];
  onOpenTaskForm: (task?: Task, dateKey?: string) => void;
  onOpenDay: (dateKey: string) => void;
}): React.JSX.Element {
  const [selected, setSelected] = useState(todayKey());
  const parts = useMemo(() => {
    const [y, m, d] = selected.split('-').map(Number);
    return { day: d, month: m, year: y };
  }, [selected]);

  const dayTasks = useMemo(
    () =>
      tasks
        .filter((x) => x.day === parts.day && x.month === parts.month && x.year === parts.year)
        .sort((a, b) => Number(a.completed) - Number(b.completed)),
    [tasks, parts],
  );

  const done = dayTasks.filter((x) => x.completed).length;
  const pct = dayTasks.length ? Math.round((done / dayTasks.length) * 100) : 0;

  return (
    <div className="anim-fade-up space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100">التقويم الشهري</h1>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            تصفح المهام عبر الأيام واضغط على أي يوم لتفاصيله
          </p>
        </div>
        <button className="btn-primary" onClick={() => onOpenTaskForm(undefined, selected)}>
          <Plus className="h-4 w-4" /> إضافة مهمة
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Calendar selectedKey={selected} tasks={tasks} onSelect={setSelected} onQuickAdd={(key) => onOpenTaskForm(undefined, key)} />
        </div>

        <div className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">
              {formatArabicDate(keyToDate(selected))}
            </h2>
            <button
              onClick={() => onOpenDay(selected)}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary-600 transition hover:text-primary-700 dark:text-primary-300"
            >
              عرض اليوم <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="card p-4">
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
              <span className="text-slate-500 dark:text-slate-400">إنجاز اليوم</span>
              <span className="text-primary-600 dark:text-primary-300">{done}/{dayTasks.length} ({pct}%)</span>
            </div>
            <ProgressBar percent={pct} />
          </div>

          {dayTasks.length === 0 ? (
            <EmptyState
              emoji="📅"
              title="يوم فارغ"
              subtitle="لم تُجدول مهام في هذا اليوم."
              action={
                <button className="btn-primary" onClick={() => onOpenTaskForm(undefined, selected)}>
                  <Plus className="h-4 w-4" /> إضافة مهمة
                </button>
              }
            />
          ) : (
            <div className="space-y-2">
              {dayTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  goal={goals.find((g) => g.id === task.goalId)}
                  onToggle={(x, c) => store.toggleTask(x, c).catch((e) => toast('error', e.message))}
                  onEdit={(x) => onOpenTaskForm(x, selected)}
                  onDelete={(x) => store.deleteTask(x.id).catch((e) => toast('error', e.message))}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
