import React, { useRef, useState } from 'react';
import { DEFAULT_QUESTS } from '../data/curriculum';
import type { AppState } from '../types';
import { getVoiceEngineLabel, speakJapanese } from '../utils/audio';
import { dateKey } from '../utils/storage';

interface SetupViewProps {
  state: AppState;
  onUpdate: (patch: Partial<AppState>) => void;
  onImportJson: (jsonStr: string) => void;
  onResetAll: () => void;
  onToast: (msg: string) => void;
}

export const SetupView: React.FC<SetupViewProps> = ({
  state,
  onUpdate,
  onImportJson,
  onResetAll,
  onToast,
}) => {
  const [ioText, setIoText] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const questsText = DEFAULT_QUESTS.map((q, i) => {
    const custom = state.qn?.[i];
    return `${custom?.[0] || q[0]} | ${custom?.[0] ? custom?.[1] || '' : q[1]}`;
  }).join('\n');

  const handleDownloadBackup = () => {
    onUpdate({ bk: dateKey() });
    const blob = new Blob([JSON.stringify({ ...state, bk: dateKey() }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nihongo-quest-backup-${dateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('Backup downloaded');
  };

  const handleDownloadHtml = async () => {
    if (window.location.protocol === 'file:') {
      onToast('Already running from the standalone HTML file!');
      return;
    }
    try {
      const res = await fetch('/Nihongo-Quest-N5-N1.html');
      if (!res.ok) throw new Error('HTML bundle not found');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Nihongo-Quest-N5-N1.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onToast('Standalone HTML downloaded!');
    } catch {
      onToast('Could not download standalone HTML bundle');
    }
  };

  const handleCopyJson = async () => {
    const json = JSON.stringify({ ...state, bk: dateKey() });
    setIoText(json);
    onUpdate({ bk: dateKey() });
    try {
      await navigator.clipboard.writeText(json);
      onToast('Backup copied to clipboard');
    } catch {
      onToast('JSON placed in box below — copy manually');
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-4">
          <h2 className="font-bold text-base text-[var(--ink)]">Study Preferences</h2>

          <div>
            <label htmlFor="selGoal" className="block text-xs font-semibold text-[var(--mute)] mb-1">
              Daily XP Goal
            </label>
            <select
              id="selGoal"
              value={state.goal}
              onChange={(e) => onUpdate({ goal: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-sm"
            >
              {[20, 30, 40, 60, 80].map((g) => (
                <option key={g} value={g}>
                  {g} XP / day
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="selScope" className="block text-xs font-semibold text-[var(--mute)] mb-1">
              Kana Drill Scope
            </label>
            <select
              id="selScope"
              value={state.sc || 'b'}
              onChange={(e) => onUpdate({ sc: e.target.value as AppState['sc'] })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-sm"
            >
              <option value="b">Basic hiragana & katakana</option>
              <option value="h">All hiragana (basic, voiced, combos)</option>
              <option value="k">All katakana (basic, voiced, combos)</option>
              <option value="a">Everything (all 208 kana)</option>
            </select>
          </div>

          <div>
            <label htmlFor="selTheme" className="block text-xs font-semibold text-[var(--mute)] mb-1">
              Appearance
            </label>
            <select
              id="selTheme"
              value={state.theme || ''}
              onChange={(e) => onUpdate({ theme: e.target.value as AppState['theme'] })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-sm"
            >
              <option value="">Match system</option>
              <option value="light">Light (Washi Paper)</option>
              <option value="dark">Dark (Midnight Indigo)</option>
            </select>
          </div>
        </section>

        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-base text-[var(--ink)]">Japanese Voice & Audio</h2>

          <label className="flex items-start gap-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={state.snd !== false}
              onChange={(e) => onUpdate({ snd: e.target.checked })}
              className="mt-0.5 w-5 h-5 accent-[var(--accent)]"
            />
            <div>
              <div className="text-sm font-semibold">Japanese Voice, Pitch Tones & Haptics</div>
              <div className="text-xs text-[var(--mute)]">Engine: {getVoiceEngineLabel()}</div>
            </div>
          </label>

          <label className="flex items-start gap-3 py-2 border-t border-[var(--line)] cursor-pointer">
            <input
              type="checkbox"
              checked={state.aa !== false}
              onChange={(e) => onUpdate({ aa: e.target.checked })}
              className="mt-0.5 w-5 h-5 accent-[var(--accent)]"
            />
            <div>
              <div className="text-sm font-semibold">Auto-advance after drill answer</div>
              <div className="text-xs text-[var(--mute)]">Turn off to read pitch diagrams and mnemonics at your own pace.</div>
            </div>
          </label>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                speakJapanese('こんにちは。日本語クエストへようこそ！', { enabled: state.snd !== false });
                onToast('Playing Japanese voice sample');
              }}
              className="px-4 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold"
            >
              🔊 Test Japanese Voice
            </button>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-2">
          <h2 className="font-bold text-base text-[var(--ink)]">Daily Quests</h2>
          <textarea
            aria-label="Daily quests, one per line"
            defaultValue={questsText}
            onBlur={(e) => {
              const qn = e.target.value
                .split('\n')
                .slice(0, 3)
                .map((l) => l.split('|').map((x) => x.trim()));
              onUpdate({ qn });
            }}
            className="w-full min-h-[100px] p-3 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-sm"
          />
          <p className="text-xs text-[var(--mute)]">3 lines formatted as Title | Subtitle. XP stays 10, 10, 20.</p>
        </section>

        <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-2">
          <h2 className="font-bold text-base text-[var(--ink)]">500-XP Rewards</h2>
          <textarea
            aria-label="Rewards, one per line"
            defaultValue={state.rewards.join('\n')}
            onBlur={(e) => {
              const rewards = e.target.value
                .split('\n')
                .map((x) => x.trim())
                .filter(Boolean);
              onUpdate({ rewards });
            }}
            className="w-full min-h-[100px] p-3 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-sm"
          />
          <p className="text-xs text-[var(--mute)]">One reward per line. They rotate every 500 XP.</p>
        </section>
      </div>

      <section className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-bold text-base text-[var(--ink)]">Backup, Export & Restore</h2>
          <span className="text-xs text-[var(--mute)]">Last backup: {state.bk || 'never'}</span>
        </div>
        <p className="text-xs text-[var(--mute)]">
          100% compatible with Nihongo Quest backups. Download a self-contained single HTML file to edit or run offline, or export JSON progress.
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="download-html-btn"
            onClick={handleDownloadHtml}
            className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold whitespace-nowrap shrink-0"
          >
            ⬇ Download Single-File .html
          </button>
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold whitespace-nowrap shrink-0"
          >
            ⬇ Download .json
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold whitespace-nowrap shrink-0"
          >
            ⬆ Import .json file
          </button>
          <button
            type="button"
            onClick={handleCopyJson}
            className="px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold whitespace-nowrap shrink-0"
          >
            📋 Copy JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const r = new FileReader();
              r.onload = () => {
                onImportJson(String(r.result || ''));
              };
              r.readAsText(f);
              e.target.value = '';
            }}
          />
        </div>

        <textarea
          value={ioText}
          onChange={(e) => setIoText(e.target.value)}
          placeholder="Paste backup JSON here to restore..."
          aria-label="Backup JSON data"
          className="w-full min-h-[88px] p-3 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs mono"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (!ioText.trim()) {
                onToast('Paste backup JSON first');
                return;
              }
              onImportJson(ioText);
            }}
            className="px-4 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold"
          >
            Load Pasted JSON
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--bad)] font-semibold">Erase all XP & progress?</span>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--bad)] text-white text-xs font-semibold"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg border border-[var(--line)] text-xs"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3.5 py-2 rounded-xl border border-[var(--line)] text-xs font-semibold text-[var(--bad)]"
            >
              Reset All Progress
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
