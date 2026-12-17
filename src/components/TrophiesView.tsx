import React, { useState } from 'react';
import { TROPHIES } from '../data/curriculum';
import type { AppState, TabId } from '../types';
import { computeStats, dateKey, dayXp, getAllWords } from '../utils/storage';

interface TrophiesViewProps {
  state: AppState;
  onClaimReward: () => void;
  onOpenTab: (tab: TabId) => void;
}

export const TrophiesView: React.FC<TrophiesViewProps> = ({
  state,
  onClaimReward,
  onOpenTab,
}) => {
  const [filter, setFilter] = useState<'all' | 'on' | 'off'>('all');
  const stats = computeStats(state);

  // 8-week activity heatmap
  const f0 = new Date();
  f0.setDate(f0.getDate() - 55);
  const padCount = (f0.getDay() + 6) % 7;
  let activeDays = 0;
  const heatCells: { type: 'pad' | 'day'; level: number; isToday?: boolean; title?: string }[] = [];
  for (let p = 0; p < padCount; p++) heatCells.push({ type: 'pad', level: 0 });
  for (let i = 55; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dk = dateKey(d);
    const x = state.days[dk] ? dayXp(state.days[dk]) : 0;
    if (x > 0) activeDays++;
    const lvl = x === 0 ? 0 : x < 20 ? 1 : x < 40 ? 2 : x < 70 ? 3 : 4;
    heatCells.push({ type: 'day', level: lvl, isToday: i === 0, title: `${dk}: ${x} XP` });
  }

  // 7-day SRS forecast
  const forecast = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const dk = dateKey(d);
    const count = Object.values(state.sr || {}).filter((e) => (i === 0 ? e.d <= dk : e.d === dk)).length;
    return { label: i === 0 ? 'Now' : i === 1 ? '+1d' : `+${i}d`, count, isNow: i === 0 };
  });
  const maxForecast = Math.max(5, ...forecast.map((f) => f.count));
  const totalForecast = forecast.reduce((a, f) => a + f.count, 0);

  // SRS Mastery Distribution
  const allWordsCount = getAllWords(state).length;
  const srVals = Object.values(state.sr || {});
  const cMaster = srVals.filter((e) => e.b >= 5).length;
  const cStrong = srVals.filter((e) => e.b >= 3 && e.b <= 4).length;
  const cLearn = srVals.filter((e) => e.b >= 1 && e.b <= 2).length;
  const cNew = Math.max(0, allWordsCount - cMaster - cStrong - cLearn);

  // Rewards vault
  const unclaimed = Math.floor(stats.xp / 500) - (state.claimed || 0);
  const rem = stats.xp % 500;
  const rewardList = state.rewards.filter(Boolean);
  const nextReward = rewardList.length ? rewardList[(state.claimed || 0) % rewardList.length] : 'Treat yourself';

  const unlockedCount = Object.keys(state.bd || {}).length;
  const trophyItems = TROPHIES.map((t, i) => ({ t, i, on: !!state.bd?.[i] })).filter((x) =>
    filter === 'all' ? true : filter === 'on' ? x.on : !x.on
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[var(--ink)]">Last 8 Weeks</h2>
            <span className="text-xs text-[var(--mute)] tabular">{activeDays} active days</span>
          </div>
          <div className="grid grid-rows-7 grid-flow-col gap-1">
            {heatCells.map((c, idx) =>
              c.type === 'pad' ? (
                <i key={idx} className="aspect-square rounded bg-transparent min-w-[10px]" />
              ) : (
                <i
                  key={idx}
                  title={c.title}
                  className={`aspect-square rounded min-w-[10px] ${
                    c.level === 0
                      ? 'bg-[var(--bar)]'
                      : c.level === 1
                      ? 'bg-[var(--accent)] opacity-30'
                      : c.level === 2
                      ? 'bg-[var(--accent)] opacity-55'
                      : c.level === 3
                      ? 'bg-[var(--accent)] opacity-80'
                      : 'bg-[var(--accent)]'
                  } ${c.isToday ? 'ring-2 ring-[var(--ink)]' : ''}`}
                />
              )
            )}
          </div>
          <div className="flex justify-between text-xs text-[var(--mute)]">
            <span>Darker tiles earned more XP</span>
            <span>Today outlined</span>
          </div>
        </section>

        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[var(--ink)]">7-Day SRS Forecast</h2>
            <span className="text-xs text-[var(--indigo)] font-semibold tabular">{totalForecast} reviews</span>
          </div>
          <div className="flex items-end gap-2 h-24 pt-4">
            {forecast.map((f, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                <span className="text-[10px] text-[var(--mute)] tabular">{f.count || ''}</span>
                <div
                  className={`w-full max-w-8 rounded-t-md bg-[var(--indigo)] ${
                    f.isNow ? 'ring-2 ring-[var(--ink)]' : 'opacity-75'
                  }`}
                  style={{ height: `${Math.max(3, Math.round((f.count / maxForecast) * 60))}px` }}
                />
                <span className="text-[11px] text-[var(--mute)]">{f.label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-base text-[var(--ink)]">Mastery Overview</h2>
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[var(--surf-soft)] border border-[var(--line)] rounded-xl py-2.5 px-2 text-center">
              <div className="text-base font-bold tabular">{Math.round(stats.mins / 6) / 10}h</div>
              <div className="text-[11px] text-[var(--mute)]">Time logged</div>
            </div>
            <div className="bg-[var(--surf-soft)] border border-[var(--line)] rounded-xl py-2.5 px-2 text-center">
              <div className="text-base font-bold tabular">
                {state.ta ? Math.round(((state.ca || 0) / state.ta) * 100) : 0}%
              </div>
              <div className="text-[11px] text-[var(--mute)]">Drill accuracy</div>
            </div>
            <div className="bg-[var(--surf-soft)] border border-[var(--line)] rounded-xl py-2.5 px-2 text-center">
              <div className="text-base font-bold tabular">{state.sprint || 0}</div>
              <div className="text-[11px] text-[var(--mute)]">Sprint best</div>
            </div>
          </div>

          <div className="text-xs text-[var(--mute)]">Vocabulary SRS Distribution ({allWordsCount} words)</div>
          <div className="flex h-3 rounded-full overflow-hidden bg-[var(--bar)]">
            <span style={{ width: `${(cMaster / allWordsCount) * 100}%`, background: 'var(--ok)' }} />
            <span style={{ width: `${(cStrong / allWordsCount) * 100}%`, background: 'var(--gold)' }} />
            <span style={{ width: `${(cLearn / allWordsCount) * 100}%`, background: 'var(--accent)' }} />
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-[var(--ink-2)] tabular">
            <span>Mastered: <strong>{cMaster}</strong></span>
            <span>Box 3–4: <strong>{cStrong}</strong></span>
            <span>Box 1–2: <strong>{cLearn}</strong></span>
            <span>New: <strong>{cNew}</strong></span>
          </div>
        </section>

        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-bold text-base text-[var(--ink)]">Rewards Vault</h2>
              <span className="text-xs font-semibold text-[var(--gold)] tabular">{500 - rem} XP to next</span>
            </div>
            <div className="h-2.5 bg-[var(--bar)] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--gold)]"
                style={{ width: `${rem / 5}%` }}
              />
            </div>
            <p className="text-sm text-[var(--ink)] mt-3">
              {unclaimed > 0 ? (
                <>🎉 Unlocked: <strong>{nextReward}</strong></>
              ) : (
                <>Next reward: <strong>{nextReward}</strong></>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={unclaimed <= 0}
              onClick={onClaimReward}
              className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold disabled:opacity-40"
            >
              Claim Reward{unclaimed > 1 ? ` (${unclaimed})` : ''}
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('setup')}
              className="px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold"
            >
              Edit Rewards
            </button>
          </div>
        </section>
      </div>

      {/* Trophies Grid */}
      <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-base text-[var(--ink)]">
            Trophies <span className="text-xs font-semibold text-[var(--accent)] tabular">({unlockedCount}/{TROPHIES.length})</span>
          </h2>
          <div className="inline-flex p-1 rounded-xl bg-[var(--bg-elev)] gap-1">
            {([
              ['all', 'All'],
              ['on', 'Unlocked'],
              ['off', 'Locked'],
            ] as const).map(([fId, lbl]) => (
              <button
                key={fId}
                type="button"
                onClick={() => setFilter(fId)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  filter === fId ? 'bg-[var(--surf)] text-[var(--ink)] shadow-sm' : 'text-[var(--mute)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {trophyItems.map(({ t, i, on }) => (
            <div
              key={i}
              className={`rounded-2xl p-3.5 border ${
                on
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-dashed border-[var(--line-strong)] bg-[var(--surf-soft)]'
              }`}
            >
              <div className={`text-2xl mb-1.5 ${on ? '' : 'grayscale opacity-40'}`}>{t.icon}</div>
              <div className="font-bold text-sm text-[var(--ink)]">{t.title}</div>
              <div className="text-xs text-[var(--mute)] mt-0.5">{t.desc}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
