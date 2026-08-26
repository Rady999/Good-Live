import { Menu, Moon, Plus, Sun } from 'lucide-react';
import type { ThemePref } from './SettingsView';

export default function TopBar({
  onMenu,
  onQuickAdd,
  theme,
  onToggleTheme,
}: {
  onMenu: () => void;
  onQuickAdd: () => void;
  theme: ThemePref;
  onToggleTheme: () => void;
}): React.JSX.Element {
  const isDark = theme === 'dark';
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-surface-200 bg-white/80 px-4 py-3 backdrop-blur-md lg:hidden dark:border-white/8 dark:bg-night-900/80">
      <div className="flex items-center gap-2">
        <button className="rounded-lg p-1.5 text-slate-600 transition hover:bg-surface-100 dark:text-slate-300 dark:hover:bg-white/10" onClick={onMenu} aria-label="القائمة">
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-sm shadow-sm">
          📋
        </div>
        <span className="text-sm font-black text-slate-800 dark:text-slate-100">نظّم حياتي</span>
      </div>
      <div className="flex items-center gap-1">
        <button className="rounded-lg p-2 text-slate-500 transition hover:bg-surface-100 dark:text-slate-400 dark:hover:bg-white/10" onClick={onToggleTheme} aria-label="تبديل المظهر">
          {isDark ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
        </button>
        <button className="btn-primary !px-3 !py-2" onClick={onQuickAdd} aria-label="إضافة مهمة">
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
