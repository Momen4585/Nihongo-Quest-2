import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { GRAMMAR_BANK, SHADOW_LINES, STORIES } from '../data/curriculum';
import { KANJI_PACKS, KANJI_STUDIO, STROKE_COUNTS } from '../data/kanji';
import { SETS, STROKE_HINTS, kanaToRomaji, toHiragana } from '../data/kana';
import { BASE_WORDS, EXAMPLES, MNEMONICS, PITCH } from '../data/vocabulary';
import type { AppState, JlptFilter, WordEntry } from '../types';
import { launchConfetti, playChime, playTone, speakJapanese, stopSpeech } from '../utils/audio';
import { getAllWords, getDueWords, getFilteredWords, shuffle } from '../utils/storage';
import { PitchAccentBadge } from './PitchAccentBadge';

export type ActiveModal =
  | { type: 'kanjiStudio'; char?: string }
  | { type: 'mockExam' }
  | { type: 'stories' }
  | { type: 'story'; id: string }
  | { type: 'shadowing' }
  | { type: 'counters' }
  | { type: 'pad'; char: string }
  | { type: 'flashcards' }
  | { type: 'pack'; idx: number }
  | { type: 'addWord' }
  | null;

interface ModalsProps {
  modal: ActiveModal;
  state: AppState;
  onClose: () => void;
  onOpenModal: (m: ActiveModal) => void;
  onMarkKanji: (char: string) => void;
  onDrillKanji: () => void;
  onDrillPack: (idx: number) => void;
  onCompleteStory: (id: string) => void;
  onCompleteExam: (pct: number, passed: boolean) => void;
  onLogShadowing: () => void;
  onMarkPadDone: (char: string, isKanji: boolean) => void;
  onCreditPadStroke: () => void;
  onRateFlashcard: (kanji: string, ok: boolean) => void;
  onAddCustomWord: (kanji: string, reading: string, meaning: string) => void;
  onToast: (msg: string) => void;
}

export const Modals: React.FC<ModalsProps> = ({
  modal,
  state,
  onClose,
  onOpenModal,
  onMarkKanji,
  onDrillKanji,
  onDrillPack,
  onCompleteStory,
  onCompleteExam,
  onLogShadowing,
  onMarkPadDone,
  onCreditPadStroke,
  onRateFlashcard,
  onAddCustomWord,
  onToast,
}) => {
  if (!modal) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopSpeech();
          onClose();
        }
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 shadow-2xl">
        {modal.type === 'kanjiStudio' && (
          <KanjiStudioContent
            state={state}
            initialChar={modal.char}
            onClose={onClose}
            onMarkKanji={onMarkKanji}
            onOpenPad={(c) => onOpenModal({ type: 'pad', char: c })}
            onDrillKanji={onDrillKanji}
          />
        )}
        {modal.type === 'mockExam' && (
          <MockExamContent
            state={state}
            onClose={onClose}
            onComplete={onCompleteExam}
          />
        )}
        {modal.type === 'stories' && (
          <StoriesListContent
            state={state}
            onClose={onClose}
            onSelect={(id) => onOpenModal({ type: 'story', id })}
          />
        )}
        {modal.type === 'story' && (
          <StoryReaderContent
            storyId={modal.id}
            state={state}
            onClose={onClose}
            onComplete={onCompleteStory}
            onToast={onToast}
          />
        )}
        {modal.type === 'shadowing' && (
          <ShadowingContent
            state={state}
            onClose={onClose}
            onLogDone={onLogShadowing}
            onToast={onToast}
          />
        )}
        {modal.type === 'counters' && (
          <CountersContent state={state} onClose={onClose} />
        )}
        {modal.type === 'pad' && (
          <DrawingPadContent
            char={modal.char}
            state={state}
            onClose={onClose}
            onChangeChar={(c) => onOpenModal({ type: 'pad', char: c })}
            onMarkDone={onMarkPadDone}
            onCreditStroke={onCreditPadStroke}
          />
        )}
        {modal.type === 'flashcards' && (
          <FlashcardsContent
            state={state}
            onClose={onClose}
            onRate={onRateFlashcard}
          />
        )}
        {modal.type === 'pack' && (
          <PackContent
            idx={modal.idx}
            state={state}
            onClose={onClose}
            onOpenPad={(c) => onOpenModal({ type: 'pad', char: c })}
            onDrillPack={onDrillPack}
          />
        )}
        {modal.type === 'addWord' && (
          <AddWordContent
            onClose={onClose}
            onAdd={(k, r, m) => {
              onAddCustomWord(k, r, m);
              onClose();
            }}
          />
        )}
      </div>
    </div>
  );
};

const ModalHeader: React.FC<{
  title: React.ReactNode;
  subtitle?: string;
  onClose: () => void;
  right?: React.ReactNode;
}> = ({ title, subtitle, onClose, right }) => (
  <div className="flex items-start justify-between gap-3 mb-4">
    <div>
      <h2 className="text-lg font-bold text-[var(--ink)]">{title}</h2>
      {subtitle && <div className="text-xs text-[var(--mute)] mt-0.5">{subtitle}</div>}
    </div>
    <div className="flex items-center gap-1.5 shrink-0">
      {right}
      <button
        type="button"
        onClick={() => {
          stopSpeech();
          onClose();
        }}
        aria-label="Close modal"
        className="p-1.5 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-[var(--ink)] hover:border-[var(--accent)]"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  </div>
);

