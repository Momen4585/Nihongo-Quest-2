import { DEFAULT_QUESTS, LEVELS, SKILLS, TROPHIES } from '../data/curriculum';
import { KANJI_PACKS, STROKE_COUNTS } from '../data/kanji';
import { SCOPE_SETS, SETS } from '../data/kana';
import { BASE_WORDS, EXAMPLES } from '../data/vocabulary';
import type {
  AppState,
  DayLog,
  DrillMode,
  DrillQuestion,
  JlptFilter,
  KanaSetKey,
  WordEntry,
} from '../types';
import { GRAMMAR_BANK, CONJUGATIONS } from '../data/curriculum';

export const DEFAULT_STATE = (): AppState => ({
  days: {},
  boss: {},
  tests: {},
  kana: { h: {}, k: {}, d: {}, e: {}, y: {}, z: {} },
  km: {},
  sr: {},
  dc: {},
  miss: {},
  mast: {},
  bd: {},
  stDone: {},
  custom: [],
  kanjiMast: {},
  pitchMastered: {},
  mockBest: 0,
  mockPass: false,
  remOn: false,
  remTime: '20:00',
  theme: '',
  claimed: 0,
  lv: 0,
  goal: 30,
  rewards: [
    'A Japanese snack',
    'One hour of a favorite game',
    'Dinner at a Japanese restaurant',
    'A new notebook or manga',
  ],
  snd: true,
  aa: true,
  hr: false,
  sc: 'b',
  pi: 0,
  v: 3,
});

export function dateKey(d: Date = new Date()): string {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

export function weekKey(d: Date = new Date()): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return dateKey(x);
}

export function getDayLog(state: AppState, k: string): DayLog {
  const d = state.days[k] || (state.days[k] = { q: [0, 0, 0], x: 0, m: {} });
  d.m = d.m || {};
  return d;
}

export function dayXp(d?: DayLog): number {
  if (!d) return 0;
  return d.q.reduce((a, v, i) => a + (v ? DEFAULT_QUESTS[i][2] : 0), 0) + (d.x || 0);
}

export function countCollectedKana(state: AppState): number {
  return (
    Object.keys(state.kana.h || {}).length +
    Object.keys(state.kana.k || {}).length +
    Object.keys(state.kana.d || {}).length +
    Object.keys(state.kana.e || {}).length +
    Object.keys(state.kana.y || {}).length +
    Object.keys(state.kana.z || {}).length
  );
}

export function totalXp(state: AppState): number {
  let t =
    countCollectedKana(state) * 2 +
    Object.values(state.tests || {}).filter(Boolean).length * 50 +
    Object.values(state.boss || {}).filter(Boolean).length * 100 +
    Object.keys(state.stDone || {}).length * 15 +
    Object.keys(state.pitchMastered || {}).length * 10;
  for (const k in state.days) {
    t += dayXp(state.days[k]);
  }
  return t;
}

export function computeStreak(state: AppState, refDate: Date = new Date()): {
  cur: number;
  best: number;
  freeze: boolean;
} {
  const ks = Object.keys(state.days)
    .filter((k) => dayXp(state.days[k]) > 0)
    .sort();
  const tk = dateKey(refDate);
  let cur = 0;
  let best = 0;
  const used: Record<string, number> = {};
  if (ks.length) {
    const [y, m, dd] = ks[0].split('-');
    for (
      let d = new Date(+y, +m - 1, +dd);
      dateKey(d) <= tk;
      d.setDate(d.getDate() + 1)
    ) {
      const k = dateKey(d);
      const v = state.days[k];
      if (v && dayXp(v) > 0) {
        cur++;
        best = Math.max(best, cur);
      } else if (k !== tk) {
        const w = weekKey(d);
        if (!used[w]) used[w] = 1;
        else cur = 0;
      }
    }
  }
  return { cur, best, freeze: !used[weekKey(refDate)] };
}

