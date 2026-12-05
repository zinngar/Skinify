import React, { useState } from 'react';
import { Flame, Sun } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { dailyTheme } from '../lib/randomSkin';
import { themeLabel } from '../lib/themeLabels';

const KEY = 'skinify.daily';

/** Today's date as "YYYY-MM-DD" in the user's own time zone. */
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const load = (): { last: string; streak: number } => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (v && typeof v.last === 'string' && typeof v.streak === 'number') return v;
  } catch { /* ignore */ }
  return { last: '', streak: 0 };
};

/** The skin of the day (the same for everyone today), with a streak for coming back each day. */
const DailySkin: React.FC = () => {
  const { openDaily } = useSkin();
  const today = dayKey();
  const [state, setState] = useState(load);
  const opened = state.last === today;
  const [y, m, d] = today.split('-').map(Number);
  const yesterday = dayKey(new Date(y, m - 1, d - 1));
  // a streak only counts while it is unbroken
  const streak = opened || state.last === yesterday ? state.streak : 0;

  const open = async () => {
    await openDaily(today);
    if (opened) return;
    const next = { last: today, streak: state.last === yesterday ? state.streak + 1 : 1 };
    setState(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  };

  return (
    <div className="flex items-center gap-2.5 p-2 rounded-lg border border-amber-500/30 bg-gradient-to-r from-amber-500/10 to-transparent">
      <Sun size={18} className="text-amber-400 shrink-0" />
      <div className="min-w-0 leading-tight">
        <div className="text-[11px] font-bold text-zinc-200">Skin of the day</div>
        <div className="text-[10px] text-zinc-400 truncate">
          Today's theme: {themeLabel(dailyTheme(today)).replace(/^Any /, '').toLowerCase()}
          {streak > 0 && <span className="ml-1.5 inline-flex items-center gap-0.5 text-orange-400 font-semibold"><Flame size={10} /> {streak}-day streak</span>}
        </div>
      </div>
      <button onClick={open} className="ml-auto shrink-0 px-2.5 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[11px] font-bold">
        {opened ? 'Open again' : 'Get it'}
      </button>
    </div>
  );
};

export default DailySkin;
