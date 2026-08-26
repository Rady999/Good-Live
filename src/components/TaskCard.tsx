import { useState } from 'react';
import { CalendarDays, Check, Clock, Pencil, Repeat, Target, Trash2 } from 'lucide-react';
import type { Goal, Task } from '../lib/types';
import { getCategory, getPriority, RECURRENCE_LABELS } from '../lib/constants';
import { ConfirmDialog } from './ui';
import { formatTime } from '../lib/constants';

export default function TaskCard({
  task,
  goal,
  showDate = false,
  onToggle,
  onEdit,
  onDelete,
}: {
  task: Task;
  goal?: Goal | null;
  showDate?: boolean;
  onToggle: (task: Task, completed: boolean) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}): React.JSX.Element {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const cat = getCategory(task.category);
  const prio = getPriority(task.priority);

  return (
    <>
      <div
        className={`group card flex items-start gap-3 p-3.5 transition hover:shadow-md sm:p-4 ${
          task.completed ? 'opacity-70' : ''
        }`}
      >
        {/* Toggle */}
        <button
          onClick={() => onToggle(task, !task.completed)}
          aria-label={task.completed ? 'تحديد كمهمة غير منجزة' : 'تحديد كمهمة منجزة'}
          className={`focus-ring mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
            task.completed
              ? 'border-emerald-500 bg-emerald-500 text-white'
              : 'border-slate-300 text-transparent hover:border-primary-500 hover:text-primary-300 dark:border-slate-600'
          }`}
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3.5} />
        </button>

        {/* Body */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p
              className={`text-sm font-bold leading-6 break-words sm:text-[15px] ${
                task.completed ? 'text-slate-400 line-through dark:text-slate-500' : 'text-slate-800 dark:text-slate-100'
              }`}
            >
              {task.title}
            </p>
            {/* Actions */}
            <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
              <button
                onClick={() => onEdit(task)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-surface-100 hover:text-primary-600 dark:hover:bg-white/10 dark:hover:text-primary-300"
                aria-label="تعديل"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                onClick={() => setConfirmOpen(true)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                aria-label="حذف"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Meta chips */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${cat.color}`}>
              {cat.emoji} {cat.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-100 px-2 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-white/8 dark:text-slate-400">
              {prio.emoji} {prio.label}
            </span>
            {task.duration ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-100 px-2 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-white/8 dark:text-slate-400">
                <Clock className="h-3 w-3" />
                {task.duration} د
              </span>
            ) : null}
            {task.recurrence && task.recurrence !== 'none' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-600 dark:bg-primary-500/15 dark:text-primary-300">
                <Repeat className="h-3 w-3" />
                {RECURRENCE_LABELS[task.recurrence]}
              </span>
            ) : null}
            {showDate ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-100 px-2 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-white/8 dark:text-slate-400">
                <CalendarDays className="h-3 w-3" />
                {task.day}/{task.month}/{task.year}
              </span>
            ) : null}
            {goal ? (
              <span
                className="inline-flex max-w-[160px] items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold text-white"
                style={{ backgroundColor: goal.color }}
              >
                <Target className="h-3 w-3 shrink-0" />
                <span className="truncate">{goal.title}</span>
              </span>
            ) : null}
            {task.completed && task.completedAt ? (
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                أُنجزت {formatTime(new Date(task.completedAt))}
              </span>
            ) : null}
          </div>

          {task.description ? (
            <p className="mt-1.5 text-xs leading-6 text-slate-500 break-words dark:text-slate-400">{task.description}</p>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="حذف المهمة"
        message={`هل أنت متأكد من حذف «${task.title}»؟ لا يمكن التراجع عن هذا الإجراء.`}
        onConfirm={() => {
          setConfirmOpen(false);
          onDelete(task);
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
