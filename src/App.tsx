import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Flame,
  Home,
  Mic,
  Moon,
  Settings,
  Snowflake,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LEVELS, SKILLS, TROPHIES } from './data/curriculum';
import { SETS } from './data/kana';
import type {
  AppState,
  DrillMode,
  DrillQuestion,
  JlptFilter,
  KanaSetKey,
  TabId,
} from './types';
import {
  launchConfetti,
  playChime,
  playTone,
  speakJapanese,
  stopSpeech,
  triggerHaptic,
} from './utils/audio';
import {
  DEFAULT_STATE,
  buildDrillQuestion,
  checkTypedAnswer,
  computeStats,
  dateKey,
  dayXp,
  evaluateTrophies,
  getDayLog,
  getDueWords,
  levelIndex,
  loadState,
  saveState,
  updateSrs,
  weekKey,
} from './utils/storage';
import { TodayView } from './components/TodayView';
import { DrillView } from './components/DrillView';
import { VoicePitchLab } from './components/VoicePitchLab';
import { KanaView } from './components/KanaView';
import { PathView } from './components/PathView';
import { TrophiesView } from './components/TrophiesView';
import { SetupView } from './components/SetupView';
import { Modals, type ActiveModal } from './components/Modals';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [tab, setTab] = useState<TabId>('today');
  const [modal, setModal] = useState<ActiveModal>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Drill session state
  const [drillMode, setDrillMode] = useState<DrillMode>('kana');
  const [jlptFilter, setJlptFilter] = useState<JlptFilter>('all');
  const [question, setQuestion] = useState<DrillQuestion>(() =>
    buildDrillQuestion(loadState(), 'kana', 'all')
  );
  const [picked, setPicked] = useState<string | null>(null);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [rightCount, setRightCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [lastSrs, setLastSrs] = useState<{ prev: number; next: number; days: number | null } | null>(null);
  const [dailyChallenge, setDailyChallenge] = useState<{ on: boolean; n: number; s: number } | null>(null);
  const [sprint, setSprint] = useState<{ on: boolean; done: boolean; leftSec: number; score: number; endAt: number } | null>(null);
  const [typeMode, setTypeMode] = useState(false);
  const [slowVoice, setSlowVoice] = useState(false);
  const [timerTick, setTimerTick] = useState(0);

  const autoAdvTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2800);
  }, []);

  // Theme sync (.dark class on <html>)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = state.theme === 'dark' || (!state.theme && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [state.theme]);

  // Live timer tick
  useEffect(() => {
    if (!state.tm) return;
    const iv = window.setInterval(() => setTimerTick((t) => t + 1), 1000);
    return () => window.clearInterval(iv);
  }, [state.tm]);

  // Sprint countdown tick
  useEffect(() => {
    if (!sprint?.on) return;
    const iv = window.setInterval(() => {
      setSprint((prev) => {
        if (!prev || !prev.on) return prev;
        const left = Math.ceil((prev.endAt - Date.now()) / 1000);
        if (left <= 0) {
          commitState((draft) => {
            if (prev.score > (draft.sprint || 0)) {
              draft.sprint = prev.score;
              launchConfetti();
              showToast(`New sprint record: ${prev.score}!`);
            } else {
              showToast(`Time! Score: ${prev.score}`);
            }
          });
          return { ...prev, on: false, done: true, leftSec: 0 };
        }
        return { ...prev, leftSec: left };
      });
    }, 250);
    return () => window.clearInterval(iv);
  }, [sprint?.on]);

  const commitState = useCallback(
    (updater: (draft: AppState) => void) => {
      setState((prev) => {
        const draft: AppState = JSON.parse(JSON.stringify(prev));
        updater(draft);

        const stats = computeStats(draft);
        const newLvl = levelIndex(stats.xp, draft.tests);
        const msgs: string[] = [];
        let celebrate = false;

        if (newLvl > (draft.lv || 0)) {
          msgs.push(`Level up! ${LEVELS[newLvl].title}`);
          celebrate = true;
        }
        draft.lv = newLvl;

        const td = dateKey();
        if (dayXp(getDayLog(draft, td)) >= draft.goal && draft.gd !== td) {
          draft.gd = td;
          msgs.push('Daily goal met!');
          celebrate = true;
        }

        const newTrophies = evaluateTrophies(draft);
        newTrophies.forEach((idx) => {
          msgs.push(`${TROPHIES[idx].icon} ${TROPHIES[idx].title} unlocked`);
          celebrate = true;
        });

        saveState(draft);
        if (celebrate) launchConfetti();
        if (msgs.length) showToast(msgs.join(' · '));
        return draft;
      });
    },
    [showToast]
  );

  const stats = useMemo(() => computeStats(state), [state]);
  const curLvlIdx = levelIndex(stats.xp, state.tests);
  const curLvl = LEVELS[curLvlIdx];
  const nextLvl = LEVELS[curLvlIdx + 1];
  const lvlPct = nextLvl
    ? Math.min(100, Math.max(0, ((stats.xp - curLvl.xp) / (nextLvl.xp - curLvl.xp)) * 100))
    : 100;
  const dueCount = useMemo(() => getDueWords(state).length, [state]);
  const dcDone = state.dc?.[dateKey()] != null;

  const advanceQuestion = useCallback(
    (nextM: DrillMode = drillMode, nextJ: JlptFilter = jlptFilter, stateRef: AppState = state) => {
      if (autoAdvTimerRef.current) window.clearTimeout(autoAdvTimerRef.current);
      const q = buildDrillQuestion(stateRef, nextM, nextJ);
      setQuestion(q);
      setPicked(null);
      setLastSrs(null);
      if (nextM === 'listen' && q.r) {
        setTimeout(() => speakJapanese(q.r || q.k, { slow: slowVoice, enabled: stateRef.snd !== false }), 120);
      }
    },
    [drillMode, jlptFilter, state, slowVoice]
  );

  const handleDrillAnswer = useCallback(
    (val: string) => {
      if (picked !== null) return;
      setPicked(val);
      setTotalCount((c) => c + 1);

      const canType =
        typeMode &&
        !question.sn &&
        !question.gm &&
        !question.st &&
        !question.cj &&
        drillMode !== 'sprint' &&
        drillMode !== 'rev';
      const ok = canType ? checkTypedAnswer(val, question) : val === question.a;
      const soundOn = state.snd !== false;
      speakJapanese(question.r || question.k, { slow: slowVoice, enabled: soundOn });

      let nextCombo = ok ? combo + 1 : 0;
      setCombo(nextCombo);
      if (ok) {
        setRightCount((r) => r + 1);
        setBestCombo((b) => Math.max(b, nextCombo));
        playChime(nextCombo, soundOn);
        triggerHaptic(15, soundOn);
        if (nextCombo % 5 === 0) {
          launchConfetti();
          showToast(`🔥 ${nextCombo} in a row!`);
        }
      } else {
        playTone(190, 0.22, 'sawtooth', soundOn);
        triggerHaptic([40, 40, 40], soundOn);
      }

      if (drillMode === 'sprint' && sprint?.on && ok) {
        setSprint((sp) => (sp ? { ...sp, score: sp.score + 1 } : sp));
      }

      let srsFeedback: { prev: number; next: number; days: number | null } | null = null;
      commitState((draft) => {
        const d = getDayLog(draft, dateKey());
        draft.miss = draft.miss || {};
        draft.mast = draft.mast || {};
        draft.ta = (draft.ta || 0) + 1;

        if (ok) {
          draft.miss[question.k] = Math.max(0, (draft.miss[question.k] || 0) - 1);
          if (question.g && question.i !== undefined) {
            draft.mast[question.k] = (draft.mast[question.k] || 0) + 1;
            if (draft.mast[question.k] >= 3 && !draft.kana[question.g][question.i]) {
              draft.kana[question.g][question.i] = 1;
              showToast(`${question.k} collected! (+2 XP)`);
            }
          }
          if (drillMode === 'pack') {
            draft.km[question.k] = (draft.km[question.k] || 0) + 1;
          }
          draft.ca = (draft.ca || 0) + 1;
          if (question.gm) draft.gc = (draft.gc || 0) + 1;
          if (question.ls) draft.lc = (draft.lc || 0) + 1;
          if (question.cj) draft.cc = (draft.cc || 0) + 1;
          if (!question.g && !question.st && !question.sn && !question.gm && !question.cj) {
            draft.vc = (draft.vc || 0) + 1;
            srsFeedback = updateSrs(draft, question.k, true);
          }
          if ((d.dr || 0) < 20) {
            d.dr = (d.dr || 0) + 1;
            d.x += 1;
          }
        } else {
          if (!question.g && !question.st && !question.sn && !question.gm && !question.cj) {
            srsFeedback = updateSrs(draft, question.k, false);
          }
          if (!question.gm && !question.cj) {
            draft.miss[question.k] = (draft.miss[question.k] || 0) + 1;
          }
          if (question.g) draft.mast[question.k] = 0;
        }

        if (drillMode === 'daily' && dailyChallenge?.on) {
          const nextN = dailyChallenge.n + 1;
          const nextS = dailyChallenge.s + (ok ? 1 : 0);
          if (nextN >= 10) {
            draft.dc[dateKey()] = nextS;
            d.x += nextS >= 8 ? 10 : 5;
            showToast(`Daily 10 complete: ${nextS}/10!`);
            if (nextS >= 8) launchConfetti();
            setDailyChallenge({ on: false, n: nextN, s: nextS });
          } else {
            setDailyChallenge({ on: true, n: nextN, s: nextS });
          }
        }
      });
      setLastSrs(srsFeedback);

      if (state.aa !== false || (drillMode === 'sprint' && sprint?.on)) {
        const delay = sprint?.on ? (ok ? 220 : 520) : ok ? 750 : 1550;
        autoAdvTimerRef.current = window.setTimeout(() => {
          advanceQuestion(drillMode, jlptFilter);
        }, delay);
      }
    },
    [
      picked,
      typeMode,
      question,
      drillMode,
      state.snd,
      state.aa,
      slowVoice,
      combo,
      sprint,
      dailyChallenge,
      commitState,
      advanceQuestion,
      jlptFilter,
      showToast,
    ]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modal) {
        stopSpeech();
        setModal(null);
        return;
      }
      if (tab !== 'drill' || modal) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        speakJapanese(question.r || question.k, { slow: slowVoice, enabled: state.snd !== false });
        return;
      }
      if (picked !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          advanceQuestion();
        }
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= 4 && question.o[n - 1]) {
        handleDrillAnswer(question.o[n - 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, modal, picked, question, slowVoice, state.snd, advanceQuestion, handleDrillAnswer]);

  const switchToDrill = (m: DrillMode) => {
    setSprint(null);
    setDrillMode(m);
    setTab('drill');
    setCombo(0);
    advanceQuestion(m, jlptFilter);
    window.scrollTo(0, 0);
  };

  const navItems: { id: TabId; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'today', label: 'Today', icon: <Home className="w-4 h-4" />, badge: !dcDone ? '!' : undefined },
    { id: 'drill', label: 'Drill', icon: <BookOpen className="w-4 h-4" />, badge: dueCount ? String(dueCount) : undefined },
    {
      id: 'pitch',
      label: 'Pitch Lab',
      icon: <Mic className="w-4 h-4" />,
      badge: Object.keys(state.pitchMastered || {}).length
        ? String(Object.keys(state.pitchMastered || {}).length)
        : undefined,
    },
    { id: 'kana', label: 'Kana', icon: <span className="jp font-bold text-sm">あ</span>, badge: `${stats.nk}/208` },
    { id: 'path', label: 'Path', icon: <Compass className="w-4 h-4" /> },
    { id: 'trophies', label: 'Trophies', icon: <Trophy className="w-4 h-4" />, badge: `${Object.keys(state.bd || {}).length}/${TROPHIES.length}` },
    { id: 'setup', label: 'Setup', icon: <Settings className="w-4 h-4" /> },
  ];

  const themeIcon = state.theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />;

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-[290px_1fr]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col gap-3.5 sticky top-0 h-screen overflow-y-auto bg-[var(--surf)] border-r border-[var(--line)] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center jp font-bold text-lg shrink-0" lang="ja">
              日
            </div>
            <div className="min-w-0">
              <h1 className="jp text-sm font-bold leading-tight truncate">日本語クエスト</h1>
              <div className="text-[11px] text-[var(--mute)]">Nihongo Quest · N5–N1</div>
            </div>
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() =>
                commitState((d) => {
                  d.theme = d.theme === '' ? 'dark' : d.theme === 'dark' ? 'light' : '';
                })
              }
              aria-label="Switch theme"
              className="p-2 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] hover:border-[var(--accent)]"
            >
              {themeIcon}
            </button>
            <button
              type="button"
              onClick={() =>
                commitState((d) => {
                  d.snd = d.snd === false ? true : false;
                  showToast(d.snd ? 'Voice & sound enabled' : 'Muted');
                })
              }
              aria-label="Toggle sound"
              className="p-2 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] hover:border-[var(--accent)]"
            >
              {state.snd === false ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Hero Level Card */}
        <div className="p-3.5 rounded-2xl border border-[var(--line)] bg-[var(--surf-soft)] flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl border-2 border-[var(--accent)] bg-[var(--surf)] text-[var(--accent)] flex items-center justify-center jp text-2xl font-bold shrink-0" lang="ja">
            {curLvl.mark}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-xs text-[var(--ink)] truncate">
              Lv {curLvlIdx + 1} · {curLvl.title}
            </div>
            <div className="h-2 bg-[var(--bar)] rounded-full overflow-hidden my-1.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--gold)]"
                style={{ width: `${lvlPct}%` }}
              />
            </div>
            <div className="text-[11px] text-[var(--mute)] tabular truncate">
              {nextLvl
                ? stats.xp >= nextLvl.xp
                  ? state.tests[curLvlIdx]
                    ? 'Ready to advance'
                    : 'XP ready — check Path'
                  : `${nextLvl.xp - stats.xp} XP to ${nextLvl.title}`
                : 'N1 Master rank reached'}
            </div>
          </div>
        </div>

        {/* Streak & Freeze */}
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-center">
            <div className="font-bold text-sm tabular flex items-center justify-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[var(--accent)]" /> {stats.cur}
            </div>
            <div className="text-[11px] text-[var(--mute)]">Streak (best {stats.best})</div>
          </div>
          <div className="p-2.5 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-center">
            <div className="font-bold text-sm tabular flex items-center justify-center gap-1">
              <Snowflake className="w-3.5 h-3.5 text-[var(--indigo)]" /> {stats.freeze ? 1 : 0}
            </div>
            <div className="text-[11px] text-[var(--mute)]">Weekly freeze</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-${item.id}`}
                onClick={() => {
                  setTab(item.id);
                  window.scrollTo(0, 0);
                }}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-bold'
                    : 'text-[var(--ink-2)] hover:bg-[var(--surf-soft)]'
                }`}
              >
                <span className="w-5 flex justify-center shrink-0">{item.icon}</span>
                <span>{item.label}</span>
                {item.badge && (
                  <span className="ml-auto text-[11px] font-bold tabular text-[var(--mute)]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto pt-3 border-t border-[var(--line)] space-y-2">
          <button
            type="button"
            onClick={() => setModal({ type: 'stories' })}
            className="w-full py-2 px-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold whitespace-nowrap"
          >
            📖 Graded Stories ({Object.keys(state.stDone || {}).length})
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setModal({ type: 'flashcards' })}
              className="py-2 px-2 rounded-xl bg-[var(--indigo-soft)] text-[var(--indigo)] text-xs font-semibold whitespace-nowrap"
            >
              🃏 Cards
            </button>
            <button
              type="button"
              onClick={() => setModal({ type: 'pad', char: 'あ' })}
              className="py-2 px-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold whitespace-nowrap"
            >
              ✍️ Draw
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Mobile Top Bar (<15% height) */}
        <header className="lg:hidden sticky top-0 z-30 bg-[var(--surf)]/95 backdrop-blur-md border-b border-[var(--line)] px-3 py-2">
          <div className="flex items-center justify-between gap-2 max-w-4xl mx-auto">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center jp font-bold shrink-0" lang="ja">
                日
              </div>
              <div className="min-w-0">
                <div className="jp text-sm font-bold leading-tight truncate">日本語クエスト</div>
                <div className="text-[11px] text-[var(--mute)] tabular">
                  Lv {curLvlIdx + 1} · {stats.xp} XP · 🔥 {stats.cur}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setModal({ type: 'stories' })}
                aria-label="Open graded stories"
                className="p-2 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs"
              >
                📖
              </button>
              <button
                type="button"
                onClick={() =>
                  commitState((d) => {
                    d.theme = d.theme === '' ? 'dark' : d.theme === 'dark' ? 'light' : '';
                  })
                }
                aria-label="Switch theme"
                className="p-2 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)]"
              >
                {themeIcon}
              </button>
              <button
                type="button"
                data-testid="mobile-nav-setup"
                onClick={() => {
                  setTab('setup');
                  window.scrollTo(0, 0);
                }}
                aria-label="Open setup"
                className={`p-2 rounded-lg border ${
                  tab === 'setup'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--line)] bg-[var(--surf-soft)] text-[var(--ink)]'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  commitState((d) => {
                    d.snd = d.snd === false ? true : false;
                  })
                }
                aria-label="Toggle sound"
                className="p-2 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)]"
              >
                {state.snd === false ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        {/* Workspace */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 pt-4 pb-24 lg:pb-10">
          {tab === 'today' && (
            <TodayView
              state={state}
              timerTick={timerTick}
              onToggleQuest={(idx, checked) =>
                commitState((d) => {
                  getDayLog(d, dateKey()).q[idx] = checked ? 1 : 0;
                  if (checked) {
                    playTone(784, 0.14, 'triangle', d.snd !== false);
                    triggerHaptic(20, d.snd !== false);
                  }
                })
              }
              onToggleBoss={(checked) =>
                commitState((d) => {
                  d.boss[weekKey()] = checked ? 1 : 0;
                })
              }
              onLogMinutes={(skill, m) => {
                if (!m || m < 1) return;
                if (m > 600) {
                  showToast('Log up to 600 minutes at a time');
                  return;
                }
                const sk = SKILLS.find((k) => k[0] === skill) || SKILLS[0];
                const xp = Math.floor(m / 5) * sk[2];
                commitState((d) => {
                  const dl = getDayLog(d, dateKey());
                  dl.m[sk[0]] = (dl.m[sk[0]] || 0) + m;
                  dl.x += xp;
                  (dl.lg = dl.lg || []).push([sk[0], m, xp]);
                });
                showToast(`Logged ${m} min (+${xp} XP)`);
              }}
              onUndoLog={() =>
                commitState((d) => {
                  const dl = getDayLog(d, dateKey());
                  const last = dl.lg?.pop();
                  if (last) {
                    dl.m[last[0]] = Math.max(0, (dl.m[last[0]] || 0) - last[1]);
                    dl.x = Math.max(0, dl.x - last[2]);
                    showToast(`Removed ${last[1]} min`);
                  }
                })
              }
              onStartTimer={(sk) =>
                commitState((d) => {
                  d.tm = { sk, t0: Date.now() };
                })
              }
              onStopTimer={() =>
                commitState((d) => {
                  if (!d.tm) return;
                  const m = Math.min(600, Math.floor((Date.now() - d.tm.t0) / 60000));
                  const sk = SKILLS.find((k) => k[0] === d.tm?.sk) || SKILLS[0];
                  d.tm = null;
                  if (m >= 1) {
                    const dl = getDayLog(d, dateKey());
                    const xp = Math.floor(m / 5) * sk[2];
                    dl.m[sk[0]] = (dl.m[sk[0]] || 0) + m;
                    dl.x += xp;
                    (dl.lg = dl.lg || []).push([sk[0], m, xp]);
                    showToast(`Logged ${m} min (+${xp} XP)`);
                  } else {
                    showToast('Under 1 minute — nothing logged');
                  }
                })
              }
              onDiscardTimer={() =>
                commitState((d) => {
                  d.tm = null;
                })
              }
              onGoDrill={switchToDrill}
              onOpenTab={(t) => setTab(t)}
              onOpenModal={(type, payload) => {
                if (type === 'story' && payload) setModal({ type: 'story', id: payload });
                else if (type === 'stories') setModal({ type: 'stories' });
                else if (type === 'kanjiStudio') setModal({ type: 'kanjiStudio' });
                else if (type === 'mockExam') setModal({ type: 'mockExam' });
                else if (type === 'pad') setModal({ type: 'pad', char: payload || '日' });
              }}
            />
          )}

          {tab === 'drill' && (
            <DrillView
              state={state}
              mode={drillMode}
              jlpt={jlptFilter}
              question={question}
              picked={picked}
              combo={combo}
              bestCombo={bestCombo}
              rightCount={rightCount}
              totalCount={totalCount}
              lastSrs={lastSrs}
              dailyChallenge={dailyChallenge}
              sprint={sprint}
              typeMode={typeMode}
              slowVoice={slowVoice}
              onChangeMode={(m) => switchToDrill(m)}
              onChangeJlpt={(j) => {
                setJlptFilter(j);
                advanceQuestion(drillMode, j);
              }}
              onAnswer={handleDrillAnswer}
              onNext={() => advanceQuestion()}
              onStartDaily={() => {
                setDailyChallenge({ on: true, n: 0, s: 0 });
                advanceQuestion('daily', jlptFilter);
              }}
              onStartSprint={() => {
                setSprint({ on: true, done: false, leftSec: 60, score: 0, endAt: Date.now() + 60000 });
                setCombo(0);
                advanceQuestion('sprint', jlptFilter);
              }}
              onSelectPack={(idx) => {
                commitState((d) => {
                  d.pi = idx;
                });
                advanceQuestion('pack', jlptFilter);
              }}
              onToggleTypeMode={() => setTypeMode((v) => !v)}
              onToggleSlowVoice={() => setSlowVoice((v) => !v)}
              onOpenPad={(ch) => setModal({ type: 'pad', char: ch })}
            />
          )}

          {tab === 'pitch' && (
            <VoicePitchLab
              state={state}
              onMasterWord={(kanji, score, firstTime) =>
                commitState((d) => {
                  d.pitchMastered = d.pitchMastered || {};
                  d.pitchMastered[kanji] = Math.max(d.pitchMastered[kanji] || 0, score);
                  d.pc = (d.pc || 0) + 1;
                  const dl = getDayLog(d, dateKey());
                  dl.x += firstTime ? 10 : 2;
                })
              }
              onLogSpeakingMinute={() =>
                commitState((d) => {
                  const dl = getDayLog(d, dateKey());
                  dl.m.speak = (dl.m.speak || 0) + 1;
                })
              }
              onToast={showToast}
            />
          )}

          {tab === 'kana' && (
            <KanaView
              state={state}
              onTapKana={(setKey: KanaSetKey, idx: number, tapMode) => {
                const ch = SETS[setKey][0][idx];
                if (tapMode === 'inspect') {
                  setModal({ type: 'pad', char: ch });
                  return;
                }
                speakJapanese(ch, { enabled: state.snd !== false });
                commitState((d) => {
                  if (d.kana[setKey][idx]) delete d.kana[setKey][idx];
                  else {
                    d.kana[setKey][idx] = 1;
                    playTone(660, 0.12, 'triangle', d.snd !== false);
                  }
                });
              }}
              onToggleHideRomaji={(checked) =>
                commitState((d) => {
                  d.hr = checked;
                })
              }
              onOpenPad={(ch) => setModal({ type: 'pad', char: ch })}
              onDrillWeak={() => switchToDrill('weak')}
            />
          )}

          {tab === 'path' && (
            <PathView
              state={state}
              onToggleTest={(idx, checked) =>
                commitState((d) => {
                  d.tests[idx] = checked ? 1 : 0;
                })
              }
              onOpenModal={(type, payload) => {
                if (type === 'kanjiStudio') setModal({ type: 'kanjiStudio' });
                else if (type === 'mockExam') setModal({ type: 'mockExam' });
                else if (type === 'shadowing') setModal({ type: 'shadowing' });
                else if (type === 'counters') setModal({ type: 'counters' });
                else if (type === 'story' && payload) setModal({ type: 'story', id: payload });
                else if (type === 'pack' && payload) setModal({ type: 'pack', idx: Number(payload) });
                else if (type === 'pad' && payload) setModal({ type: 'pad', char: payload });
                else if (type === 'addWord') setModal({ type: 'addWord' });
                else if (type === 'flashcards') setModal({ type: 'flashcards' });
              }}
              onOpenTab={(t) => setTab(t)}
              onDrillKanji={() => switchToDrill('kanji')}
              onDeleteCustomWord={(kanji) => {
                commitState((d) => {
                  d.custom = (d.custom || []).filter((c) => c[0] !== kanji);
                });
                showToast(`Removed ${kanji}`);
              }}
            />
          )}

          {tab === 'trophies' && (
            <TrophiesView
              state={state}
              onClaimReward={() => {
                commitState((d) => {
                  d.claimed = (d.claimed || 0) + 1;
                });
                launchConfetti();
                showToast('Enjoy your reward!');
              }}
              onOpenTab={(t) => setTab(t)}
            />
          )}

          {tab === 'setup' && (
            <SetupView
              state={state}
              onUpdate={(patch) =>
                commitState((d) => {
                  Object.assign(d, patch);
                })
              }
              onImportJson={(jsonStr) => {
                try {
                  const parsed = JSON.parse(jsonStr);
                  if (!parsed.days) throw new Error('Invalid');
                  const merged = { ...DEFAULT_STATE(), ...parsed };
                  saveState(merged);
                  setState(merged);
                  showToast('Backup restored!');
                } catch {
                  showToast('Invalid backup JSON');
                }
              }}
              onResetAll={() => {
                const fresh = DEFAULT_STATE();
                saveState(fresh);
                setState(fresh);
                showToast('Progress reset');
              }}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--surf)]/95 backdrop-blur-md border-t border-[var(--line)] flex"
        aria-label="Mobile navigation"
      >
        {navItems.slice(0, 6).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`mobile-nav-${item.id}`}
              onClick={() => {
                setTab(item.id);
                window.scrollTo(0, 0);
              }}
              className={`flex-1 py-2 px-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                active ? 'text-[var(--accent)] font-bold' : 'text-[var(--mute)]'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <Modals
        modal={modal}
        state={state}
        onClose={() => setModal(null)}
        onOpenModal={(m) => setModal(m)}
        onMarkKanji={(char) => {
          commitState((d) => {
            d.kanjiMast = d.kanjiMast || {};
            const prev = d.kanjiMast[char] || 0;
            if (prev < 3) {
              d.kanjiMast[char] = prev + 1;
              getDayLog(d, dateKey()).x += 5;
              playTone(740, 0.12, 'triangle', d.snd !== false);
              showToast(`Kanji 「${char}」 practiced (${d.kanjiMast[char]}/3) +5 XP!`);
            } else {
              showToast(`Kanji 「${char}」 already mastered!`);
            }
          });
        }}
        onDrillKanji={() => switchToDrill('kanji')}
        onDrillPack={(idx) => {
          commitState((d) => {
            d.pi = idx;
          });
          switchToDrill('pack');
        }}
        onCompleteStory={(id) =>
          commitState((d) => {
            d.stDone = d.stDone || {};
            d.stDone[id] = 1;
          })
        }
        onCompleteExam={(pct, passed) =>
          commitState((d) => {
            if (pct > (d.mockBest || 0)) d.mockBest = pct;
            if (passed) {
              d.mockPass = true;
              launchConfetti();
            }
            getDayLog(d, dateKey()).x += 40;
          })
        }
        onLogShadowing={() => {
          commitState((d) => {
            const dl = getDayLog(d, dateKey());
            dl.x += 5;
            dl.m.speak = (dl.m.speak || 0) + 1;
          });
          playTone(780, 0.12, 'triangle', state.snd !== false);
          showToast('Shadowing logged! +5 XP & +1m Speaking');
        }}
        onMarkPadDone={(char, isKanji) => {
          commitState((d) => {
            if (isKanji) {
              d.kanjiMast = d.kanjiMast || {};
              d.kanjiMast[char] = Math.min(3, (d.kanjiMast[char] || 0) + 1);
            } else {
              d.km[char] = Math.min(3, (d.km[char] || 0) + 1);
            }
            getDayLog(d, dateKey()).x += 3;
            d.wc = (d.wc || 0) + 1;
          });
          playTone(780, 0.12, 'triangle', state.snd !== false);
          showToast(`Practiced 「${char}」 +3 XP!`);
        }}
        onCreditPadStroke={() =>
          commitState((d) => {
            d.wc = (d.wc || 0) + 1;
          })
        }
        onRateFlashcard={(kanji, ok) => {
          commitState((d) => {
            updateSrs(d, kanji, ok);
            d.fc = (d.fc || 0) + 1;
          });
          if (ok) playChime(2, state.snd !== false);
          else playTone(210, 0.15, 'sawtooth', state.snd !== false);
        }}
        onAddCustomWord={(kanji, reading, meaning) => {
          commitState((d) => {
            d.custom = (d.custom || []).filter((c) => c[0] !== kanji);
            d.custom.unshift([kanji, reading, meaning]);
            updateSrs(d, kanji, false);
          });
          speakJapanese(reading, { enabled: state.snd !== false });
          showToast(`Added ${kanji} to My Words!`);
        }}
        onToast={showToast}
      />

      {/* Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 bottom-20 lg:bottom-6 z-50 bg-[var(--ink)] text-[var(--bg)] px-4 py-2.5 rounded-xl text-sm font-medium shadow-xl max-w-[90vw] text-center"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
