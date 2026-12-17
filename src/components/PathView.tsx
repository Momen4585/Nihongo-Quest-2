import React, { useMemo, useState } from 'react';
import { LEVELS, SKILLS, SKILL_RANKS, STORIES } from '../data/curriculum';
import { KANJI_PACKS, KANJI_STUDIO } from '../data/kanji';
import { PITCH } from '../data/vocabulary';
import type { AppState, JlptFilter, TabId } from '../types';
import { speakJapanese } from '../utils/audio';
import { computeStats, dateKey, getFilteredWords, levelIndex, packMasteredCount } from '../utils/storage';
import { PitchAccentBadge } from './PitchAccentBadge';

interface PathViewProps {
  state: AppState;
  onToggleTest: (idx: number, checked: boolean) => void;
  onOpenModal: (modal: string, payload?: string) => void;
  onOpenTab: (tab: TabId) => void;
  onDrillKanji: () => void;
  onDeleteCustomWord: (kanji: string) => void;
}

export const PathView: React.FC<PathViewProps> = ({
  state,
  onToggleTest,
  onOpenModal,
  onOpenTab,
  onDrillKanji,
  onDeleteCustomWord,
}) => {
  const [jlpt, setJlpt] = useState<JlptFilter>('all');
  const [libFilter, setLibFilter] = useState<'all' | 'due' | 'learn' | 'strong' | 'master' | 'new' | 'custom'>('all');
  const [query, setQuery] = useState('');

  const stats = computeStats(state);
  const currentLvlIdx = levelIndex(stats.xp, state.tests);
  const kanjiMastered = Object.values(state.kanjiMast || {}).filter((v) => v >= 3).length;
  const soundEnabled = state.snd !== false;
  const todayStr = dateKey();

  const words = useMemo(() => {
    const base = getFilteredWords(state, jlpt);
    const q = query.trim().toLowerCase();
    return base
      .filter((w) => {
        if (q && !w.kanji.includes(q) && !w.reading.includes(q) && !w.meaning.toLowerCase().includes(q)) {
          return false;
        }
        const sr = state.sr?.[w.kanji];
        if (libFilter === 'due') return sr && sr.d <= todayStr;
        if (libFilter === 'learn') return sr && sr.b >= 1 && sr.b <= 2;
        if (libFilter === 'strong') return sr && sr.b >= 3 && sr.b <= 4;
        if (libFilter === 'master') return sr && sr.b >= 5;
        if (libFilter === 'new') return !sr;
        if (libFilter === 'custom') return w.level === 'Custom';
        return true;
      })
      .slice(0, 60);
  }, [state, jlpt, libFilter, query, todayStr]);

  return (
    <div className="space-y-4">
      {/* Primary Studios Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <h2 className="font-bold text-base text-[var(--ink)]">漢 Kanji Studio (N5–N1)</h2>
              <span className="text-xs font-semibold text-[var(--ok)] tabular">
                {kanjiMastered}/{KANJI_STUDIO.length} mastered
              </span>
            </div>
            <p className="text-sm text-[var(--mute)]">
              Explore essential N5 through N1 kanji with On/Kun readings, radicals, visual mnemonics, compound audio, and stroke writing.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenModal('kanjiStudio')}
              className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Open Kanji Studio
            </button>
            <button
              type="button"
              onClick={onDrillKanji}
              className="px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              ⚡ Kanji Quiz
            </button>
          </div>
        </section>

        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <h2 className="font-bold text-base text-[var(--ink)]">🎓 Timed JLPT Mini-Exam</h2>
              <span className="text-xs font-semibold text-[var(--indigo)] tabular">
                {state.mockBest ? `Best ${state.mockBest}%` : 'N5–N1 · 12 Qs'}
              </span>
            </div>
            <p className="text-sm text-[var(--mute)]">
              Challenge yourself at N5, N4, N3, N2, N1, or Mixed across Kanji, Grammar, Listening Audio, and Reading. Score 70%+ to pass (+40 XP).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenModal('mockExam')}
              className="px-4 py-2 rounded-xl bg-[var(--indigo)] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Start Mock Exam
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('pitch')}
              className="px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              🎙️ Voice & Pitch Lab
            </button>
          </div>
        </section>
      </div>

      {/* Shadowing & Counters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-[var(--ink)] mb-1">🗣️ Speaking & Shadowing Studio</h3>
            <p className="text-sm text-[var(--mute)]">
              Practice N5–N1 conversational and formal sentences with normal + 0.6× slow playback, Romaji, and live speech check (+5 XP).
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onOpenModal('shadowing')}
              className="px-4 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Open Shadowing Studio
            </button>
          </div>
        </section>

        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-[var(--ink)] mb-1">🔢 Numbers, Counters & Time Lab</h3>
            <p className="text-sm text-[var(--mute)]">
              Master irregular Japanese counters (〜つ, 〜人, 〜本, 〜枚, 〜匹, 〜時, 〜円) with instant Kanji, Kana, Romaji & voice playback.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onOpenModal('counters')}
              className="px-4 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Open Counters Lab
            </button>
          </div>
        </section>
      </div>

      {/* Graded Reading Stories */}
      <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-base text-[var(--ink)]">Graded Reading Stories (N5–N1)</h3>
          <span className="text-xs font-semibold text-[var(--ok)] tabular">
            {Object.keys(state.stDone || {}).length}/{STORIES.length} read · +15 XP each
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {STORIES.map((st) => {
            const done = !!state.stDone?.[st.id];
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onOpenModal('story', st.id)}
                className="text-left p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] hover:border-[var(--accent)] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="jp font-bold text-sm text-[var(--ink)]" lang="ja">
                    {st.title}
                  </span>
                  <span className={`text-xs font-semibold ${done ? 'text-[var(--ok)]' : 'text-[var(--indigo)]'}`}>
                    {done ? '✓ Done' : st.level}
                  </span>
                </div>
                <div className="text-xs text-[var(--mute)] mt-1">
                  {st.en} · Audio + Furigana
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* JLPT N5-N1 Quest Path */}
      <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-2">
        <h3 className="font-bold text-base text-[var(--ink)] mb-2">JLPT N5 → N1 Mastery Path</h3>
        <div className="divide-y divide-[var(--line)]">
          {LEVELS.map((lvl, idx) => {
            const isCur = idx === currentLvlIdx;
            const cleared = idx < currentLvlIdx;
            return (
              <div
                key={lvl.title}
                className={`flex items-start gap-3 py-3 px-2 rounded-xl ${
                  isCur ? 'bg-[var(--accent-soft)]' : ''
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center jp font-bold text-lg shrink-0 ${
                    isCur
                      ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--surf)]'
                      : 'border-[var(--line)] bg-[var(--surf)] text-[var(--ink)]'
                  }`}
                  lang="ja"
                >
                  {lvl.mark}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="font-bold text-sm text-[var(--ink)]">
                      Lv {idx + 1} · {lvl.title}{' '}
                      <span className="text-xs font-medium text-[var(--mute)]">({lvl.jlpt})</span>
                    </div>
                    <span className={`text-xs font-semibold tabular ${cleared ? 'text-[var(--ok)]' : isCur ? 'text-[var(--accent)]' : 'text-[var(--mute)]'}`}>
                      {cleared ? 'Cleared' : `${lvl.xp} XP`}
                    </span>
                  </div>
                  {idx < LEVELS.length - 1 ? (
                    <label className="flex items-center gap-2 text-xs text-[var(--ink-2)] mt-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!state.tests?.[idx]}
                        onChange={(e) => onToggleTest(idx, e.target.checked)}
                        className="w-4 h-4 accent-[var(--accent)]"
                      />
                      <span>Milestone: {lvl.testDesc} (+50 XP)</span>
                    </label>
                  ) : (
                    <div className="text-xs text-[var(--mute)] mt-1">{lvl.testDesc}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Kanji Packs N5-N1 */}
      <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-[var(--ink)]">Kanji Packs (N5–N1)</h3>
          <span className="text-xs text-[var(--mute)]">Tap any pack to inspect or drill</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {KANJI_PACKS.map((pk, idx) => {
            const mast = packMasteredCount(state, pk[1]);
            const tot = pk[1].length;
            return (
              <button
                key={pk[0]}
                type="button"
                onClick={() => onOpenModal('pack', String(idx))}
                className="text-left p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] hover:border-[var(--accent)] transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-[var(--ink)]">{pk[0]}</span>
                  <span className="text-xs font-semibold text-[var(--indigo)] tabular">
                    {pk[2]} · {mast}/{tot}
                  </span>
                </div>
                <div className="jp text-sm text-[var(--mute)] truncate" lang="ja">
                  {pk[1]}
                </div>
                <div className="h-1.5 bg-[var(--bar)] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${mast === tot ? 'bg-[var(--ok)]' : 'bg-[var(--accent)]'}`}
                    style={{ width: `${(mast / tot) * 100}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Skill Ranks */}
      <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5">
        <h3 className="font-bold text-base text-[var(--ink)] mb-3">Skill Ranks</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SKILLS.map((sk) => {
            const mins = stats.per[sk[0]] || 0;
            let rIdx = 0;
            SKILL_RANKS.forEach((rk, i) => {
              if (mins >= rk[0]) rIdx = i;
            });
            const next = SKILL_RANKS[rIdx + 1];
            const pct = next
              ? Math.min(100, ((mins - SKILL_RANKS[rIdx][0]) / (next[0] - SKILL_RANKS[rIdx][0])) * 100)
              : 100;
            return (
              <div key={sk[0]}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-[var(--ink)]">{sk[1]}</span>
                  <span className="text-[var(--mute)] tabular">
                    {SKILL_RANKS[rIdx][1]} · {mins} min
                  </span>
                </div>
                <div className="h-2 bg-[var(--bar)] rounded-full overflow-hidden">
                  <div className="h-full bg-[var(--accent)] rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Word Library */}
      <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold text-base text-[var(--ink)]">
            Word Library <span className="text-xs font-normal text-[var(--mute)] tabular">({words.length} shown)</span>
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-elev)] gap-0.5">
              {(['all', 'N5', 'N4', 'N3', 'N2', 'N1'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setJlpt(l)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 ${
                    jlpt === l ? 'bg-[var(--surf)] text-[var(--ink)] shadow-sm' : 'text-[var(--mute)]'
                  }`}
                >
                  {l === 'all' ? 'All' : l}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onOpenModal('addWord')}
              className="px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              + Add Word
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('flashcards')}
              className="px-3 py-1.5 rounded-lg bg-[var(--indigo-soft)] text-[var(--indigo)] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              🃏 Study Cards
            </button>
          </div>
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search kanji, kana reading, or English meaning..."
          aria-label="Search word library"
          className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-sm"
        />

        <div className="flex flex-wrap gap-1.5">
          {([
            ['all', 'All'],
            ['due', 'Due'],
            ['learn', 'Box 1–2'],
            ['strong', 'Box 3–4'],
            ['master', 'Mastered (5)'],
            ['new', 'New'],
            ['custom', `My Words (${(state.custom || []).length})`],
          ] as const).map(([fId, fLbl]) => (
            <button
              key={fId}
              type="button"
              onClick={() => setLibFilter(fId)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 ${
                libFilter === fId
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                  : 'bg-[var(--surf-soft)] border-[var(--line)] text-[var(--ink-2)]'
              }`}
            >
              {fLbl}
            </button>
          ))}
        </div>

        <div className="divide-y divide-[var(--line)]">
          {words.map((w) => {
            const sr = state.sr?.[w.kanji];
            const isDue = sr && sr.d <= todayStr;
            const pitchPat = w.pitch ?? PITCH[w.reading];
            return (
              <div key={`${w.kanji}-${w.reading}`} className="py-2.5 flex items-center gap-3">
                <span className="jp text-lg font-bold min-w-[72px]" lang="ja">
                  {w.kanji}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="jp text-sm font-medium text-[var(--ink)]" lang="ja">
                      {w.reading}
                    </span>
                    <PitchAccentBadge reading={w.reading} pattern={pitchPat} compact />
                    <span className="text-xs text-[var(--indigo)] font-semibold">{w.level}</span>
                  </div>
                  <div className="text-xs text-[var(--mute)]">{w.meaning}</div>
                </div>
                <span className={`text-xs font-semibold tabular ${isDue ? 'text-[var(--accent)]' : sr && sr.b >= 5 ? 'text-[var(--ok)]' : 'text-[var(--mute)]'}`}>
                  {isDue ? 'Due' : sr ? `Box ${sr.b}` : 'New'}
                </span>
                <button
                  type="button"
                  onClick={() => speakJapanese(w.reading, { enabled: soundEnabled })}
                  className="px-2 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs"
                  aria-label={`Hear ${w.reading}`}
                >
                  🔊
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal('pad', w.kanji)}
                  className="px-2 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs"
                  aria-label={`Draw ${w.kanji}`}
                >
                  ✍️
                </button>
                {w.level === 'Custom' && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomWord(w.kanji)}
                    className="px-2 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs text-[var(--bad)]"
                    aria-label={`Delete ${w.kanji}`}
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}
          {!words.length && (
            <p className="text-sm text-[var(--mute)] py-4 text-center">No matching words found.</p>
          )}
        </div>
      </section>
    </div>
  );
};
