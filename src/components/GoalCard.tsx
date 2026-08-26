import { useState } from 'react';
import { Calendar, Check, ListTodo, Pencil, Trash2 } from 'lucide-react';
import type { Goal, Task } from '../lib/types';
import { ARABIC_MONTHS } from '../lib/constants';
import { ConfirmDialog, ProgressBar } from './ui';

export default function GoalCard({
  goal,
  tasks,
  onToggle,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  tasks: Task[];
  onToggle: (goal: Goal, completed: boolean) => void;
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
}): React.JSX.Element {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const linked = tasks.filter((t) => t.goalId === goal.id);
  const done = linked.filter((t) => t.completed).length;
  const percent = linked.length ? Math.round((done / linked.length) * 100) : 0;

  const targetLabel = goal.targetDate
    ? (() => {
        const d = new Date(goal.targetDate);
        return `${ARABIC_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
      })()
    : null;

  return (
    <>
      <div
        className={`card group p-4 transition hover:shadow-md ${goal.completed ? 'opacity-70' : ''}`}
        style={{ borderTopColor: goal.color, borderTopWidth: 3 }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-3">
            <button
              onClick={() => onToggle(goal, !goal.completed)}
              aria-label={goal.completed ? 'إعادة فتح الهدف' : 'إكمال الهدف'}
              className={`focus-ring mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                goal.completed
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'border-slate-300 text-transparent hover:border-primary-500 hover:text-primary-300 dark:border-slate-600'
              }`}
            >
              <Check className="h-3.5 w-3.5" strokeWidth={3.5} />
            </button>
            <div className="min-w-0">
              <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-slate-800 break-words dark:text-slate-100">
                <span className="text-lg">{goal.icon ?? '🎯'}</span>
                <span className={goal.completed ? 'line-through opacity-70' : ''}>{goal.title}</span>
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <ListTodo className="h-3.5 w-3.5" />
                  {done} من {linked.length} مهام
                </span>
                {targetLabel && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {targetLabel}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
            <button
              onClick={() => onEdit(goal)}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-surface-100 hover:text-primary-600 dark:hover:bg-white/10 dark:hover:text-primary-300"
              aria-label="تعديل الهدف"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              onClick={() => setConfirmOpen(true)}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
              aria-label="حذف الهدف"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {goal.description ? (
          <p className="mt-2 text-xs leading-6 text-slate-500 break-words dark:text-slate-400">{goal.description}</p>
        ) : null}

        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-xs font-bold">
            <span className="text-slate-500 dark:text-slate-400">نسبة التقدم</span>
            <span className="text-primary-600 dark:text-primary-300">{percent}%</span>
          </div>
          <ProgressBar percent={percent} />
        </div>

        {linked.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {linked.slice(0, 3).map((t) => (
              <span
                key={t.id}
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  t.completed
                    ? 'bg-emerald-50 text-emerald-600 line-through dark:bg-emerald-500/10 dark:text-emerald-400'
                    : 'bg-surface-100 text-slate-500 dark:bg-white/8 dark:text-slate-400'
                }`}
              >
                {t.completed ? '✓ ' : ''}
                {t.title.length > 22 ? t.title.slice(0, 22) + '…' : t.title}
              </span>
            ))}
            {linked.length > 3 && (
              <span className="rounded-full bg-surface-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-white/8 dark:text-slate-400">
                +{linked.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="حذف الهدف"
        message={`هل أنت متأكد من حذف «${goal.title}»؟ سيتم فك ارتباط مهامه معه (لن تُحذف المهام).`}
        onConfirm={() => {
          setConfirmOpen(false);
          onDelete(goal);
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
