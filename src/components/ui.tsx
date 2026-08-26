import { useSyncExternalStore } from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from 'lucide-react';

/* ------------------------------ Toasts ------------------------------ */
export type ToastType = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  type: ToastType;
  msg: string;
}
let toastItems: ToastItem[] = [];
const toastListeners = new Set<() => void>();
let toastId = 0;

function emitToasts(): void {
  toastListeners.forEach((l) => l());
}

export function toast(type: ToastType, msg: string): void {
  const id = ++toastId;
  toastItems = [...toastItems, { id, type, msg }];
  emitToasts();
  setTimeout(() => {
    toastItems = toastItems.filter((t) => t.id !== id);
    emitToasts();
  }, 4000);
}

export function Toasts(): React.JSX.Element {
  const items = useSyncExternalStore(
    (cb) => {
      toastListeners.add(cb);
      return () => toastListeners.delete(cb);
    },
    () => toastItems,
    () => [],
  );

  const icons = {
    success: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />,
    error: <AlertTriangle className="h-5 w-5 shrink-0 text-rose-500" />,
    info: <Info className="h-5 w-5 shrink-0 text-sky-500" />,
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4">
      {items.map((t) => (
        <div
          key={t.id}
          className="anim-pop-in pointer-events-auto flex max-w-md items-start gap-2.5 rounded-xl border border-surface-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-lg dark:border-white/10 dark:bg-night-800 dark:text-slate-100"
        >
          {icons[t.type]}
          <span className="flex-1 leading-6">{t.msg}</span>
          <button
            className="rounded p-0.5 text-slate-400 transition hover:bg-surface-100 hover:text-slate-600 dark:hover:bg-white/10"
            onClick={() => {
              toastItems = toastItems.filter((x) => x.id !== t.id);
              emitToasts();
            }}
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------ Modal ------------------------------ */
export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}): React.JSX.Element | null {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-night-950/55 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`anim-pop-in relative z-10 max-h-[92vh] w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl dark:bg-night-850 dark:border dark:border-white/10`}
        role="dialog"
        aria-modal="true"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{title}</h2>
          <button
            onClick={onClose}
            className="focus-ring rounded-lg p-1.5 text-slate-400 transition hover:bg-surface-100 hover:text-slate-600 dark:hover:bg-white/10"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* --------------------------- Confirm dialog --------------------------- */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'حذف',
  onConfirm,
  onCancel,
  danger = true,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}): React.JSX.Element | null {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <p className="text-sm leading-7 text-slate-600 dark:text-slate-300">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onCancel}>
          إلغاء
        </button>
        <button
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-sm transition focus:outline-none focus-visible:ring-2 disabled:opacity-50 ${
            danger
              ? 'bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-500/60'
              : 'bg-primary-600 hover:bg-primary-700 focus-visible:ring-primary-500/60'
          }`}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

/* --------------------------- Progress bar --------------------------- */
export function ProgressBar({
  percent,
  className = '',
  barClass,
}: {
  percent: number;
  className?: string;
  barClass?: string;
}): React.JSX.Element {
  const p = Math.min(100, Math.max(0, percent));
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-surface-200 dark:bg-white/10 ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ${barClass ?? getBarColor(p)}`}
        style={{ width: `${p}%` }}
      />
    </div>
  );
}

export function getBarColor(p: number): string {
  if (p >= 80) return 'bg-emerald-500';
  if (p >= 50) return 'bg-primary-500';
  if (p >= 25) return 'bg-amber-500';
  return 'bg-rose-500';
}

/* --------------------------- Spinner / empty --------------------------- */
export function Spinner({ label }: { label?: string }): React.JSX.Element {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm font-bold text-slate-500 dark:text-slate-400">
      <Loader2 className="h-5 w-5 animate-spin text-primary-500" />
      {label ?? 'جاري التحميل...'}
    </div>
  );
}

export function EmptyState({
  emoji,
  title,
  subtitle,
  action,
}: {
  emoji: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-surface-300 bg-surface-50/60 px-6 py-12 text-center dark:border-white/10 dark:bg-white/[0.03]">
      <div className="mb-3 text-5xl">{emoji}</div>
      <h3 className="text-base font-extrabold text-slate-700 dark:text-slate-200">{title}</h3>
      {subtitle && <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">{subtitle}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ------------------------------ Field ------------------------------ */
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}): React.JSX.Element {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-bold text-slate-600 dark:text-slate-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400 dark:text-slate-500">{hint}</span>}
    </label>
  );
}