/* 1. KANJI STUDIO (N5 - N1) */
const KanjiStudioContent: React.FC<{
  state: AppState;
  initialChar?: string;
  onClose: () => void;
  onMarkKanji: (c: string) => void;
  onOpenPad: (c: string) => void;
  onDrillKanji: () => void;
}> = ({ state, initialChar, onClose, onMarkKanji, onOpenPad, onDrillKanji }) => {
  const [lvl, setLvl] = useState<'All' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1'>('All');
  const [cat, setCat] = useState('All');
  const [query, setQuery] = useState('');
  const [sel, setSel] = useState(initialChar || KANJI_STUDIO[0].char);

  const cats = ['All', 'Numbers', 'Time', 'Nature', 'People', 'Places', 'Actions', 'Adjectives', 'Mind', 'Work', 'Travel', 'Daily'];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KANJI_STUDIO.filter((k) => {
      if (lvl !== 'All' && k.level !== lvl) return false;
      if (cat !== 'All' && k.category !== cat) return false;
      if (!q) return true;
      return (
        k.char.includes(q) ||
        k.meaning.toLowerCase().includes(q) ||
        k.onyomi.includes(q) ||
        k.kunyomi.includes(q)
      );
    });
  }, [lvl, cat, query]);

  const current = filtered.find((k) => k.char === sel) || filtered[0] || KANJI_STUDIO[0];
  const mLv = state.kanjiMast?.[current.char] || 0;
  const totalMast = Object.values(state.kanjiMast || {}).filter((v) => v >= 3).length;
  const soundEnabled = state.snd !== false;

  return (
    <div className="space-y-3">
      <ModalHeader
        title={`漢 Kanji Studio (${totalMast}/${KANJI_STUDIO.length} mastered)`}
        subtitle="N5 through N1 kanji · Readings, radicals, mnemonics, audio & guided stroke writing"
        onClose={onClose}
      />

      <div className="flex flex-wrap gap-2 items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search kanji, meaning, or reading..."
          className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-sm"
        />
        <div className="inline-flex p-0.5 rounded-xl bg-[var(--bg-elev)] gap-0.5">
          {(['All', 'N5', 'N4', 'N3', 'N2', 'N1'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLvl(l)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                lvl === l ? 'bg-[var(--surf)] text-[var(--ink)] shadow-sm' : 'text-[var(--mute)]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {cats.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
              cat === c
                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                : 'bg-[var(--surf-soft)] border-[var(--line)] text-[var(--ink-2)]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="p-4 rounded-2xl border border-[var(--line-strong)] bg-[var(--surf-soft)] space-y-3">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="w-20 h-20 rounded-2xl border-2 border-[var(--accent)] bg-[var(--surf)] flex items-center justify-center jp text-5xl font-bold text-[var(--accent)] shrink-0" lang="ja">
            {current.char}
          </div>
          <div className="flex-1 min-w-[180px] space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <strong className="text-base">{current.meaning}</strong>
              <span className="text-xs font-semibold text-[var(--indigo)]">
                {current.level} · {current.strokes} strokes · Radical {current.radical}
              </span>
            </div>
            <div className="text-xs text-[var(--ink-2)]">
              <strong>On:</strong> <span className="jp">{current.onyomi}</span> ·{' '}
              <strong>Kun:</strong> <span className="jp">{current.kunyomi}</span>
            </div>
            <div className="text-xs text-[var(--mute)]">💡 {current.mnemonic}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {current.examples.map((ex) => (
            <div
              key={ex[0]}
              className="p-2.5 rounded-xl bg-[var(--surf)] border border-[var(--line)] flex items-center justify-between gap-2"
            >
              <div>
                <div className="jp font-bold text-sm" lang="ja">
                  {ex[0]} <span className="text-xs font-normal text-[var(--mute)]">{ex[1]}</span>
                </div>
                <div className="text-xs text-[var(--mute)]">{ex[2]}</div>
              </div>
              <button
                type="button"
                onClick={() => speakJapanese(ex[1], { enabled: soundEnabled })}
                className="px-2 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs"
                aria-label={`Hear ${ex[1]}`}
              >
                🔊
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onOpenPad(current.char)}
            className="px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
          >
            ✍️ Practice Writing
          </button>
          <button
            type="button"
            onClick={() => onMarkKanji(current.char)}
            className="px-3.5 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold"
          >
            {mLv >= 3 ? '✓ Mastered (3/3)' : `✓ Mark Practiced (${mLv}/3 · +5 XP)`}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onDrillKanji();
            }}
            className="px-3.5 py-2 rounded-xl bg-[var(--indigo-soft)] text-[var(--indigo)] text-xs font-semibold"
          >
            ⚡ Quiz Kanji
          </button>
        </div>
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
        {filtered.map((k) => {
          const ml = state.kanjiMast?.[k.char] || 0;
          const isSel = k.char === current.char;
          return (
            <button
              key={k.char}
              type="button"
              onClick={() => {
                setSel(k.char);
                if (k.examples[0]) speakJapanese(k.examples[0][1], { enabled: soundEnabled });
              }}
              className={`p-2 rounded-xl border text-center transition-colors ${
                isSel
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : ml >= 3
                  ? 'border-[var(--ok)] bg-[var(--ok-soft)]'
                  : 'border-[var(--line)] bg-[var(--surf-soft)] hover:border-[var(--accent)]'
              }`}
            >
              <div className="jp text-xl font-bold leading-tight" lang="ja">
                {k.char}
              </div>
              <div className="text-[10px] text-[var(--mute)] truncate">
                {k.meaning.split('/')[0].trim()}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* 2. TIMED JLPT MINI-EXAM (N5 - N1) */
interface ExamQ {
  sec: string;
  prompt: string;
  sub: string;
  say?: string;
  passageHtml?: string;
  a: string;
  opts: string[];
}

const MockExamContent: React.FC<{
  state: AppState;
  onClose: () => void;
  onComplete: (pct: number, passed: boolean) => void;
}> = ({ state, onClose, onComplete }) => {
  const [targetLvl, setTargetLvl] = useState<JlptFilter>('all');
  const [exam, setExam] = useState<{
    qs: ExamQ[];
    idx: number;
    ans: boolean[];
    secRight: Record<string, number>;
    secTot: Record<string, number>;
    left: number;
    done: boolean;
  } | null>(null);

  const soundEnabled = state.snd !== false;

  const startExam = (lvl: JlptFilter) => {
    const kPool = lvl === 'all' || lvl === 'Custom' ? KANJI_STUDIO : KANJI_STUDIO.filter((k) => k.level === lvl);
    const gPool = lvl === 'all' || lvl === 'Custom' ? GRAMMAR_BANK : GRAMMAR_BANK.filter((g) => g.level === lvl);
    const wPool = getFilteredWords(state, lvl);
    const sPool = lvl === 'all' || lvl === 'Custom' ? STORIES : STORIES.filter((s) => s.level === lvl);

    const qs: ExamQ[] = [];
    shuffle(kPool.length ? kPool : KANJI_STUDIO)
      .slice(0, 4)
      .forEach((k) => {
        const dist = shuffle(KANJI_STUDIO.filter((x) => x.char !== k.char))
          .slice(0, 3)
          .map((x) => x.meaning);
        qs.push({
          sec: 'Kanji & Vocab',
          prompt: `What does the kanji 「${k.char}」 (${k.level}) mean?`,
          sub: `On: ${k.onyomi} · Kun: ${k.kunyomi}`,
          say: k.examples[0]?.[1] || k.char,
          a: k.meaning,
          opts: shuffle([k.meaning, ...dist]),
        });
      });

    shuffle(gPool.length ? gPool : GRAMMAR_BANK)
      .slice(0, 3)
      .forEach((g) => {
        qs.push({
          sec: 'Grammar',
          prompt: g.sentence,
          sub: `${g.level} · ${g.english}`,
          a: g.answer,
          opts: shuffle([g.answer, ...g.distractors]),
        });
      });

    const allW = getAllWords(state);
    shuffle(wPool.length ? wPool : allW)
      .slice(0, 3)
      .forEach((w) => {
        const dist = shuffle(allW.filter((x) => x.meaning !== w.meaning))
          .slice(0, 3)
          .map((x) => x.meaning);
        qs.push({
          sec: 'Listening',
          prompt: `🎧 Listen carefully and choose the meaning (${w.level}):`,
          sub: '',
          say: w.reading,
          a: w.meaning,
          opts: shuffle([w.meaning, ...dist]),
        });
      });

    shuffle(sPool.length ? sPool : STORIES)
      .slice(0, 2)
      .forEach((st) => {
        qs.push({
          sec: 'Reading',
          passageHtml: st.lines.map((l) => l.html).join(' '),
          prompt: st.question,
          sub: `${st.level} · ${st.title}`,
          a: st.answer,
          opts: shuffle(st.options),
        });
      });

    setExam({ qs, idx: 0, ans: [], secRight: {}, secTot: {}, left: 360, done: false });
  };

  useEffect(() => {
    if (!exam || exam.done) return;
    const iv = setInterval(() => {
      setExam((prev) => {
        if (!prev || prev.done) return prev;
        if (prev.left <= 1) {
          const right = prev.ans.filter(Boolean).length;
          const pct = Math.round((right / prev.qs.length) * 100);
          onComplete(pct, pct >= 70);
          return { ...prev, left: 0, done: true };
        }
        return { ...prev, left: prev.left - 1 };
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [exam?.done]);

  if (!exam) {
    return (
      <div className="space-y-4">
        <ModalHeader
          title="🎓 Timed JLPT Mini-Exam"
          subtitle="12 questions across Kanji, Grammar, Listening, and Reading (6 minutes)"
          onClose={onClose}
        />
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[var(--mute)]">Select Exam Level</div>
          <div className="flex flex-wrap gap-2">
            {(['all', 'N5', 'N4', 'N3', 'N2', 'N1'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setTargetLvl(l)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                  targetLvl === l
                    ? 'bg-[var(--indigo)] border-[var(--indigo)] text-white'
                    : 'bg-[var(--surf-soft)] border-[var(--line)] text-[var(--ink-2)]'
                }`}
              >
                {l === 'all' ? 'Mixed (N5–N1)' : `JLPT ${l}`}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => startExam(targetLvl)}
          className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-semibold"
        >
          Begin Exam →
        </button>
      </div>
    );
  }

  if (exam.done) {
    const right = exam.ans.filter(Boolean).length;
    const pct = Math.round((right / exam.qs.length) * 100);
    const passed = pct >= 70;
    return (
      <div className="space-y-4">
        <ModalHeader title="🎓 JLPT Mini-Exam Results" onClose={onClose} />
        <div className="text-center py-3">
          <div className={`text-4xl font-bold tabular ${passed ? 'text-[var(--ok)]' : 'text-[var(--accent)]'}`}>
            {pct}% ({right}/{exam.qs.length})
          </div>
          <div className="text-xs font-semibold mt-1 text-[var(--ink-2)]">
            {passed ? '✓ PASSED · JLPT Ready! (+40 XP)' : 'Keep Practicing · +40 XP earned'}
          </div>
        </div>
        <div className="space-y-2">
          {['Kanji & Vocab', 'Grammar', 'Listening', 'Reading'].map((sc) => (
            <div
              key={sc}
              className="flex justify-between p-2.5 rounded-xl bg-[var(--surf-soft)] border border-[var(--line)] text-sm"
            >
              <strong>{sc}</strong>
              <span className="tabular font-semibold">
                {exam.secRight[sc] || 0}/{exam.secTot[sc] || 0}
              </span>
            </div>
          ))}
        </div>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={() => startExam(targetLvl)}
            className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
          >
            Retake Exam
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[var(--line)] text-xs font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  const q = exam.qs[exam.idx];
  return (
    <div className="space-y-4">
      <ModalHeader
        title="🎓 JLPT Mini-Exam"
        subtitle={`Section: ${q.sec} · Question ${exam.idx + 1} of ${exam.qs.length}`}
        onClose={onClose}
      />
      <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--surf-soft)] border border-[var(--line)]">
        <div className="flex-1 h-2 bg-[var(--bar)] rounded-full overflow-hidden">
          <div
            className="h-full bg-[var(--accent)]"
            style={{ width: `${(exam.idx / exam.qs.length) * 100}%` }}
          />
        </div>
        <span className="mono text-sm font-bold text-[var(--accent)]">
          {Math.floor(exam.left / 60)}:{String(exam.left % 60).padStart(2, '0')}
        </span>
      </div>

      {q.passageHtml && (
        <div
          className="p-3 rounded-xl bg-[var(--surf-soft)] border border-[var(--line)] jp text-sm leading-relaxed"
          lang="ja"
          dangerouslySetInnerHTML={{ __html: q.passageHtml }}
        />
      )}

      <div className="font-bold text-base jp" lang="ja">
        {q.prompt}
      </div>
      {q.sub && <div className="text-xs text-[var(--mute)]">{q.sub}</div>}

      {q.say && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => speakJapanese(q.say || '', { enabled: soundEnabled })}
            className="px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold"
          >
            🔊 Play Audio
          </button>
          <button
            type="button"
            onClick={() => speakJapanese(q.say || '', { slow: true, enabled: soundEnabled })}
            className="px-3 py-1.5 rounded-lg border border-[var(--line)] text-xs font-semibold"
          >
            🐢 Slow
          </button>
        </div>
      )}

      <div className="grid gap-2">
        {q.opts.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => {
              const ok = o === q.a;
              if (ok) playTone(760, 0.1, 'triangle', soundEnabled);
              else playTone(220, 0.14, 'sawtooth', soundEnabled);
              setExam((prev) => {
                if (!prev) return prev;
                const nextAns = [...prev.ans, ok];
                const nextSecTot = { ...prev.secTot, [q.sec]: (prev.secTot[q.sec] || 0) + 1 };
                const nextSecRight = {
                  ...prev.secRight,
                  [q.sec]: (prev.secRight[q.sec] || 0) + (ok ? 1 : 0),
                };
                const nextIdx = prev.idx + 1;
                if (nextIdx >= prev.qs.length) {
                  const right = nextAns.filter(Boolean).length;
                  const pct = Math.round((right / prev.qs.length) * 100);
                  onComplete(pct, pct >= 70);
                  return {
                    ...prev,
                    ans: nextAns,
                    secTot: nextSecTot,
                    secRight: nextSecRight,
                    done: true,
                  };
                }
                return {
                  ...prev,
                  ans: nextAns,
                  secTot: nextSecTot,
                  secRight: nextSecRight,
                  idx: nextIdx,
                };
              });
            }}
            className="text-left px-4 py-3 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] hover:border-[var(--accent)] text-sm font-semibold"
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
};

/* 3. GRADED STORIES LIST & READER */
const StoriesListContent: React.FC<{
  state: AppState;
  onClose: () => void;
  onSelect: (id: string) => void;
}> = ({ state, onClose, onSelect }) => (
  <div className="space-y-3">
    <ModalHeader
      title="📖 Graded Reading Stories (N5–N1)"
      subtitle="Read with toggleable furigana, listen line-by-line, and answer a quick quiz (+15 XP)"
      onClose={onClose}
    />
    <div className="space-y-2">
      {STORIES.map((st) => {
        const done = !!state.stDone?.[st.id];
        return (
          <button
            key={st.id}
            type="button"
            onClick={() => onSelect(st.id)}
            className="w-full text-left p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] hover:border-[var(--accent)] flex items-center justify-between gap-2"
          >
            <div>
              <strong className="jp text-sm" lang="ja">
                {st.title}
              </strong>{' '}
              <span className="text-xs text-[var(--mute)]">— {st.en}</span>
            </div>
            <span className={`text-xs font-semibold ${done ? 'text-[var(--ok)]' : 'text-[var(--indigo)]'}`}>
              {done ? '✓ Done' : st.level}
            </span>
          </button>
        );
      })}
    </div>
  </div>
);

const StoryReaderContent: React.FC<{
  storyId: string;
  state: AppState;
  onClose: () => void;
  onComplete: (id: string) => void;
  onToast: (msg: string) => void;
}> = ({ storyId, state, onClose, onComplete, onToast }) => {
  const story = STORIES.find((s) => s.id === storyId) || STORIES[0];
  const [furi, setFuri] = useState(true);
  const [romaji, setRomaji] = useState(true);
  const [english, setEnglish] = useState(true);
  const [playingIdx, setPlayingIdx] = useState(-1);
  const [answered, setAnswered] = useState<string | null>(null);
  const soundEnabled = state.snd !== false;

  const playFrom = (idx: number) => {
    if (idx >= story.lines.length) {
      setPlayingIdx(-1);
      return;
    }
    setPlayingIdx(idx);
    speakJapanese(story.lines[idx].kana, {
      enabled: soundEnabled,
      onDone: () => setTimeout(() => playFrom(idx + 1), 400),
    });
  };

  return (
    <div className="space-y-4">
      <ModalHeader
        title={`${story.title} (${story.level})`}
        subtitle={`${story.en}${state.stDone?.[story.id] ? ' · ✓ Completed (+15 XP)' : ''}`}
        onClose={onClose}
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => playFrom(0)}
          className="px-3.5 py-1.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
        >
          ▶ Play Whole Story
        </button>
        <button
          type="button"
          onClick={() => setFuri((v) => !v)}
          className="px-3 py-1.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold"
        >
          {furi ? 'Hide Furigana' : 'Show Furigana'}
        </button>
        <button
          type="button"
          onClick={() => setRomaji((v) => !v)}
          className="px-3 py-1.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold"
        >
          {romaji ? 'Hide Romaji' : 'Show Romaji'}
        </button>
        <button
          type="button"
          onClick={() => setEnglish((v) => !v)}
          className="px-3 py-1.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold"
        >
          {english ? 'Hide English' : 'Show English'}
        </button>
      </div>

      <div className={`space-y-2 ${furi ? '' : 'hide-furi'}`}>
        {story.lines.map((ln, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-xl border flex items-start justify-between gap-3 ${
              playingIdx === idx
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                : 'border-[var(--line)] bg-[var(--surf-soft)]'
            }`}
          >
            <div className="space-y-1">
              <div className="jp text-base leading-loose" lang="ja" dangerouslySetInnerHTML={{ __html: ln.html }} />
              {romaji && <div className="text-xs italic text-[var(--indigo)]">{kanaToRomaji(ln.kana)}</div>}
              {english && <div className="text-xs text-[var(--mute)]">{ln.english}</div>}
            </div>
            <button
              type="button"
              onClick={() => speakJapanese(ln.kana, { enabled: soundEnabled })}
              className="px-2 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf)] text-xs shrink-0"
              aria-label="Hear sentence"
            >
              🔊
            </button>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-[var(--line)] space-y-2.5">
        <div className="font-bold text-sm">Comprehension Check: {story.question}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {story.options.map((opt) => (
            <button
              key={opt}
              type="button"
              disabled={answered !== null}
              onClick={() => {
                setAnswered(opt);
                if (opt === story.answer) {
                  playChime(3, soundEnabled);
                  if (!state.stDone?.[story.id]) {
                    launchConfetti();
                    onComplete(story.id);
                    onToast('Story completed! +15 XP');
                  } else {
                    onToast('Correct!');
                  }
                } else {
                  playTone(190, 0.2, 'sawtooth', soundEnabled);
                  onToast(`Answer: ${story.answer}`);
                }
              }}
              className={`px-3.5 py-2.5 rounded-xl border text-sm font-semibold ${
                answered
                  ? opt === story.answer
                    ? 'bg-[var(--ok)] border-[var(--ok)] text-white'
                    : opt === answered
                    ? 'bg-[var(--bad-soft)] border-[var(--bad)] text-[var(--bad)]'
                    : 'bg-[var(--surf-soft)] border-[var(--line)]'
                  : 'bg-[var(--surf-soft)] border-[var(--line)] hover:border-[var(--accent)]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* 4. SHADOWING STUDIO */
const ShadowingContent: React.FC<{
  state: AppState;
  onClose: () => void;
  onLogDone: () => void;
  onToast: (msg: string) => void;
}> = ({ state, onClose, onLogDone, onToast }) => {
  const [idx, setIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [score, setScore] = useState<number | null>(null);
  const soundEnabled = state.snd !== false;

  const line = SHADOW_LINES[idx % SHADOW_LINES.length];

  const handleMic = () => {
    const Win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const SR = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!SR) {
      onToast('Speech recognition unavailable in this browser');
      return;
    }
    const rec = new SR();
    rec.lang = 'ja-JP';
    setListening(true);
    setHeard('');
    setScore(null);
    rec.onresult = (ev) => {
      const txt = ev.results[0]?.[0]?.transcript || '';
      setHeard(txt);
      const a = new Set([...toHiragana(line[0]).replace(/[^\u3040-\u309f]/g, '')]);
      const b = toHiragana(txt).replace(/[^\u3040-\u309f]/g, '');
      let hit = 0;
      a.forEach((c) => {
        if (b.includes(c)) hit++;
      });
      setScore(a.size ? Math.round((hit / a.size) * 100) : 0);
      setListening(false);
    };
    rec.onerror = () => {
      setListening(false);
      onToast("Couldn't catch voice — try again!");
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div className="space-y-4">
      <ModalHeader
        title="🗣️ Speaking & Shadowing Studio"
        subtitle={`Phrase ${idx + 1} of ${SHADOW_LINES.length} · ${line[2]} · ${line[3]}`}
        onClose={onClose}
      />
      <div className="p-5 rounded-2xl bg-[var(--surf-soft)] border border-[var(--line)] text-center space-y-2">
        <div className="jp text-xl font-bold text-[var(--ink)]" lang="ja">
          {line[0]}
        </div>
        <div className="text-xs italic text-[var(--indigo)]">{kanaToRomaji(line[0])}</div>
        <div className="text-sm text-[var(--mute)]">{line[1]}</div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => speakJapanese(line[0], { enabled: soundEnabled })}
          className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
        >
          🔊 Listen Normal
        </button>
        <button
          type="button"
          onClick={() => speakJapanese(line[0], { slow: true, enabled: soundEnabled })}
          className="px-4 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold"
        >
          🐢 Listen Slow 0.6×
        </button>
        <button
          type="button"
          onClick={handleMic}
          className="px-4 py-2 rounded-xl bg-[var(--indigo-soft)] text-[var(--indigo)] text-xs font-semibold"
        >
          {listening ? '● Listening...' : '🎤 Speak Check'}
        </button>
      </div>

      {heard && (
        <div className="p-3 rounded-xl bg-[var(--surf-soft)] border border-[var(--line)] text-center text-sm">
          Heard: <strong className="jp">{heard}</strong>
          {score !== null && <span className="ml-2 font-bold text-[var(--ok)]">({score}% match)</span>}
        </div>
      )}

      <div className="flex justify-between items-center pt-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setIdx((i) => (i - 1 + SHADOW_LINES.length) % SHADOW_LINES.length);
              setHeard('');
              setScore(null);
            }}
            className="px-3 py-1.5 rounded-lg border border-[var(--line)] text-xs font-semibold"
          >
            ← Prev
          </button>
          <button
            type="button"
            onClick={() => {
              setIdx((i) => (i + 1) % SHADOW_LINES.length);
              setHeard('');
              setScore(null);
            }}
            className="px-3 py-1.5 rounded-lg border border-[var(--line)] text-xs font-semibold"
          >
            Next →
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            onLogDone();
            setIdx((i) => (i + 1) % SHADOW_LINES.length);
            setHeard('');
            setScore(null);
          }}
          className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
        >
          ✓ Shadowed (+5 XP & Next)
        </button>
      </div>
    </div>
  );
};

/* 5. COUNTERS LAB */
const COUNTER_TYPES = [
  { id: 'plain', label: 'Numbers', note: 'Standard Sino-Japanese numbers (1–99,999).', max: 99999 },
  { id: 'tsu', label: '〜つ Things', note: 'Native Japanese counter for general objects (1–10).', max: 10 },
  { id: 'nin', label: '〜人 People', note: 'Watch 1 (hitori) & 2 (futari) — totally irregular!', max: 10 },
  { id: 'hon', label: '〜本 Long', note: 'Bottles, pens: 1 ippon, 3 sanbon, 6 roppon, 8 happon, 10 juppon.', max: 10 },
  { id: 'mai', label: '〜枚 Flat', note: 'Paper, shirts, plates, tickets — regular readings!', max: 99999 },
  { id: 'hiki', label: '〜匹 Animals', note: 'Cats, dogs, fish: 1 ippiki, 3 sanbiki, 6 roppiki, 8 happiki.', max: 10 },
  { id: 'ji', label: "〜時 O'Clock", note: 'Watch 4 (yoji), 7 (shichiji), and 9 (kuji)!', max: 12 },
  { id: 'en', label: '〜円 Yen', note: 'Prices in Japanese yen (e.g. 500円 = gohyaku-en).', max: 99999 },
];

function numberToKana(n: number): string {
  let num = Math.max(1, Math.min(99999, Math.floor(n)));
  const d1 = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
  const d100 = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく'];
  const d1000 = ['', 'せん', 'にせん', 'さんぜん', 'よんせん', 'ごせん', 'ろくせん', 'ななせん', 'はっせん', 'きゅうせん'];
  let r = '';
  const man = Math.floor(num / 10000);
  num %= 10000;
  const sen = Math.floor(num / 1000);
  num %= 1000;
  const hyaku = Math.floor(num / 100);
  num %= 100;
  const ju = Math.floor(num / 10);
  const one = num % 10;
  if (man) r += d1[man] + 'まん';
  if (sen) r += d1000[sen];
  if (hyaku) r += d100[hyaku];
  if (ju) r += (ju === 1 ? '' : d1[ju]) + 'じゅう';
  if (one) r += d1[one];
  return r;
}

const CountersContent: React.FC<{ state: AppState; onClose: () => void }> = ({ state, onClose }) => {
  const [cid, setCid] = useState('hon');
  const [val, setVal] = useState(3);
  const ct = COUNTER_TYPES.find((c) => c.id === cid) || COUNTER_TYPES[0];
  const v = Math.max(1, Math.min(ct.max, val));

  const tsu = ['', 'ひとつ', 'ふたつ', 'みっつ', 'よっつ', 'いつつ', 'むっつ', 'ななつ', 'やっつ', 'ここのつ', 'とお'];
  const nin = ['', 'ひとり', 'ふたり', 'さんにん', 'よにん', 'ごにん', 'ろくにん', 'ななにん', 'はちにん', 'きゅうにん', 'じゅうにん'];
  const hon = ['', 'いっぽん', 'にほん', 'さんぼん', 'よんほん', 'ごほん', 'ろっぽん', 'ななほん', 'はっぽん', 'きゅうほん', 'じゅっぽん'];
  const hiki = ['', 'いっぴき', 'にひき', 'さんびき', 'よんひき', 'ごひき', 'ろっぴき', 'ななひき', 'はっぴき', 'きゅうひき', 'じゅっぴき'];
  const ji = ['', 'いちじ', 'にじ', 'さんじ', 'よじ', 'ごじ', 'ろくじ', 'しちじ', 'はちじ', 'くじ', 'じゅうじ', 'じゅういちじ', 'じゅうにじ'];

  let kanji = `${v}`;
  let kana = numberToKana(v);
  if (cid === 'tsu') { kanji = `${v}つ`; kana = tsu[v]; }
  else if (cid === 'nin') { kanji = `${v}人`; kana = nin[v]; }
  else if (cid === 'hon') { kanji = `${v}本`; kana = hon[v]; }
  else if (cid === 'mai') { kanji = `${v}枚`; kana = numberToKana(v) + 'まい'; }
  else if (cid === 'hiki') { kanji = `${v}匹`; kana = hiki[v]; }
  else if (cid === 'ji') { kanji = `${v}時`; kana = ji[v]; }
  else if (cid === 'en') { kanji = `${v.toLocaleString()}円`; kana = numberToKana(v) + 'えん'; }

  const soundEnabled = state.snd !== false;

  return (
    <div className="space-y-4">
      <ModalHeader
        title="🔢 Numbers, Counters & Time Lab"
        subtitle="Master irregular Japanese sound changes with instant voice playback"
        onClose={onClose}
      />
      <div className="flex flex-wrap gap-1.5">
        {COUNTER_TYPES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCid(c.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
              cid === c.id
                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                : 'bg-[var(--surf-soft)] border-[var(--line)] text-[var(--ink-2)]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="p-5 rounded-2xl bg-[var(--surf-soft)] border border-[var(--line)] text-center space-y-2">
        <div className="jp text-4xl font-bold text-[var(--accent)]" lang="ja">
          {kanji}
        </div>
        <div className="jp text-xl font-semibold" lang="ja">
          {kana}
        </div>
        <div className="text-sm italic text-[var(--indigo)]">{kanaToRomaji(kana)}</div>
        <div className="text-xs text-[var(--mute)]">💡 {ct.note}</div>
        <div className="flex justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => speakJapanese(kana, { enabled: soundEnabled })}
            className="px-4 py-1.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
          >
            🔊 Hear It
          </button>
          <button
            type="button"
            onClick={() => speakJapanese(kana, { slow: true, enabled: soundEnabled })}
            className="px-3 py-1.5 rounded-xl border border-[var(--line)] bg-[var(--surf)] text-xs font-semibold"
          >
            🐢 Slow
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="range"
          min={1}
          max={ct.max > 100 ? 1000 : ct.max}
          value={Math.min(v, ct.max > 100 ? 1000 : ct.max)}
          onChange={(e) => setVal(Number(e.target.value))}
          aria-label="Counter quantity slider"
          className="flex-1 accent-[var(--accent)]"
        />
        <input
          type="number"
          min={1}
          max={ct.max}
          value={v}
          onChange={(e) => setVal(Number(e.target.value) || 1)}
          aria-label="Counter quantity number"
          className="w-24 px-3 py-1.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-sm tabular"
        />
      </div>
    </div>
  );
};

/* 6. CALLIGRAPHY DRAWING PAD */
const DrawingPadContent: React.FC<{
  char: string;
  state: AppState;
  onClose: () => void;
  onChangeChar: (c: string) => void;
  onMarkDone: (char: string, isKanji: boolean) => void;
  onCreditStroke: () => void;
}> = ({ char, state, onClose, onChangeChar, onMarkDone, onCreditStroke }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<[number, number][][]>([]);
  const drawingRef = useRef(false);
  const creditedRef = useRef(false);

  const [grid, setGrid] = useState<'genko' | 'cross' | 'blank'>('genko');
  const [ghostMode, setGhostMode] = useState<'show' | 'hide' | 'compare'>('show');
  const [color, setColor] = useState<'ink' | 'accent' | 'indigo'>('ink');

  const ks = KANJI_STUDIO.find((k) => k.char === char);
  const word = getAllWords(state).find((w) => w.kanji === char);
  const navList = useMemo(() => {
    if (ks) return KANJI_STUDIO.map((k) => k.char);
    for (const g of Object.keys(SETS) as (keyof typeof SETS)[]) {
      if (SETS[g][0].includes(char)) return SETS[g][0];
    }
    return [char];
  }, [char, ks]);
  const navIdx = navList.indexOf(char);
  const speakTarget = ks ? ks.examples[0]?.[1] || char : word ? word.reading : char;
  const soundEnabled = state.snd !== false;

  const redraw = () => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const cs = getComputedStyle(document.documentElement);
    const col =
      color === 'accent'
        ? cs.getPropertyValue('--accent').trim()
        : color === 'indigo'
        ? cs.getPropertyValue('--indigo').trim()
        : cs.getPropertyValue('--ink').trim();
    ctx.strokeStyle = col || '#161b26';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const stroke of strokesRef.current) {
      if (!stroke.length) continue;
      if (stroke.length === 1) {
        ctx.beginPath();
        ctx.arc(stroke[0][0], stroke[0][1], 7, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
        continue;
      }
      for (let i = 1; i < stroke.length; i++) {
        const p0 = stroke[i - 1];
        const p1 = stroke[i];
        const dist = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        ctx.lineWidth = Math.max(8, Math.min(18, 17 - dist * 0.18));
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.stroke();
      }
    }
  };

  useEffect(() => {
    strokesRef.current = [];
    creditedRef.current = false;
    redraw();
    speakJapanese(speakTarget, { enabled: soundEnabled });
  }, [char]);

  useEffect(() => {
    redraw();
  }, [color]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const cv = canvasRef.current!;
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * (cv.width / r.width), (e.clientY - r.top) * (cv.height / r.height)];
  };

  return (
    <div className="space-y-3">
      <ModalHeader
        title={
          <span className="flex items-center gap-2">
            <span className="jp text-2xl text-[var(--accent)]" lang="ja">
              {char}
            </span>
            <span className="text-sm font-semibold text-[var(--ink-2)]">
              {ks ? `On: ${ks.onyomi} · Kun: ${ks.kunyomi}` : word ? word.reading : 'Kana'}
            </span>
          </span>
        }
        subtitle={`${ks ? ks.meaning : word ? word.meaning : 'Character practice'}${
          STROKE_COUNTS[char] || ks?.strokes ? ` · ${STROKE_COUNTS[char] || ks?.strokes} strokes` : ''
        }`}
        onClose={onClose}
        right={
          <div className="flex gap-1">
            {navList.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => onChangeChar(navList[(navIdx - 1 + navList.length) % navList.length])}
                  className="px-2 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs"
                  aria-label="Previous character"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => onChangeChar(navList[(navIdx + 1) % navList.length])}
                  className="px-2 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs"
                  aria-label="Next character"
                >
                  →
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => speakJapanese(speakTarget, { enabled: soundEnabled })}
              className="px-2 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs"
              aria-label="Hear pronunciation"
            >
              🔊
            </button>
          </div>
        }
      />

      {word && <PitchAccentBadge reading={word.reading} pattern={word.pitch ?? PITCH[word.reading]} />}
      {STROKE_HINTS[char] && (
        <div className="text-xs p-2.5 rounded-xl bg-[var(--indigo-soft)] text-[var(--ink-2)]">
          ✍️ <strong>Stroke Order:</strong> {STROKE_HINTS[char]}
        </div>
      )}
      {(MNEMONICS[char] || ks?.mnemonic) && (
        <div className="text-xs p-2.5 rounded-xl bg-[var(--surf-soft)] border border-[var(--line)]">
          💡 {MNEMONICS[char] || ks?.mnemonic}
        </div>
      )}

      <div className="relative w-full max-w-[290px] aspect-square mx-auto rounded-2xl border-2 border-[var(--line-strong)] bg-[var(--surf-soft)] overflow-hidden touch-none select-none">
        {grid !== 'blank' && (
          <div className="absolute inset-0 pointer-events-none opacity-45">
            <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[var(--line-strong)]" />
            <div className="absolute top-1/2 left-0 right-0 h-px bg-[var(--line-strong)]" />
          </div>
        )}
        <div
          className={`absolute inset-0 flex items-center justify-center jp font-bold pointer-events-none transition-opacity ${
            char.length > 1 ? 'text-7xl' : 'text-[10rem]'
          } ${
            ghostMode === 'hide'
              ? 'opacity-0'
              : ghostMode === 'compare'
              ? 'opacity-40 text-[var(--accent)]'
              : 'opacity-15 text-[var(--ink)]'
          }`}
          lang="ja"
        >
          {char}
        </div>
        <canvas
          ref={canvasRef}
          width={560}
          height={560}
          className="relative z-10 w-full h-full block cursor-crosshair"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drawingRef.current = true;
            strokesRef.current.push([getPoint(e)]);
            redraw();
            if (!creditedRef.current) {
              creditedRef.current = true;
              onCreditStroke();
            }
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            strokesRef.current[strokesRef.current.length - 1].push(getPoint(e));
            redraw();
          }}
          onPointerUp={() => {
            drawingRef.current = false;
          }}
          onPointerCancel={() => {
            drawingRef.current = false;
          }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5">
          {([
            ['ink', 'var(--ink)'],
            ['accent', 'var(--accent)'],
            ['indigo', 'var(--indigo)'],
          ] as const).map(([cId, cssVar]) => (
            <button
              key={cId}
              type="button"
              onClick={() => setColor(cId)}
              aria-label={`${cId} ink`}
              className={`w-6 h-6 rounded-full border-2 ${color === cId ? 'border-[var(--ink)] scale-110' : 'border-[var(--line)]'}`}
              style={{ background: cssVar }}
            />
          ))}
          <button
            type="button"
            onClick={() => setGrid((g) => (g === 'genko' ? 'blank' : 'genko'))}
            className="px-2.5 py-1 rounded-lg border border-[var(--line)] text-xs"
          >
            Grid
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              strokesRef.current.pop();
              redraw();
            }}
            className="px-2.5 py-1 rounded-lg border border-[var(--line)] text-xs"
          >
            ↩ Undo
          </button>
          <button
            type="button"
            onClick={() => {
              strokesRef.current = [];
              redraw();
            }}
            className="px-2.5 py-1 rounded-lg border border-[var(--line)] text-xs"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() =>
              setGhostMode((m) => (m === 'show' ? 'hide' : m === 'hide' ? 'compare' : 'show'))
            }
            className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold"
          >
            {ghostMode === 'show' ? 'Hide Guide' : ghostMode === 'hide' ? 'Reveal' : 'Normal'}
          </button>
          <button
            type="button"
            onClick={() => {
              onMarkDone(char, !!ks);
              if (navList.length > 1) {
                onChangeChar(navList[(navIdx + 1) % navList.length]);
              }
            }}
            className="px-3 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
          >
            ✓ Practiced (+3 XP)
          </button>
        </div>
      </div>
    </div>
  );
};

/* 7. FLASHCARDS */
const FlashcardsContent: React.FC<{
  state: AppState;
  onClose: () => void;
  onRate: (kanji: string, ok: boolean) => void;
}> = ({ state, onClose, onRate }) => {
  const list = useMemo<WordEntry[]>(() => {
    const due = getDueWords(state);
    return due.length ? due : shuffle(getAllWords(state)).slice(0, 20);
  }, []);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const soundEnabled = state.snd !== false;

  if (idx >= list.length) {
    return (
      <div className="space-y-4">
        <ModalHeader title="🃏 Session Complete!" onClose={onClose} />
        <p className="text-sm text-[var(--mute)]">
          Nice work reviewing your flashcards. Your SRS boxes have been updated.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm"
        >
          Done
        </button>
      </div>
    );
  }

  const w = list[idx];
  return (
    <div className="space-y-4">
      <ModalHeader
        title="🃏 Study Flashcards"
        subtitle={`Card ${idx + 1} of ${list.length} · ${w.level}`}
        onClose={onClose}
      />

      <button
        type="button"
        onClick={() => {
          if (!flipped) speakJapanese(w.reading, { enabled: soundEnabled });
          setFlipped((f) => !f);
        }}
        className="w-full min-h-[210px] p-6 rounded-2xl border-2 border-[var(--line)] hover:border-[var(--accent)] bg-[var(--surf-soft)] flex flex-col items-center justify-center text-center space-y-2"
      >
        <div className="jp text-5xl font-bold" lang="ja">
          {w.kanji}
        </div>
        {flipped ? (
          <>
            <div className="jp text-xl text-[var(--accent)] font-semibold" lang="ja">
              {w.reading}
            </div>
            <PitchAccentBadge reading={w.reading} pattern={w.pitch ?? PITCH[w.reading]} />
            <div className="font-bold text-lg">{w.meaning}</div>
            {w.mnemonic && <div className="text-xs text-[var(--mute)]">💡 {w.mnemonic}</div>}
          </>
        ) : (
          <div className="text-xs text-[var(--mute)] pt-2">Tap card to reveal reading & meaning</div>
        )}
      </button>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => speakJapanese(w.reading, { enabled: soundEnabled })}
          className="px-4 py-2 rounded-xl border border-[var(--line)] text-xs font-semibold"
        >
          🔊 Hear
        </button>
        {flipped ? (
          <>
            <button
              type="button"
              onClick={() => {
                onRate(w.kanji, false);
                setIdx((i) => i + 1);
                setFlipped(false);
              }}
              className="flex-1 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold"
            >
              Again (Box 1)
            </button>
            <button
              type="button"
              onClick={() => {
                onRate(w.kanji, true);
                setIdx((i) => i + 1);
                setFlipped(false);
              }}
              className="flex-1 py-2 rounded-xl bg-[var(--ok)] text-white text-xs font-semibold"
            >
              Good ✓
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              speakJapanese(w.reading, { enabled: soundEnabled });
              setFlipped(true);
            }}
            className="flex-1 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
          >
            Reveal Answer
          </button>
        )}
      </div>
    </div>
  );
};

/* 8. PACK INSPECTOR */
const PackContent: React.FC<{
  idx: number;
  state: AppState;
  onClose: () => void;
  onOpenPad: (c: string) => void;
  onDrillPack: (idx: number) => void;
}> = ({ idx, state, onClose, onOpenPad, onDrillPack }) => {
  const pk = KANJI_PACKS[idx] || KANJI_PACKS[0];
  const chars = [...pk[1]];
  return (
    <div className="space-y-4">
      <ModalHeader
        title={`${pk[0]} Pack (${pk[2]})`}
        subtitle="Tap any kanji to inspect or practice drawing"
        onClose={onClose}
      />
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {chars.map((c) => {
          const w = BASE_WORDS.find((x) => x.kanji === c);
          const cnt = Math.min(3, state.km?.[c] || 0);
          return (
            <button
              key={c}
              type="button"
              onClick={() => onOpenPad(c)}
              className={`p-3 rounded-xl border text-center ${
                cnt >= 3
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                  : 'bg-[var(--surf-soft)] border-[var(--line)] hover:border-[var(--accent)]'
              }`}
            >
              <div className="jp text-2xl font-bold" lang="ja">
                {c}
              </div>
              <div className="text-[11px] truncate">{w ? w.meaning.split(' or ')[0] : ''}</div>
              <div className="text-[10px] mt-1 tracking-widest">
                {'●'.repeat(cnt)}
                {'○'.repeat(3 - cnt)}
              </div>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => {
          onClose();
          onDrillPack(idx);
        }}
        className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm"
      >
        🎯 Drill {pk[0]} Pack
      </button>
    </div>
  );
};

/* 9. ADD CUSTOM WORD */
const AddWordContent: React.FC<{
  onClose: () => void;
  onAdd: (kanji: string, reading: string, meaning: string) => void;
}> = ({ onClose, onAdd }) => {
  const [kanji, setKanji] = useState('');
  const [reading, setReading] = useState('');
  const [meaning, setMeaning] = useState('');

  return (
    <div className="space-y-4">
      <ModalHeader
        title="+ Add Custom Word"
        subtitle="Custom words join your SRS reviews, Flashcards, and Listening Drills automatically"
        onClose={onClose}
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!kanji.trim() || !reading.trim() || !meaning.trim()) return;
          onAdd(kanji.trim(), reading.trim(), meaning.trim());
        }}
        className="space-y-3"
      >
        <input
          type="text"
          value={kanji}
          onChange={(e) => setKanji(e.target.value)}
          placeholder="Japanese word (e.g. 桜 or ありがとう)"
          required
          className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-sm"
        />
        <input
          type="text"
          value={reading}
          onChange={(e) => setReading(e.target.value)}
          placeholder="Hiragana reading (e.g. さくら)"
          required
          className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-sm"
        />
        <input
          type="text"
          value={meaning}
          onChange={(e) => setMeaning(e.target.value)}
          placeholder="English meaning (e.g. cherry blossom)"
          required
          className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-sm"
        />
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm"
        >
          Save to My Words
        </button>
      </form>
    </div>
  );
};
