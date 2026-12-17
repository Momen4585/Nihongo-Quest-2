import React, { useState } from 'react';
import { Play, Square, Flame, Snowflake } from 'lucide-react';
import { DEFAULT_QUESTS, SKILLS, STORIES, WEEKLY_BOSSES } from '../data/curriculum';
import { KANJI_STUDIO } from '../data/kanji';
import type { AppState, DrillMode, TabId } from '../types';
import {
  computeStats,
  dateKey,
  dayXp,
  getAllWords,
  getDayLog,
  getDueWords,
  weekKey,
} from '../utils/storage';

interface TodayViewProps {
  state: AppState;
  timerTick: number;
  onToggleQuest: (idx: number, checked: boolean) => void;
  onToggleBoss: (checked: boolean) => void;
  onLogMinutes: (skill: string, mins: number) => void;
  onUndoLog: () => void;
  onStartTimer: (skill: string) => void;
  onStopTimer: () => void;
  onDiscardTimer: () => void;
  onGoDrill: (mode: DrillMode) => void;
  onOpenTab: (tab: TabId) => void;
  onOpenModal: (modal: string, payload?: string) => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  state,
  onToggleQuest,
  onToggleBoss,
  onLogMinutes,
  onUndoLog,
  onStartTimer,
  onStopTimer,
  onDiscardTimer,
  onGoDrill,
  onOpenTab,
  onOpenModal,
}) => {
  const [skill, setSkill] = useState<string>('vocab');
  const [mins, setMins] = useState<number>(15);
  const [timerSkill, setTimerSkill] = useState<string>('speak');

  const stats = computeStats(state);
  const td = dateKey();
  const d = getDayLog(state, td);
  const dx = dayXp(d);
  const wk = weekKey();
  const bossIdx = Math.abs(Math.round(Date.parse(wk) / 604800000)) % WEEKLY_BOSSES.length;
  const bossCleared = !!state.boss?.[wk];

  const goalPct = Math.min(1, dx / Math.max(1, state.goal));
  const circ = 2 * Math.PI * 40;
  const offset = circ * (1 - goalPct);

  const dueCount = getDueWords(state).length;
  const weakCount = Object.values(state.miss || {}).filter((v) => v > 0).length;
  const dcDone = state.dc?.[td] != null;
  const unreadStory = STORIES.find((st) => !state.stDone?.[st.id]);

  // Smart Study Coach recommendation
  let coachTitle = 'Daily Pitch & Speaking Practice';
  let coachMsg = 'Test your Japanese pronunciation and pitch accent contour in the Voice & Pitch Lab.';
  let coachActionLabel = 'Open Pitch Lab';
  let coachAction = () => onOpenTab('pitch');

  if (dueCount > 0) {
    coachTitle = 'SRS Reviews Ready';
    coachMsg = `You have ${dueCount} vocabulary card${dueCount > 1 ? 's' : ''} due for spaced-repetition review today.`;
    coachActionLabel = `Review ${dueCount} Due`;
    coachAction = () => onGoDrill('due');
  } else if (!dcDone) {
    coachTitle = "Today's Daily 10 Challenge";
    coachMsg = 'Complete 10 mixed kana & N5–N1 vocabulary questions to extend your Daily Challenge streak.';
    coachActionLabel = 'Start Daily 10';
    coachAction = () => onGoDrill('daily');
  } else if (stats.nk < 46) {
    coachTitle = 'Master Your Hiragana';
    coachMsg = `You have collected ${stats.nk}/46 basic hiragana. Drill kana with live voice audio to auto-collect.`;
    coachActionLabel = 'Drill Hiragana';
    coachAction = () => onGoDrill('kana');
  } else if (unreadStory) {
    coachTitle = 'Graded Reading + Audio';
    coachMsg = `Read and listen to "${unreadStory.title}" (${unreadStory.en}, ${unreadStory.level}) for +15 XP.`;
    coachActionLabel = 'Open Story';
    coachAction = () => onOpenModal('story', unreadStory.id);
  }

  // Last 7 days XP bar chart
  const weekBars = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - (6 - i));
    const k = dateKey(dt);
    const val = state.days[k] ? dayXp(state.days[k]) : 0;
    return {
      label: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()],
      val,
      isToday: i === 6,
    };
  });
  const maxBar = Math.max(state.goal, 10, ...weekBars.map((b) => b.val));
  const weekTotal = weekBars.reduce((acc, b) => acc + b.val, 0);
  const activeDays = weekBars.filter((b) => b.val > 0).length;

  // JLPT N5-N1 vocabulary mastery snapshot
  const allWords = getAllWords(state);
  const jlptSummary = (['N5', 'N4', 'N3', 'N2', 'N1'] as const).map((lvl) => {
    const total = allWords.filter((w) => w.level === lvl).length;
    const studied = allWords.filter((w) => w.level === lvl && state.sr?.[w.kanji]).length;
    return { lvl, total, studied };
  });

  const timerSecs = state.tm ? Math.max(0, Math.floor((Date.now() - state.tm.t0) / 1000)) : 0;
  const timerSkillLabel = state.tm ? SKILLS.find((x) => x[0] === state.tm?.sk)?.[1] || '' : '';

  return (
    <div className="space-y-4">
      {stats.cur > 0 && dx === 0 && (
        <div className="bg-[var(--accent-soft)] border border-[var(--accent)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-bold text-[var(--ink)] flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[var(--accent)]" /> {stats.cur}-day streak on the line
            </div>
            <div className="text-xs text-[var(--ink-2)]">Earn any XP today to keep your streak alive.</div>
          </div>
          <button
            type="button"
            onClick={() => onGoDrill(dueCount ? 'due' : 'kana')}
            className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Quick Drill
          </button>
        </div>
      )}

      {/* Smart Study Coach */}
      <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="text-xs font-semibold text-[var(--indigo)]">Recommended Next Step</div>
          <h2 className="text-lg font-bold text-[var(--ink)]">{coachTitle}</h2>
          <p className="text-sm text-[var(--ink-2)]">{coachMsg}</p>
        </div>
        <button
          type="button"
          onClick={coachAction}
          className="px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] text-sm font-semibold whitespace-nowrap shrink-0"
        >
          {coachActionLabel}
        </button>
      </section>

      {/* Primary Row: Daily Goal & Quick Launch */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-bold text-base text-[var(--ink)]">Daily Goal</h3>
            <span className={`text-xs font-semibold tabular ${dx >= state.goal ? 'text-[var(--ok)]' : 'text-[var(--mute)]'}`}>
              {dx >= state.goal ? '✓ Goal met' : `${Math.max(0, state.goal - dx)} XP left`}
            </span>
          </div>

          <div className="flex items-center gap-5">
            <div className="relative w-24 h-24 shrink-0">
              <svg viewBox="0 0 96 96" className="w-24 h-24 -rotate-90" aria-hidden="true">
                <defs>
                  <linearGradient id="nqRingGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" />
                    <stop offset="100%" stopColor="var(--gold)" />
                  </linearGradient>
                </defs>
                <circle cx="48" cy="48" r="40" fill="none" stroke="var(--bar)" strokeWidth="9" />
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  fill="none"
                  stroke="url(#nqRingGrad)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circ.toFixed(1)}
                  strokeDashoffset={offset.toFixed(1)}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
                <span className="text-lg font-bold tabular text-[var(--ink)]">{dx}</span>
                <span className="text-[11px] text-[var(--mute)] tabular">/ {state.goal} XP</span>
              </div>
            </div>
            <div className="text-sm text-[var(--ink-2)]">
              <div className="font-semibold text-[var(--ink)] mb-1">
                {dx >= state.goal ? 'Daily target cleared!' : 'Build daily momentum'}
              </div>
              <p className="text-xs text-[var(--mute)]">
                Complete quests, drill N5–N1 material, or master pitch accents to fill your ring.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4">
            <div className="bg-[var(--surf-soft)] border border-[var(--line)] rounded-xl py-2 px-2 text-center">
              <div className="text-base font-bold tabular">{stats.xp}</div>
              <div className="text-[11px] text-[var(--mute)]">Total XP</div>
            </div>
            <div className="bg-[var(--surf-soft)] border border-[var(--line)] rounded-xl py-2 px-2 text-center">
              <div className="text-base font-bold tabular flex items-center justify-center gap-1">
                <Flame className="w-3.5 h-3.5 text-[var(--accent)]" />
                {stats.cur}
              </div>
              <div className="text-[11px] text-[var(--mute)]">Best {stats.best}</div>
            </div>
            <div className="bg-[var(--surf-soft)] border border-[var(--line)] rounded-xl py-2 px-2 text-center">
              <div className="text-base font-bold tabular flex items-center justify-center gap-1">
                <Snowflake className="w-3.5 h-3.5 text-[var(--indigo)]" />
                {stats.freeze ? 1 : 0}
              </div>
              <div className="text-[11px] text-[var(--mute)]">Freeze left</div>
            </div>
          </div>
        </section>

        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 flex flex-col justify-between gap-3">
          <h3 className="font-bold text-base text-[var(--ink)]">Quick Launch</h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenTab('pitch')}
              className="px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              🎙️ Voice & Pitch Lab
            </button>
            <button
              type="button"
              onClick={() => onGoDrill('daily')}
              className="px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold hover:border-[var(--accent)] whitespace-nowrap shrink-0"
            >
              📅 Daily 10 {dcDone ? `(${state.dc[td]}/10)` : ''}
            </button>
            {dueCount > 0 && (
              <button
                type="button"
                onClick={() => onGoDrill('due')}
                className="px-3 py-2 rounded-xl bg-[var(--indigo-soft)] text-[var(--indigo)] text-xs font-semibold whitespace-nowrap shrink-0"
              >
                🧠 {dueCount} Due
              </button>
            )}
            {weakCount > 0 && (
              <button
                type="button"
                onClick={() => onGoDrill('weak')}
                className="px-3 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold whitespace-nowrap shrink-0"
              >
                🎯 {weakCount} Weak
              </button>
            )}
            <button
              type="button"
              onClick={() => onGoDrill('listen')}
              className="px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold hover:border-[var(--accent)] whitespace-nowrap shrink-0"
            >
              🎧 Listen
            </button>
            <button
              type="button"
              onClick={() => onGoDrill('conj')}
              className="px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold hover:border-[var(--accent)] whitespace-nowrap shrink-0"
            >
              ⚙️ Conjugate
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('stories')}
              className="px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold hover:border-[var(--accent)] whitespace-nowrap shrink-0"
            >
              📖 Stories
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('kanjiStudio')}
              className="px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold hover:border-[var(--accent)] whitespace-nowrap shrink-0"
            >
              漢 Kanji Studio
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('mockExam')}
              className="px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold hover:border-[var(--accent)] whitespace-nowrap shrink-0"
            >
              🎓 JLPT Exam
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('pad', '日')}
              className="px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold hover:border-[var(--accent)] whitespace-nowrap shrink-0"
            >
              ✍️ Draw
            </button>
          </div>

          <div className="bg-[var(--surf-soft)] border border-[var(--line)] rounded-xl p-3">
            <div className="text-xs font-semibold text-[var(--ink-2)] mb-1.5">
              JLPT N5–N1 Vocabulary Coverage
            </div>
            <div className="grid grid-cols-5 gap-2 text-center">
              {jlptSummary.map((j) => (
                <div key={j.lvl}>
                  <div className="text-xs font-bold text-[var(--ink)]">{j.lvl}</div>
                  <div className="text-[11px] text-[var(--mute)] tabular">
                    {j.studied}/{j.total}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Quests & Weekly Boss */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-base text-[var(--ink)]">Today’s Quests</h3>
            <span className="text-xs font-semibold text-[var(--mute)] tabular">
              {d.q.filter(Boolean).length}/3 completed
            </span>
          </div>
          <div className="divide-y divide-[var(--line)]">
            {DEFAULT_QUESTS.map((q, i) => {
              const customQ = state.qn?.[i];
              const title = customQ?.[0] || q[0];
              const sub = customQ?.[0] ? customQ?.[1] || '' : q[1];
              const checked = !!d.q[i];
              return (
                <label
                  key={i}
                  className="flex items-start gap-3 py-3 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onToggleQuest(i, e.target.checked)}
                    className="mt-0.5 w-5 h-5 accent-[var(--accent)] cursor-pointer shrink-0"
                  />
                  <div className={`flex-1 min-w-0 ${checked ? 'line-through text-[var(--mute)]' : ''}`}>
                    <div className="font-semibold text-sm">{title}</div>
                    {sub && <div className="text-xs text-[var(--mute)]">{sub}</div>}
                  </div>
                  <span className="text-xs font-bold text-[var(--accent)] tabular shrink-0">
                    +{q[2]} XP
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-base text-[var(--ink)]">Weekly Boss</h3>
              <span className={`text-xs font-semibold ${bossCleared ? 'text-[var(--ok)]' : 'text-[var(--gold)]'}`}>
                {bossCleared ? '✓ Defeated' : '+100 XP'}
              </span>
            </div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={bossCleared}
                onChange={(e) => onToggleBoss(e.target.checked)}
                className="mt-0.5 w-5 h-5 accent-[var(--accent)] cursor-pointer shrink-0"
              />
              <div className={bossCleared ? 'line-through text-[var(--mute)]' : ''}>
                <div className="font-semibold text-sm text-[var(--ink)]">
                  {WEEKLY_BOSSES[bossIdx]}
                </div>
                <div className="text-xs text-[var(--mute)] mt-1">
                  A fresh output challenge unlocks every Monday.
                </div>
              </div>
            </label>
          </div>
          <div className="pt-3 mt-3 border-t border-[var(--line)] text-xs text-[var(--mute)]">
            {stats.nk}/208 kana · {Object.values(state.kanjiMast || {}).filter((v) => v >= 3).length}/{KANJI_STUDIO.length} kanji mastered · {Object.keys(state.pitchMastered || {}).length} pitch words mastered
          </div>
        </section>
      </div>

      {/* 7-Day XP & Study Timer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-base text-[var(--ink)]">Last 7 Days</h3>
            <span className="text-xs text-[var(--mute)] tabular">
              {weekTotal} XP · {activeDays}/7 active
            </span>
          </div>
          <div className="flex items-end gap-2 h-24 pt-4">
            {weekBars.map((b, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                <span className="text-[10px] text-[var(--mute)] tabular">{b.val || ''}</span>
                <div
                  className={`w-full max-w-8 rounded-t-md transition-all ${
                    b.val >= state.goal ? 'bg-[var(--accent)]' : 'bg-[var(--accent)] opacity-40'
                  } ${b.isToday ? 'ring-2 ring-[var(--ink)]' : ''}`}
                  style={{ height: `${Math.max(3, Math.round((b.val / maxBar) * 60))}px` }}
                  title={`${b.label}: ${b.val} XP`}
                />
                <span className="text-[11px] text-[var(--mute)]">{b.label[0]}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-base text-[var(--ink)]">Study Timer & Session Log</h3>
          {state.tm ? (
            <div className="p-3 rounded-xl bg-[var(--accent-soft)] flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] animate-pulse" />
                <span className="mono text-lg font-bold">
                  {Math.floor(timerSecs / 60)}:{String(timerSecs % 60).padStart(2, '0')}
                </span>
                <span className="text-xs text-[var(--ink-2)]">{timerSkillLabel}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onStopTimer}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Square className="w-3 h-3" /> Stop & Log
                </button>
                <button
                  type="button"
                  onClick={onDiscardTimer}
                  className="px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surf)] text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Discard
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Skill to time"
                value={timerSkill}
                onChange={(e) => setTimerSkill(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-medium"
              >
                {SKILLS.map((k) => (
                  <option key={k[0]} value={k[0]}>
                    {k[1]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onStartTimer(timerSkill)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" /> Start Timer
              </button>
            </div>
          )}

          <div className="pt-3 border-t border-[var(--line)] space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Skill to log"
                value={skill}
                onChange={(e) => setSkill(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-medium"
              >
                {SKILLS.map((k) => (
                  <option key={k[0]} value={k[0]}>
                    {k[1]}
                    {k[2] > 1 ? ' (×2 XP)' : ''}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={600}
                value={mins}
                onChange={(e) => setMins(Number(e.target.value) || 1)}
                aria-label="Study minutes"
                className="w-20 px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs tabular"
              />
              <span className="text-xs text-[var(--mute)]">min</span>
              <button
                type="button"
                onClick={() => onLogMinutes(skill, mins)}
                className="px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Log
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--mute)]">
              <div className="flex gap-1.5">
                {[10, 15, 30, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMins(m)}
                    className="px-2 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] hover:border-[var(--accent)]"
                  >
                    +{m}m
                  </button>
                ))}
              </div>
              {d.lg && d.lg.length > 0 && (
                <button type="button" onClick={onUndoLog} className="underline hover:text-[var(--ink)]">
                  Undo last ({d.lg[d.lg.length - 1][1]}m)
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
