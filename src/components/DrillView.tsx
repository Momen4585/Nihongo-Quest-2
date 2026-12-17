import React, { useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { KANJI_PACKS, STROKE_COUNTS } from '../data/kanji';
import { EXAMPLES, MNEMONICS, PITCH } from '../data/vocabulary';
import type { AppState, DrillMode, DrillQuestion, JlptFilter } from '../types';
import { speakJapanese } from '../utils/audio';
import { dailyChallengeStreak, dateKey, getDayLog, getDueWords, packMasteredCount } from '../utils/storage';
import { PitchAccentBadge } from './PitchAccentBadge';

interface DrillViewProps {
  state: AppState;
  mode: DrillMode;
  jlpt: JlptFilter;
  question: DrillQuestion;
  picked: string | null;
  combo: number;
  bestCombo: number;
  rightCount: number;
  totalCount: number;
  lastSrs: { prev: number; next: number; days: number | null } | null;
  dailyChallenge: { on: boolean; n: number; s: number } | null;
  sprint: { on: boolean; done: boolean; leftSec: number; score: number } | null;
  typeMode: boolean;
  slowVoice: boolean;
  onChangeMode: (m: DrillMode) => void;
  onChangeJlpt: (j: JlptFilter) => void;
  onAnswer: (val: string) => void;
  onNext: () => void;
  onStartDaily: () => void;
  onStartSprint: () => void;
  onSelectPack: (idx: number) => void;
  onToggleTypeMode: () => void;
  onToggleSlowVoice: () => void;
  onOpenPad: (ch: string) => void;
}

export const DrillView: React.FC<DrillViewProps> = ({
  state,
  mode,
  jlpt,
  question,
  picked,
  combo,
  bestCombo,
  rightCount,
  totalCount,
  lastSrs,
  dailyChallenge,
  sprint,
  typeMode,
  slowVoice,
  onChangeMode,
  onChangeJlpt,
  onAnswer,
  onNext,
  onStartDaily,
  onStartSprint,
  onSelectPack,
  onToggleTypeMode,
  onToggleSlowVoice,
  onOpenPad,
}) => {
  const [typedInput, setTypedInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTypedInput('');
    if (typeMode && !picked) {
      inputRef.current?.focus();
    }
  }, [question, typeMode, picked]);

  const soundEnabled = state.snd !== false;
  const dueCount = getDueWords(state).length;
  const weakCount = Object.values(state.miss || {}).filter((v) => v > 0).length;
  const todayStr = dateKey();
  const dailyDoneScore = state.dc?.[todayStr];
  const drillLeft = Math.max(0, 20 - (getDayLog(state, todayStr).dr || 0));

  const modes: [DrillMode, string][] = [
    ['kana', 'Kana'],
    ['vocab', 'Words & Kanji'],
    ['kanji', 'Kanji Only'],
    ['listen', '🎧 Listening'],
    ['conj', '⚙️ Conjugation'],
    ['gram', '⛩️ Grammar'],
    ['sent', 'Sentences'],
    ['rev', 'Romaji → Kana'],
    ['due', `Due${dueCount ? ` (${dueCount})` : ''}`],
    ['weak', `Weak${weakCount ? ` (${weakCount})` : ''}`],
    ['pack', 'Kanji Packs'],
    ['daily', '📅 Daily 10'],
    ['sprint', '⚡ Sprint'],
  ];

  const showJlptBar = ['vocab', 'kanji', 'listen', 'conj', 'gram'].includes(mode);
  const canType =
    typeMode &&
    !question.sn &&
    !question.gm &&
    !question.st &&
    !question.cj &&
    mode !== 'sprint' &&
    mode !== 'rev';

  const isDailyLobby = mode === 'daily' && !dailyChallenge?.on;
  const isSprintLobby = mode === 'sprint' && !sprint?.on;
  const showQuestionCard = !isDailyLobby && !isSprintLobby;

  const isCorrect =
    picked !== null &&
    (canType
      ? picked.trim().toLowerCase() === question.a.toLowerCase() ||
        (question.r && picked.trim().toLowerCase() === question.r.toLowerCase()) ||
        question.a
          .toLowerCase()
          .split(/\s+or\s+|,\s*/)
          .some((p) => p.replace(/^to\s+/, '').trim() === picked.trim().replace(/^to\s+/, '').toLowerCase())
      : picked === question.a);

  const pitchPattern = question.r ? PITCH[question.r] : undefined;

  return (
    <div className="space-y-4">
      {/* Mode Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {modes.map(([mId, label]) => (
          <button
            key={mId}
            type="button"
            onClick={() => onChangeMode(mId)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
              mode === mId
                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                : 'bg-[var(--surf)] border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--accent)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Sprint Lobby / Active Bar */}
      {mode === 'sprint' && (
        <div className="max-w-2xl mx-auto bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5">
          {sprint?.on ? (
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-[var(--accent)] mono">
                {sprint.leftSec}s remaining
              </span>
              <span className="font-bold text-base tabular">Score: {sprint.score}</span>
            </div>
          ) : (
            <div className="space-y-3">
              <h2 className="text-lg font-bold">
                {sprint?.done ? `Time! Final Score: ${sprint.score}` : '⚡ 60-Second Kana Sprint'}
              </h2>
              <p className="text-sm text-[var(--mute)]">
                Identify as many kana as possible in 60 seconds. Personal best: <strong>{state.sprint || 0}</strong>
              </p>
              <button
                type="button"
                onClick={onStartSprint}
                className="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-semibold"
              >
                {sprint?.done ? 'Sprint Again' : 'Start Sprint'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Pack Selector */}
      {mode === 'pack' && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {KANJI_PACKS.map((pk, idx) => (
            <button
              key={pk[0]}
              type="button"
              onClick={() => onSelectPack(idx)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border ${
                (state.pi || 0) === idx
                  ? 'bg-[var(--indigo)] border-[var(--indigo)] text-white'
                  : 'bg-[var(--surf)] border-[var(--line)] text-[var(--ink-2)]'
              }`}
            >
              {pk[2]} · {pk[0]} ({packMasteredCount(state, pk[1])}/{pk[1].length})
            </button>
          ))}
        </div>
      )}

      {/* Daily 10 Lobby */}
      {isDailyLobby && (
        <div className="max-w-2xl mx-auto bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">📅 Daily 10 Challenge</h2>
            <span className="text-xs font-semibold text-[var(--gold)]">
              🔥 {dailyChallengeStreak(state)} day streak
            </span>
          </div>
          {dailyDoneScore != null ? (
            <p className="text-sm text-[var(--ink-2)]">
              Completed today: <strong>{dailyDoneScore}/10</strong>{' '}
              ({dailyDoneScore >= 8 ? '+10 XP bonus earned' : '+5 XP earned'}). Come back tomorrow!
            </p>
          ) : (
            <>
              <p className="text-sm text-[var(--mute)]">
                10 mixed kana and vocabulary questions, once a day. Score 8+ for +10 XP.
              </p>
              <button
                type="button"
                onClick={onStartDaily}
                className="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-semibold"
              >
                Start Daily 10
              </button>
            </>
          )}
        </div>
      )}

      {/* Main Drill Card */}
      {showQuestionCard && (
        <section className="max-w-2xl mx-auto bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-4">
          {/* Daily Pips */}
          {mode === 'daily' && dailyChallenge?.on && (
            <div className="flex justify-center gap-1.5">
              {Array.from({ length: 10 }, (_, i) => (
                <span
                  key={i}
                  className={`h-1.5 w-5 rounded-full ${
                    i < dailyChallenge.n
                      ? 'bg-[var(--ok)]'
                      : i === dailyChallenge.n
                      ? 'bg-[var(--accent)]'
                      : 'bg-[var(--bar)]'
                  }`}
                />
              ))}
            </div>
          )}

          {/* HUD */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 text-xs text-[var(--mute)] tabular">
              <span className="font-bold text-[var(--ink)]">🔥 Combo {combo}</span>
              {question.lvl && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[var(--indigo)]">{question.lvl}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                Best {bestCombo} · {totalCount ? Math.round((rightCount / totalCount) * 100) : 0}% acc
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {showJlptBar && (
                <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-elev)] gap-0.5">
                  {(['all', 'N5', 'N4', 'N3', 'N2', 'N1'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onChangeJlpt(lvl)}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        jlpt === lvl
                          ? 'bg-[var(--surf)] text-[var(--ink)] shadow-sm'
                          : 'text-[var(--mute)]'
                      }`}
                    >
                      {lvl === 'all' ? 'All' : lvl}
                    </button>
                  ))}
                </div>
              )}

              {!question.sn && !question.gm && !question.st && !question.cj && mode !== 'sprint' && mode !== 'rev' && (
                <button
                  type="button"
                  onClick={onToggleTypeMode}
                  className="px-2.5 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-medium whitespace-nowrap shrink-0"
                >
                  {typeMode ? '⌨️ Type' : '🔘 Choices'}
                </button>
              )}

              <button
                type="button"
                onClick={onToggleSlowVoice}
                className="px-2.5 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-medium whitespace-nowrap shrink-0"
              >
                {slowVoice ? '🐢 0.6×' : '🔊 1×'}
              </button>
            </div>
          </div>

          <div className="text-center text-xs text-[var(--mute)]">{question.prompt}</div>

          {/* Prompt Stage */}
          {question.ls ? (
            <div className="bg-[var(--surf-soft)] border border-[var(--line)] rounded-2xl p-6 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => speakJapanese(question.r || question.k, { slow: slowVoice, enabled: soundEnabled })}
                className="w-16 h-16 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center hover:bg-[var(--accent-hover)]"
                aria-label="Play pronunciation audio"
              >
                <Volume2 className="w-7 h-7" />
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => speakJapanese(question.r || question.k, { enabled: soundEnabled })}
                  className="px-3 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf)] text-xs font-medium"
                >
                  Replay (R)
                </button>
                <button
                  type="button"
                  onClick={() => speakJapanese(question.r || question.k, { slow: true, enabled: soundEnabled })}
                  className="px-3 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf)] text-xs font-medium"
                >
                  🐢 Slow 0.6×
                </button>
              </div>
              {picked ? (
                <div className="jp text-2xl font-bold" lang="ja">
                  {question.c}{' '}
                  <span className="text-sm font-normal text-[var(--mute)]">({question.r})</span>
                </div>
              ) : (
                <span className="text-xs text-[var(--mute)]">Listen to the Japanese voice and choose the meaning</span>
              )}
            </div>
          ) : (
            <div
              className={`relative text-center bg-[var(--surf-soft)] border border-[var(--line)] rounded-2xl p-6 ${
                question.sn
                  ? 'text-lg font-semibold'
                  : question.gm || question.cj || question.c.length > 3
                  ? 'jp text-3xl font-bold'
                  : 'jp text-6xl font-bold'
              }`}
              lang={question.sn ? 'en' : 'ja'}
            >
              {!question.sn && !question.gm && (
                <button
                  type="button"
                  onClick={() => speakJapanese(question.r || question.k, { slow: slowVoice, enabled: soundEnabled })}
                  className="absolute top-3 right-3 px-2.5 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf)] text-xs"
                  aria-label="Hear word"
                >
                  🔊
                </button>
              )}
              {question.c}
              {question.cj && (
                <div className="text-xs text-[var(--mute)] mt-2 font-sans font-medium">
                  {question.baseR} → <strong>{question.form}</strong>
                </div>
              )}
            </div>
          )}

          {/* Answer Input or Multiple Choice */}
          {canType ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (typedInput.trim() && !picked) onAnswer(typedInput.trim());
              }}
              className="flex gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                disabled={picked !== null}
                placeholder={`Type ${question.g ? 'romaji' : 'meaning or reading'}...`}
                className="flex-1 px-4 py-3 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-base"
              />
              <button
                type="submit"
                disabled={picked !== null || !typedInput.trim()}
                className="px-5 py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm disabled:opacity-45"
              >
                Check
              </button>
            </form>
          ) : (
            <div className={`grid gap-2.5 ${question.sn ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
              {question.o.map((opt, idx) => {
                const isOptCorrect = picked !== null && opt === question.a;
                const isOptWrongPick = picked === opt && opt !== question.a;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={picked !== null}
                    onClick={() => onAnswer(opt)}
                    lang={/[\u3040-\u30ff\u4e00-\u9fff]/.test(opt) ? 'ja' : 'en'}
                    className={`relative px-4 py-3.5 rounded-xl border-2 text-base font-semibold transition-colors text-center ${
                      isOptCorrect
                        ? 'bg-[var(--ok)] border-[var(--ok)] text-white anim-pop'
                        : isOptWrongPick
                        ? 'bg-[var(--bad-soft)] border-[var(--bad)] text-[var(--bad)] anim-shake'
                        : 'bg-[var(--surf-soft)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <span className="hidden sm:inline absolute top-1.5 left-2.5 text-[11px] opacity-60 tabular">
                      {idx + 1}
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          {/* Feedback Box */}
          {picked !== null && (
            <div
              className={`rounded-xl border p-4 space-y-2 ${
                isCorrect
                  ? 'border-[var(--ok)] bg-[var(--ok-soft)]'
                  : 'border-[var(--bad)] bg-[var(--bad-soft)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold">
                  {isCorrect ? '✓ Correct' : `✗ Answer: ${question.a}`}{' '}
                  {question.r && <span className="jp font-medium text-[var(--ink-2)] ml-1">{question.r}</span>}
                  {STROKE_COUNTS[question.k] && !question.st && (
                    <span className="text-xs font-normal text-[var(--mute)] ml-1">
                      · {STROKE_COUNTS[question.k]} strokes
                    </span>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => speakJapanese(question.r || question.k, { enabled: soundEnabled })}
                    className="px-2.5 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf)] text-xs font-medium"
                  >
                    🔊 Hear
                  </button>
                  <button
                    type="button"
                    onClick={() => speakJapanese(question.r || question.k, { slow: true, enabled: soundEnabled })}
                    className="px-2.5 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf)] text-xs font-medium"
                  >
                    🐢 Slow
                  </button>
                  {!question.sn && !question.gm && !question.cj && (
                    <button
                      type="button"
                      onClick={() => onOpenPad(question.k)}
                      className="px-2.5 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf)] text-xs font-medium"
                    >
                      ✍️ Draw
                    </button>
                  )}
                </div>
              </div>

              {pitchPattern !== undefined && question.r && (
                <div>
                  <PitchAccentBadge reading={question.r} pattern={pitchPattern} />
                </div>
              )}

              {lastSrs && !question.g && !question.st && !question.sn && !question.gm && !question.cj && (
                <div className="text-xs font-semibold text-[var(--ink-2)]">
                  SRS Box {lastSrs.prev || 'New'} → {lastSrs.next}
                  {lastSrs.days !== null ? ` · ${lastSrs.days ? `Next in ${lastSrs.days}d` : 'Review today'}` : ''}
                </div>
              )}

              {question.gm && (
                <div className="text-xs text-[var(--ink-2)]">
                  <div>{question.e}</div>
                  <div className="text-[var(--mute)] mt-0.5">💡 {question.h}</div>
                </div>
              )}

              {question.cj && <div className="text-xs text-[var(--ink-2)]">💡 {question.h}</div>}
              {MNEMONICS[question.k] && <div className="text-xs text-[var(--ink-2)]">💡 {MNEMONICS[question.k]}</div>}

              {EXAMPLES[question.k] && !question.sn && (
                <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="jp font-semibold text-[var(--ink)]" lang="ja">
                      {EXAMPLES[question.k][0]}
                    </div>
                    <div className="text-[var(--mute)]">{EXAMPLES[question.k][1]}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakJapanese(EXAMPLES[question.k][0], { enabled: soundEnabled })}
                    className="px-2 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf)]"
                    aria-label="Hear example sentence"
                  >
                    🔊
                  </button>
                </div>
              )}
            </div>
          )}

          {picked !== null && !sprint?.on && (
            <button
              type="button"
              onClick={onNext}
              className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm"
            >
              Next Question →
            </button>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--mute)] pt-1">
            <span className="hidden sm:inline">Keys: 1–4 answer · R replay voice · Enter/Space next</span>
            <span className="tabular">
              {drillLeft ? `+1 XP / correct · ${drillLeft} XP left today` : 'Daily drill XP maxed (20/20)'}
            </span>
          </div>
        </section>
      )}
    </div>
  );
};
