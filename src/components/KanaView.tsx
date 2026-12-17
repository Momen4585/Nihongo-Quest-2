import React, { useState } from 'react';
import { GOJUON_MAP, H, K, R, SETS, VH, VK, VR, YH, YK, YR } from '../data/kana';
import type { AppState, KanaSetKey } from '../types';
import { countCollectedKana } from '../utils/storage';

interface KanaViewProps {
  state: AppState;
  onTapKana: (setKey: KanaSetKey, idx: number, mode: 'collect' | 'inspect') => void;
  onToggleHideRomaji: (checked: boolean) => void;
  onOpenPad: (char: string) => void;
  onDrillWeak: () => void;
}

export const KanaView: React.FC<KanaViewProps> = ({
  state,
  onTapKana,
  onToggleHideRomaji,
  onOpenPad,
  onDrillWeak,
}) => {
  const [kanaMode, setKanaMode] = useState<'collect' | 'inspect'>('collect');
  const [kanaTab, setKanaTab] = useState<'all' | 'h' | 'k' | 'v' | 'c'>('all');

  const collected = countCollectedKana(state);
  const pct = Math.round((collected / 208) * 100);
  const weakList = Object.entries(state.miss || {})
    .filter((e) => e[1] > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);

  const renderGojuon = (chars: string[], romaji: string[], setKey: KanaSetKey, title: string) => {
    const count = Object.keys(state.kana[setKey] || {}).length;
    return (
      <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-base text-[var(--ink)]">{title}</h3>
          <span className={`text-xs font-semibold tabular ${count === chars.length ? 'text-[var(--ok)]' : 'text-[var(--mute)]'}`}>
            {count}/{chars.length}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {GOJUON_MAP.map((idx, cellIdx) => {
            if (idx === null) {
              return (
                <div
                  key={`empty-${cellIdx}`}
                  className="rounded-xl border border-dashed border-[var(--line)] opacity-40"
                  aria-hidden="true"
                />
              );
            }
            const ch = chars[idx];
            const on = !!state.kana[setKey]?.[idx];
            return (
              <button
                key={`${setKey}-${idx}`}
                type="button"
                aria-pressed={on}
                onClick={() => onTapKana(setKey, idx, kanaMode)}
                className={`relative py-2.5 px-1 rounded-xl border text-center transition-colors ${
                  on
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                    : 'bg-[var(--surf-soft)] border-[var(--line)] text-[var(--mute)] hover:border-[var(--accent)]'
                }`}
              >
                <span className={`block jp text-2xl font-bold leading-tight ${on ? 'text-[var(--accent-ink)]' : 'text-[var(--ink)]'}`} lang="ja">
                  {ch}
                </span>
                <span className={`block text-xs mt-0.5 ${state.hr ? 'invisible' : ''}`}>
                  {romaji[idx]}
                </span>
                {on && (
                  <span className="absolute top-1 right-1.5 text-[10px] font-bold">✓</span>
                )}
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  const renderSimpleGrid = (
    chars: string[],
    romaji: string[],
    setKey: KanaSetKey,
    title: string,
    cols3: boolean
  ) => {
    const count = Object.keys(state.kana[setKey] || {}).length;
    return (
      <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-base text-[var(--ink)]">{title}</h3>
          <span className={`text-xs font-semibold tabular ${count === chars.length ? 'text-[var(--ok)]' : 'text-[var(--mute)]'}`}>
            {count}/{chars.length}
          </span>
        </div>
        <div className={`grid gap-2 ${cols3 ? 'grid-cols-3' : 'grid-cols-5'}`}>
          {chars.map((ch, idx) => {
            const on = !!state.kana[setKey]?.[idx];
            return (
              <button
                key={`${setKey}-${idx}`}
                type="button"
                aria-pressed={on}
                onClick={() => onTapKana(setKey, idx, kanaMode)}
                className={`relative py-2.5 px-1 rounded-xl border text-center transition-colors ${
                  on
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                    : 'bg-[var(--surf-soft)] border-[var(--line)] text-[var(--mute)] hover:border-[var(--accent)]'
                }`}
              >
                <span className={`block jp text-2xl font-bold leading-tight ${on ? 'text-[var(--accent-ink)]' : 'text-[var(--ink)]'}`} lang="ja">
                  {ch}
                </span>
                <span className={`block text-xs mt-0.5 ${state.hr ? 'invisible' : ''}`}>
                  {romaji[idx]}
                </span>
                {on && (
                  <span className="absolute top-1 right-1.5 text-[10px] font-bold">✓</span>
                )}
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-4">
      <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--ink)]">Kana Collection</h2>
            <p className="text-xs text-[var(--mute)] tabular">
              {collected} of 208 collected ({pct}%) · +2 XP each · Tap any kana to hear pronunciation
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-[var(--bg-elev)] gap-1">
            <button
              type="button"
              onClick={() => setKanaMode('collect')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                kanaMode === 'collect' ? 'bg-[var(--surf)] text-[var(--ink)] shadow-sm' : 'text-[var(--mute)]'
              }`}
            >
              ✓ Collect
            </button>
            <button
              type="button"
              onClick={() => setKanaMode('inspect')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                kanaMode === 'inspect' ? 'bg-[var(--surf)] text-[var(--ink)] shadow-sm' : 'text-[var(--mute)]'
              }`}
            >
              ✍️ Listen & Draw
            </button>
          </div>
        </div>

        <div className="h-2.5 bg-[var(--bar)] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--gold)] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {([
              ['all', 'All'],
              ['h', 'Hiragana'],
              ['k', 'Katakana'],
              ['v', 'Voiced'],
              ['c', 'Combos'],
            ] as const).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setKanaTab(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 ${
                  kanaTab === id
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                    : 'bg-[var(--surf-soft)] border-[var(--line)] text-[var(--ink-2)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--ink-2)] cursor-pointer">
            <input
              type="checkbox"
              checked={!!state.hr}
              onChange={(e) => onToggleHideRomaji(e.target.checked)}
              className="w-4 h-4 accent-[var(--accent)]"
            />
            Hide romaji
          </label>
        </div>
      </section>

      {(kanaTab === 'all' || kanaTab === 'h') && renderGojuon(H, R, 'h', 'Hiragana (Gojūon)')}
      {(kanaTab === 'all' || kanaTab === 'k') && renderGojuon(K, R, 'k', 'Katakana (Gojūon)')}
      {(kanaTab === 'all' || kanaTab === 'v') && (
        <>
          {renderSimpleGrid(VH, VR, 'd', 'Hiragana Voiced (Dakuten)', false)}
          {renderSimpleGrid(VK, VR, 'e', 'Katakana Voiced (Dakuten)', false)}
        </>
      )}
      {(kanaTab === 'all' || kanaTab === 'c') && (
        <>
          {renderSimpleGrid(YH, YR, 'y', 'Hiragana Combos (Yōon)', true)}
          {renderSimpleGrid(YK, YR, 'z', 'Katakana Combos (Yōon)', true)}
        </>
      )}

      {weakList.length > 0 && (
        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-[var(--ink)]">Weak Spots</h3>
            <button
              type="button"
              onClick={onDrillWeak}
              className="px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold"
            >
              Drill Weak Spots
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {weakList.map(([ch, misses]) => {
              const isKana = Object.values(SETS).some(([arr]) => arr.includes(ch));
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => onOpenPad(ch)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-sm jp font-semibold hover:border-[var(--accent)]"
                  title={`${isKana ? 'Kana' : 'Word'} missed ${misses} times`}
                >
                  {ch} <span className="text-xs text-[var(--mute)] tabular">×{misses}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