export function dailyChallengeStreak(state: AppState, refDate: Date = new Date()): number {
  let n = 0;
  const d = new Date(refDate);
  if (state.dc?.[dateKey(d)] == null) d.setDate(d.getDate() - 1);
  while (state.dc?.[dateKey(d)] != null) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function packMasteredCount(state: AppState, packChars: string): number {
  return [...packChars].filter((c) => (state.km?.[c] || 0) >= 3).length;
}

export function levelIndex(xp: number, tests: Record<number, number>): number {
  let i = 0;
  for (let j = 1; j < LEVELS.length; j++) {
    if (xp >= LEVELS[j].xp && tests[j - 1]) i = j;
    else break;
  }
  return i;
}

export function computeStats(state: AppState) {
  let mins = 0;
  let out = 0;
  let perfect = 0;
  const per: Record<string, number> = {};
  for (const k in state.days) {
    const d = state.days[k];
    if (d.q?.every(Boolean)) perfect++;
    for (const s in d.m || {}) {
      mins += d.m[s];
      per[s] = (per[s] || 0) + d.m[s];
      if (s === 'speak' || s === 'write') out += d.m[s];
    }
  }
  const streak = computeStreak(state);
  const xp = totalXp(state);
  return {
    xp,
    mins,
    out,
    perfect,
    per,
    ...streak,
    kh: Object.keys(state.kana.h || {}).length,
    kk: Object.keys(state.kana.k || {}).length,
    nk: countCollectedKana(state),
    bosses: Object.values(state.boss || {}).filter(Boolean).length,
  };
}

export function getAllWords(state: AppState): WordEntry[] {
  const custom: WordEntry[] = (state.custom || []).map(([kanji, reading, meaning]) => ({
    kanji,
    reading,
    meaning,
    level: 'Custom',
  }));
  return [...custom, ...BASE_WORDS];
}

export function getFilteredWords(state: AppState, jlpt: JlptFilter): WordEntry[] {
  const all = getAllWords(state);
  return jlpt === 'all' ? all : all.filter((w) => w.level === jlpt);
}

export function getDueWords(state: AppState): WordEntry[] {
  const td = dateKey();
  return getAllWords(state).filter((w) => state.sr?.[w.kanji] && state.sr[w.kanji].d <= td);
}

export function updateSrs(
  state: AppState,
  wordKey: string,
  ok: boolean,
  todayStr: string = dateKey()
): { prev: number; next: number; days: number | null } {
  state.sr = state.sr || {};
  const prev = state.sr[wordKey] ? state.sr[wordKey].b : 0;
  const entry = state.sr[wordKey] || { b: 0, d: todayStr };
  if (ok && entry.d && entry.d > todayStr) {
    return { prev, next: entry.b, days: null };
  }
  const nextBox = ok ? Math.min(5, entry.b + 1) : 1;
  const days = ok ? [0, 1, 2, 4, 8, 16][nextBox] : 0;
  const nextDate = new Date(Date.now() + days * 864e5);
  state.sr[wordKey] = { b: nextBox, d: dateKey(nextDate) };
  return { prev, next: nextBox, days };
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickWeightedWord(state: AppState, arr: WordEntry[]): WordEntry {
  const weights = arr.map((w) => 1 + Math.min(6, state.miss?.[w.kanji] || 0) * 2);
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < arr.length; i++) {
    r -= weights[i];
    if (r <= 0) return arr[i];
  }
  return arr[0];
}

export function buildDrillQuestion(
  state: AppState,
  mode: DrillMode,
  jlpt: JlptFilter
): DrillQuestion {
  const all = getAllWords(state);
  const pool = getFilteredWords(state, jlpt);
  const activePool = pool.length ? pool : all;

  if (mode === 'due') {
    const due = getDueWords(state);
    if (due.length) {
      const p = due[Math.floor(Math.random() * due.length)];
      return buildVocabQuestion(p, all, false);
    }
    return buildVocabQuestion(pickWeightedWord(state, activePool), all, false);
  }

  if (mode === 'vocab' || mode === 'kanji') {
    const src =
      mode === 'kanji'
        ? activePool.filter((w) => w.kanji.length === 1 && !/[ぁ-ん]/.test(w.kanji))
        : activePool;
    const p = pickWeightedWord(state, src.length ? src : activePool);
    return buildVocabQuestion(p, all, false);
  }

  if (mode === 'listen') {
    const p = pickWeightedWord(state, activePool);
    return buildVocabQuestion(p, all, true);
  }

  if (mode === 'conj') {
    const cPool =
      jlpt === 'all' || jlpt === 'Custom'
        ? CONJUGATIONS
        : CONJUGATIONS.filter((c) => c.level === jlpt);
    const src = cPool.length ? cPool : CONJUGATIONS;
    const c = src[Math.floor(Math.random() * src.length)];
    return {
      c: c.base,
      r: c.answer,
      baseR: c.reading,
      form: c.form,
      a: c.answer,
      k: `${c.base}:${c.form}`,
      h: c.hint,
      lvl: c.level,
      cj: true,
      o: shuffle([c.answer, ...c.distractors]),
      prompt: `Conjugate to ${c.form}`,
    };
  }

  if (mode === 'gram') {
    const gPool =
      jlpt === 'all' || jlpt === 'Custom'
        ? GRAMMAR_BANK
        : GRAMMAR_BANK.filter((g) => g.level === jlpt);
    const src = gPool.length ? gPool : GRAMMAR_BANK;
    const g = src[Math.floor(Math.random() * src.length)];
    return {
      c: g.sentence,
      a: g.answer,
      o: shuffle([g.answer, ...g.distractors]),
      k: g.sentence,
      gm: true,
      r: g.sentence.replace('＿', g.answer),
      e: g.english,
      h: g.hint,
      lvl: g.level,
      prompt: 'Choose the missing grammar / particle',
    };
  }

  if (mode === 'sent') {
    const ks = Object.keys(EXAMPLES);
    const k = ks[Math.floor(Math.random() * ks.length)];
    const ans = EXAMPLES[k][0];
    const o = new Set([ans]);
    while (o.size < 4) o.add(EXAMPLES[ks[Math.floor(Math.random() * ks.length)]][0]);
    return {
      c: EXAMPLES[k][1],
      r: ans,
      a: ans,
      k,
      sn: true,
      o: shuffle([...o]),
      prompt: 'Match the Japanese sentence',
    };
  }

  if (mode === 'pack') {
    const pk = KANJI_PACKS[state.pi || 0] || KANJI_PACKS[0];
    const chars = [...pk[1]];
    const ws = BASE_WORDS.filter((w) => chars.includes(w.kanji));
    const w = pickWeightedWord(state, ws.length ? ws : BASE_WORDS);
    const st = STROKE_COUNTS[w.kanji];
    if (st && Math.random() < 0.28) {
      const o = new Set([st]);
      while (o.size < 4) o.add(Math.max(1, st + Math.floor(Math.random() * 7) - 3));
      return {
        c: w.kanji,
        r: w.reading,
        a: String(st),
        k: w.kanji,
        lvl: w.level,
        st: true,
        o: shuffle([...o]).map(String),
        prompt: 'How many strokes?',
      };
    }
    return buildVocabQuestion(w, all, false);
  }

  if (mode === 'weak') {
    const ks = Object.keys(state.miss || {}).filter((k) => (state.miss?.[k] || 0) > 0);
    if (ks.length) {
      const k = ks[Math.floor(Math.random() * ks.length)];
      const found = all.find((x) => x.kanji === k);
      if (found) return buildVocabQuestion(found, all, false);
      for (const g of Object.keys(SETS) as KanaSetKey[]) {
        const idx = SETS[g][0].indexOf(k);
        if (idx >= 0) return buildKanaQuestion(state, false, [k, idx, g]);
      }
    }
  }

  if (mode === 'daily' && Math.random() < 0.5) {
    return buildVocabQuestion(pickWeightedWord(state, activePool), all, false);
  }

  return buildKanaQuestion(state, mode === 'rev');
}

function buildVocabQuestion(p: WordEntry, all: WordEntry[], isListening: boolean): DrillQuestion {
  const o = new Set([p.meaning]);
  while (o.size < 4) {
    o.add(all[Math.floor(Math.random() * all.length)].meaning);
  }
  return {
    c: p.kanji,
    r: p.reading,
    a: p.meaning,
    k: p.kanji,
    lvl: p.level,
    ls: isListening,
    o: shuffle([...o]),
    prompt: isListening ? 'Listen carefully and choose the meaning' : 'Choose the meaning',
  };
}

function buildKanaQuestion(
  state: AppState,
  reverse: boolean,
  forced?: [string, number, KanaSetKey]
): DrillQuestion {
  let pool: [string, number, KanaSetKey][] = [];
  for (const g of SCOPE_SETS[state.sc || 'b']) {
    SETS[g][0].forEach((c, i) => pool.push([c, i, g]));
  }
  const uncollected = pool.filter((x) => !state.kana[x[2]]?.[x[1]]);
  if (uncollected.length && Math.random() < 0.7) pool = uncollected;

  const p = forced || pool[Math.floor(Math.random() * pool.length)];
  const chars = SETS[p[2]][0];
  const romaji = SETS[p[2]][1];
  const answer = reverse ? p[0] : romaji[p[1]];
  const o = new Set([answer]);
  while (o.size < 4) {
    const j = Math.floor(Math.random() * chars.length);
    o.add(reverse ? chars[j] : romaji[j]);
  }
  return {
    c: reverse ? romaji[p[1]] : p[0],
    a: answer,
    k: p[0],
    g: p[2],
    i: p[1],
    o: shuffle([...o]),
    prompt: reverse ? 'Select the matching kana' : 'Select the romaji reading',
  };
}

export function checkTypedAnswer(input: string, q: DrillQuestion): boolean {
  const v = input.trim().toLowerCase();
  if (!v) return false;
  if (v === q.a.toLowerCase()) return true;
  if (q.r && v === q.r.toLowerCase()) return true;
  const parts = q.a
    .toLowerCase()
    .split(/\s+or\s+|,\s*/)
    .map((s) => s.replace(/^to\s+/, '').trim());
  const clean = v.replace(/^to\s+/, '').trim();
  return parts.some((p) => p === clean || p === v);
}

export function evaluateTrophies(state: AppState): number[] {
  const st = computeStats(state);
  const allWords = getAllWords(state);
  const srValues = Object.values(state.sr || {});
  const packMaxed = KANJI_PACKS.some(
    (p) => packMasteredCount(state, p[1]) >= p[1].length
  );
  const countLevelStudied = (lvl: string) =>
    allWords.filter((w) => w.level === lvl && state.sr?.[w.kanji]).length;

  const payload = {
    xp: st.xp,
    kh: st.kh,
    kk: st.kk,
    best: st.best,
    bosses: st.bosses,
    perfect: st.perfect,
    mins: st.mins,
    out: st.out,
    nk: st.nk,
    srValues,
    srCount: Object.keys(state.sr || {}).length,
    dcStreak: dailyChallengeStreak(state),
    packMaxed,
    storiesDone: Object.keys(state.stDone || {}).length,
    kanjiMastCount: Object.values(state.kanjiMast || {}).filter((v) => v >= 3).length,
    pitchMasteredCount: Object.keys(state.pitchMastered || {}).length,
    customCount: (state.custom || []).length,
    vc: state.vc || 0,
    gc: state.gc || 0,
    lc: state.lc || 0,
    cc: state.cc || 0,
    wc: state.wc || 0,
    fc: state.fc || 0,
    sprint: state.sprint || 0,
    mockPass: !!state.mockPass,
    n4Studied: countLevelStudied('N4'),
    n3Studied: countLevelStudied('N3'),
    n2Studied: countLevelStudied('N2'),
    n1Studied: countLevelStudied('N1'),
  };

  const newlyUnlocked: number[] = [];
  TROPHIES.forEach((t, idx) => {
    if (t.check(payload) && !state.bd[idx]) {
      state.bd[idx] = 1;
      newlyUnlocked.push(idx);
    }
  });
  return newlyUnlocked;
}

export function loadState(): AppState {
  const def = DEFAULT_STATE();
  try {
    const raw = localStorage.getItem('nq2');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...def,
        ...parsed,
        kana: { ...def.kana, ...(parsed.kana || {}) },
      };
    }
  } catch {
    // ignore storage errors
  }
  return def;
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem('nq2', JSON.stringify(state));
  } catch {
    // ignore quota/private mode errors
  }
}

export { SKILLS };
