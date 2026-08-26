import { useMemo, useState } from 'react';
import { Plus, Target, Trophy } from 'lucide-react';
import type { Goal, Task } from '../lib/types';
import { EmptyState, toast } from './ui';
import GoalCard from './GoalCard';
import { store } from '../lib/store';

export default function GoalsView({
  goals,
  tasks,
  onOpenGoalForm,
}: {
  goals: Goal[];
  tasks: Task[];
  onOpenGoalForm: (goal?: Goal) => void;
}): React.JSX.Element {
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');

  const filtered = useMemo(() => {
    if (filter === 'active') return goals.filter((g) => !g.completed);
    if (filter === 'done') return goals.filter((g) => g.completed);
    return goals;
  }, [goals, filter]);

  function toggleGoal(goal: Goal, completed: boolean): void {
    store.updateGoal(goal.id, { completed }).catch((e) => toast('error', e.message));
  }

  return (
    <div className="anim-fade-up space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black text-slate-800 dark:text-slate-100">
            <Target className="h-6 w-6 text-primary-500" /> أهدافي
          </h1>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            {goals.filter((g) => !g.completed).length} أهداف نشطة • {goals.filter((g) => g.completed).length} مكتملة
          </p>
        </div>
        <button className="btn-primary" onClick={() => onOpenGoalForm()}>
          <Plus className="h-4 w-4" /> هدف جديد
        </button>
      </div>

      <div className="flex gap-1.5">
        {(
          [
            ['all', 'الكل'],
            ['active', 'نشطة'],
            ['done', 'مكتملة'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`chip ${filter === id ? 'bg-primary-600 text-white' : 'bg-surface-100 text-slate-500 hover:bg-surface-200 dark:bg-white/8 dark:text-slate-400 dark:hover:bg-white/12'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          emoji="🎯"
          title={goals.length === 0 ? 'لا توجد أهداف بعد' : 'لا توجد نتائج'}
          subtitle="حدد هدفًا واضحًا واربط به المهام اليومية لتحقيقه خطوة بخطوة."
          action={
            <button className="btn-primary" onClick={() => onOpenGoalForm()}>
              <Plus className="h-4 w-4" /> إضافة هدف
            </button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              tasks={tasks}
              onToggle={toggleGoal}
              onEdit={(g) => onOpenGoalForm(g)}
              onDelete={(g) =>
                store.deleteGoal(g.id).then(
                  () => toast('success', 'تم حذف الهدف وفك ارتباط مهامه'),
                  (e) => toast('error', e.message),
                )
              }
            />
          ))}
        </div>
      )}

      {filtered.some((g) => g.completed) && (
        <div className="card flex items-center gap-3 border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/10">
          <Trophy className="h-6 w-6 text-emerald-500" />
          <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
            رائع! {goals.filter((g) => g.completed).length} أهداف محققة — استمر في التقدم! 🏆
          </p>
        </div>
      )}
    </div>
  );
}
