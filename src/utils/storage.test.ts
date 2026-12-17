import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_STATE,
  buildDrillQuestion,
  checkTypedAnswer,
  computeStats,
  levelIndex,
  totalXp,
  updateSrs,
} from './storage';
import { BASE_WORDS } from '../data/vocabulary';
import { KANJI_STUDIO } from '../data/kanji';
import { LEVELS, STORIES } from '../data/curriculum';

test('curriculum covers all JLPT levels N5 through N1', () => {
  const wordLevels = new Set(BASE_WORDS.map((w) => w.level));
  for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1'] as const) {
    assert.ok(wordLevels.has(lvl), `Missing vocabulary for ${lvl}`);
    assert.ok(
      KANJI_STUDIO.some((k) => k.level === lvl),
      `Missing Kanji Studio entries for ${lvl}`
    );
    assert.ok(
      STORIES.some((s) => s.level === lvl),
      `Missing graded story for ${lvl}`
    );
  }
  assert.ok(LEVELS.some((l) => l.jlpt === 'N1'));
});

test('SRS scheduling advances boxes and resets on miss', () => {
  const state = DEFAULT_STATE();
  const r1 = updateSrs(state, '日本', true, '2026-12-17');
  assert.equal(r1.next, 1);

  // Force review date to today to test progression
  state.sr['日本'].d = '2026-12-17';
  const r2 = updateSrs(state, '日本', true, '2026-12-17');
  assert.equal(r2.next, 2);

  const rMiss = updateSrs(state, '日本', false, '2026-12-17');
  assert.equal(rMiss.next, 1);
});

test('XP and level progression advance properly through N5–N1', () => {
  const state = DEFAULT_STATE();
  state.kana.h[0] = 1; // +2 XP
  state.tests[0] = 1; // +50 XP
  state.pitchMastered['雨'] = 92; // +10 XP
  const xp = totalXp(state);
  assert.equal(xp, 62);
  assert.equal(levelIndex(xp, state.tests), 0);

  // Grant enough XP + tests to reach N5 Challenger (index 5)
  state.days['2026-12-17'] = { q: [1, 1, 1], x: 1600, m: { speak: 30 } };
  for (let i = 0; i < 5; i++) state.tests[i] = 1;
  const stats = computeStats(state);
  assert.ok(stats.xp >= 1500);
  assert.equal(levelIndex(stats.xp, state.tests), 5);
});

test('buildDrillQuestion respects JLPT N1/N3 filters and checkTypedAnswer matches variants', () => {
  const state = DEFAULT_STATE();
  const n1q = buildDrillQuestion(state, 'vocab', 'N1');
  assert.equal(n1q.lvl, 'N1');
  assert.equal(n1q.o.length, 4);

  const gramN2 = buildDrillQuestion(state, 'gram', 'N2');
  assert.equal(gramN2.lvl, 'N2');

  assert.equal(
    checkTypedAnswer('eat', { c: '食べる', r: 'たべる', a: 'to eat', k: '食べる', o: [], prompt: '' }),
    true
  );
  assert.equal(
    checkTypedAnswer('たべる', { c: '食べる', r: 'たべる', a: 'to eat', k: '食べる', o: [], prompt: '' }),
    true
  );
});
