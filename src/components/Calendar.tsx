import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { Task } from '../lib/types';
import { ARABIC_DAYS, ARABIC_MONTHS, daysInMonth, keyToDate, taskKey, todayKey } from '../lib/constants';

const WEEKDAY_ORDER = [6, 0, 1, 2, 3, 4, 5]; // السبت أولًا (ar-EG)

export default function Calendar({
  selectedKey,
  tasks,
  onSelect,
  onQuickAdd,
}: {
  selectedKey: string;
  tasks: Task[];
  onSelect: (key: string) => void;
  onQuickAdd: (key: string) => void;
}): React.JSX.Element {
  const now = keyToDate(selectedKey);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1);

  const markers = useMemo(() => {
    const map = new Map<string, { total: number; done: number }>();
    for (const t of tasks) {
      const key = taskKey(t);
      const cur = map.get(key) ?? { total: 0, done: 0 };
      cur.total += 1;
      if (t.completed) cur.done += 1;
      map.set(key, cur);
    }
    return map;
  }, [tasks]);

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth - 1, 1);
    const offset = WEEKDAY_ORDER.indexOf(first.getDay());
    const count = daysInMonth(viewYear, viewMonth);
    const out: (number | null)[] = [];
    for (let i = 0; i < offset; i++) out.push(null);
    for (let d = 1; d <= count; d++) out.push(d);
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [viewYear, viewMonth]);

  const today = todayKey();

  function prevMonth(): void {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else setViewMonth((m) => m - 1);
  }
  function nextMonth(): void {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else setViewMonth((m) => m + 1);
  }

  return (
    <div className="card p-4">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <button className="focus-ring rounded-lg p-1.5 text-slate-500 transition hover:bg-surface-100 dark:text-slate-400 dark:hover:bg-white/10" onClick={prevMonth} aria-label="الشهر السابق">
          <ChevronRight className="h-5 w-5" />
        </button>
        <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100">
          {ARABIC_MONTHS[viewMonth - 1]} {viewYear}
        </h3>
        <button className="focus-ring rounded-lg p-1.5 text-slate-500 transition hover:bg-surface-100 dark:text-slate-400 dark:hover:bg-white/10" onClick={nextMonth} aria-label="الشهر التالي">
          <ChevronLeft className="h-5 w-5" />
        </button>
      </div>

      {/* Weekday header */}
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAY_ORDER.map((d) => (
          <div key={d} className="py-1 text-center text-[11px] font-extrabold text-slate-400 dark:text-slate-500">
            {ARABIC_DAYS[d]}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (d === null) return <div key={`e-${i}`} />;
          const key = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const marker = markers.get(key);
          const isSelected = key === selectedKey;
          const isToday = key === today;
          const full = marker ? marker.done / marker.total : null;
          return (
            <div key={key} className="relative">
              <button
                onClick={() => onSelect(key)}
                className={`focus-ring relative flex aspect-square w-full flex-col items-center justify-center rounded-xl text-sm font-bold transition ${
                  isSelected
                    ? 'bg-primary-600 text-white shadow-md'
                    : isToday
                      ? 'bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-200'
                      : 'text-slate-600 hover:bg-surface-100 dark:text-slate-300 dark:hover:bg-white/8'
                }`}
              >
                <span>{d}</span>
                {marker && (
                  <span className="absolute bottom-1 flex gap-0.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : full !== null && full === 1 ? 'bg-emerald-500' : full !== null && full >= 0.5 ? 'bg-primary-400' : 'bg-amber-400'}`}
                    />
                    {marker.total > 1 && <span className="h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />}
                  </span>
                )}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickAdd(key);
                }}
                aria-label={`إضافة مهمة ليوم ${d}`}
                className="absolute -top-1 -left-1 hidden h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow transition hover:bg-emerald-600 sm:flex"
              >
                <Plus className="h-3 w-3" strokeWidth={3} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
