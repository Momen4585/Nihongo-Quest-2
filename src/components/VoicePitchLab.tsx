import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Play, RotateCcw, Volume2, Waves, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { PITCH, BASE_WORDS, PITCH_MINIMAL_PAIRS } from '../data/vocabulary';
import { splitMoras, kanaToRomaji } from '../data/kana';
import type { AppState, JlptFilter, PitchAnalysisResult, PitchSample } from '../types';
import {
  analyzePitchContour,
  detectPitchYIN,
  expectedContour,
  generateSyntheticPitchSamples,
  getPitchPatternLabel,
} from '../utils/pitch';
import { playChime, playPitchMelody, playTone, speakJapanese } from '../utils/audio';
import { PitchAccentBadge } from './PitchAccentBadge';

interface VoicePitchLabProps {
  state: AppState;
  onMasterWord: (kanji: string, score: number, firstTimeBonus: boolean) => void;
  onLogSpeakingMinute: () => void;
  onToast: (msg: string) => void;
}

interface PracticeTarget {
  id: string;
  kanji: string;
  reading: string;
  meaning: string;
  pitch: number;
  level: 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
  sampleSentence?: string;
  sampleReading?: string;
  note?: string;
}

type SpeechRecInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export const VoicePitchLab: React.FC<VoicePitchLabProps> = ({
  state,
  onMasterWord,
  onLogSpeakingMinute,
  onToast,
}) => {
  const [levelFilter, setLevelFilter] = useState<JlptFilter>('all');
  const [labMode, setLabMode] = useState<'pairs' | 'vocab'>('pairs');
  const [selectedId, setSelectedId] = useState<string>('ame-雨');

  const [isRecording, setIsRecording] = useState(false);
  const [liveHz, setLiveHz] = useState<number | null>(null);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [micError, setMicError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<PitchAnalysisResult | null>(null);
  const [liveSamples, setLiveSamples] = useState<PitchSample[]>([]);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const samplesRef = useRef<PitchSample[]>([]);
  const startTimeRef = useRef<number>(0);
  const transcriptRef = useRef<string>('');
  const speechRecRef = useRef<SpeechRecInstance | null>(null);
  const isRecordingRef = useRef<boolean>(false);

  const allTargets = useMemo<PracticeTarget[]>(() => {
    if (labMode === 'pairs') {
      const list: PracticeTarget[] = [];
      for (const pair of PITCH_MINIMAL_PAIRS) {
        if (levelFilter !== 'all' && pair.level !== levelFilter) continue;
        for (const item of pair.items) {
          list.push({
            id: `${pair.id}-${item.kanji}`,
            kanji: item.kanji,
            reading: item.reading,
            meaning: item.meaning,
            pitch: item.pitch,
            level: pair.level,
            sampleSentence: item.sampleSentence,
            sampleReading: item.sampleReading,
            note: pair.note,
          });
        }
      }
      return list;
    }

    return BASE_WORDS.filter((w) => {
      const pat = w.pitch ?? PITCH[w.reading];
      if (pat === undefined) return false;
      if (levelFilter !== 'all' && w.level !== levelFilter) return false;
      return true;
    })
      .slice(0, 60)
      .map((w) => ({
        id: `v-${w.kanji}-${w.reading}`,
        kanji: w.kanji,
        reading: w.reading,
        meaning: w.meaning,
        pitch: w.pitch ?? PITCH[w.reading] ?? 0,
        level: (w.level === 'Custom' ? 'N5' : w.level) as PracticeTarget['level'],
        sampleSentence: w.exampleJp,
        sampleReading: w.reading,
      }));
  }, [labMode, levelFilter]);

  const activeTarget = useMemo<PracticeTarget>(() => {
    const found = allTargets.find((t) => t.id === selectedId);
    return found || allTargets[0] || {
      id: 'ame-雨',
      kanji: '雨',
      reading: 'あめ',
      meaning: 'rain',
      pitch: 1,
      level: 'N5',
      note: 'Start HIGH on あ then drop for "rain" [1].',
    };
  }, [allTargets, selectedId]);

  const soundEnabled = state.snd !== false;
  const moras = useMemo(() => splitMoras(activeTarget.reading), [activeTarget.reading]);
  const expectedLevels = useMemo(
    () => expectedContour(Math.max(1, moras.length), activeTarget.pitch),
    [moras.length, activeTarget.pitch]
  );

  // Stop active recording cleanly on unmount or target switch
  const cleanupRecording = () => {
    isRecordingRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    try {
      if (speechRecRef.current) {
        speechRecRef.current.stop();
        speechRecRef.current = null;
      }
    } catch {
      // ignore
    }
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    } catch {
      // ignore
    }
    try {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    } catch {
      // ignore
    }
    analyserRef.current = null;
  };

  useEffect(() => {
    return () => cleanupRecording();
  }, []);

  const finalizeAnalysis = (target: PracticeTarget, samples: PitchSample[], transcript: string) => {
    const result = analyzePitchContour(
      samples,
      target.reading,
      target.pitch,
      target.kanji,
      transcript
    );
    setAnalysis(result);
    if (result.overallScore >= 75) {
      playChime(3, soundEnabled);
      const alreadyMastered = !!state.pitchMastered?.[target.kanji];
      onMasterWord(target.kanji, result.overallScore, !alreadyMastered);
      onLogSpeakingMinute();
      onToast(
        alreadyMastered
          ? `Great pitch (${result.overallScore}%)! +2 XP`
          : `Pitch mastered for ${target.kanji}! +10 XP`
      );
    } else if (result.medianHz !== null) {
      playTone(260, 0.14, 'triangle', soundEnabled);
    }
  };

  const stopRecording = () => {
    if (!isRecordingRef.current) return;
    cleanupRecording();
    setIsRecording(false);
    setLiveHz(null);
    finalizeAnalysis(activeTarget, samplesRef.current, transcriptRef.current);
  };

  const startRecording = async () => {
    if (isRecordingRef.current) {
      stopRecording();
      return;
    }

    setMicError(null);
    setAnalysis(null);
    setLiveTranscript('');
    transcriptRef.current = '';
    samplesRef.current = [];
    setLiveSamples([]);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError(
        'Microphone capture is not supported in this browser. Use the Acoustic Pitch Simulator below to test tone evaluation.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') await ctx.resume();
      audioCtxRef.current = ctx;

      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser);
      analyserRef.current = analyser;

      // Start Web Speech API (ja-JP) alongside acoustic F0 tracker
      const Win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecInstance;
        webkitSpeechRecognition?: new () => SpeechRecInstance;
      };
      const SpeechRec = Win.SpeechRecognition || Win.webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = 'ja-JP';
          rec.interimResults = true;
          rec.maxAlternatives = 1;
          rec.continuous = false;
          rec.onresult = (ev) => {
            let txt = '';
            for (let i = 0; i < ev.results.length; i++) {
              txt += ev.results[i][0]?.transcript || '';
            }
            transcriptRef.current = txt;
            setLiveTranscript(txt);
          };
          rec.onerror = () => {
            // Keep F0 acoustic tracking active even if speech recognition is offline
          };
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // ignore if speech recognition fails to initialize
        }
      }

      isRecordingRef.current = true;
      setIsRecording(true);
      startTimeRef.current = performance.now();
      const buf = new Float32Array(analyser.fftSize);

      const sampleLoop = () => {
        if (!isRecordingRef.current || !analyserRef.current || !audioCtxRef.current) return;
        analyserRef.current.getFloatTimeDomainData(buf);
        const hz = detectPitchYIN(buf, audioCtxRef.current.sampleRate);
        const elapsed = performance.now() - startTimeRef.current;

        const pt: PitchSample = { timeMs: elapsed, hz };
        samplesRef.current.push(pt);
        setLiveHz(hz);
        if (samplesRef.current.length % 2 === 0) {
          setLiveSamples([...samplesRef.current]);
        }

        // Auto-stop after 4.2 seconds so learners don't leave mic dangling
        if (elapsed >= 4200) {
          stopRecording();
          return;
        }
        rafRef.current = requestAnimationFrame(sampleLoop);
      };

      rafRef.current = requestAnimationFrame(sampleLoop);
    } catch (err) {
      cleanupRecording();
      setIsRecording(false);
      const msg = err instanceof Error ? err.message : 'Microphone permission denied';
      setMicError(
        `Microphone unavailable (${msg}). Allow mic access or try the Acoustic Pitch Simulator below.`
      );
    }
  };

  const runSimulatedAttempt = (accurate: boolean) => {
    cleanupRecording();
    setIsRecording(false);
    setMicError(null);
    const simSamples = generateSyntheticPitchSamples(
      activeTarget.reading,
      activeTarget.pitch,
      accurate,
      195
    );
    const simTranscript = accurate ? activeTarget.kanji : activeTarget.reading;
    setLiveTranscript(simTranscript);
    setLiveSamples(simSamples);
    finalizeAnalysis(activeTarget, simSamples, simTranscript);
  };

  // Build SVG coordinate geometry for target & learner pitch curves
  const svgW = 540;
  const svgH = 190;
  const padX = 58;
  const padY = 26;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;

  const targetPoints = moras.map((_, idx) => {
    const x =
      moras.length === 1
        ? padX + plotW / 2
        : padX + (idx / (moras.length - 1)) * plotW;
    const y = expectedLevels[idx] === 'H' ? padY + 26 : padY + plotH - 26;
    return { x, y, level: expectedLevels[idx] };
  });

  const targetPathD = targetPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const learnerPathD = useMemo(() => {
    const curve = analysis?.normalizedCurve || [];
    if (!curve.length) return '';
    let d = '';
    let penDown = false;
    for (const pt of curve) {
      if (pt.semitone === null) {
        penDown = false;
        continue;
      }
      const x = padX + pt.x * plotW;
      // Map -7..+7 semitones into plotH
      const norm = (pt.semitone + 7) / 14;
      const clamped = Math.max(0, Math.min(1, norm));
      const y = padY + (1 - clamped) * plotH;
      d += `${penDown ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)} `;
      penDown = true;
    }
    return d.trim();
  }, [analysis, plotW, plotH]);

  const masteredCount = Object.keys(state.pitchMastered || {}).length;

  return (
    <div className="space-y-4">
      {/* Top Educational Sandbox Header */}
      <div className="bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">
            Voice Recognition & Pitch Accent Studio
          </h2>
          <p className="text-sm text-[var(--mute)] mt-0.5">
            Speak Japanese words aloud to analyze your F0 pitch contour, mora tone drops, and speech clarity in real time.
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm text-[var(--ink-2)] tabular">
          <span>
            Mastered: <strong className="text-[var(--ok)]">{masteredCount}</strong> words
          </span>
          <span aria-hidden="true" className="text-[var(--line-strong)]">·</span>
          <span>
            Engine: <strong>YIN F0 + ja-JP Speech</strong>
          </span>
        </div>
      </div>

      {/* Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Zone: Interactive Pitch Contour Stage (7 cols) */}
        <section className="lg:col-span-7 bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-5 space-y-4">
          {/* Word Hero */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line)] pb-4">
            <div>
              <div className="flex items-center gap-3 text-xs text-[var(--mute)] mb-1">
                <span>JLPT {activeTarget.level}</span>
                <span aria-hidden="true">·</span>
                <span>{getPitchPatternLabel(activeTarget.pitch, moras.length)}</span>
                {state.pitchMastered?.[activeTarget.kanji] && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--ok)] font-semibold">
                      Best {state.pitchMastered[activeTarget.kanji]}%
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="jp text-4xl font-bold text-[var(--ink)]" lang="ja">
                  {activeTarget.kanji}
                </span>
                <span className="jp text-xl text-[var(--accent)] font-medium" lang="ja">
                  {activeTarget.reading}
                </span>
                <span className="text-sm text-[var(--mute)]">
                  ({kanaToRomaji(activeTarget.reading)})
                </span>
              </div>
              <div className="text-base font-semibold text-[var(--ink-2)] mt-1">
                {activeTarget.meaning}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => speakJapanese(activeTarget.reading, { enabled: soundEnabled })}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-[var(--ink)] text-xs font-semibold hover:border-[var(--accent)] whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-4 h-4" /> Hear Word
              </button>
              <button
                type="button"
                onClick={() =>
                  speakJapanese(activeTarget.reading, { slow: true, enabled: soundEnabled })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surf-soft)] text-[var(--ink)] text-xs font-semibold hover:border-[var(--accent)] whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" /> Slow 0.6×
              </button>
              <button
                type="button"
                onClick={() =>
                  playPitchMelody(activeTarget.reading, activeTarget.pitch, soundEnabled)
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--indigo-soft)] text-[var(--indigo)] text-xs font-semibold hover:opacity-90 whitespace-nowrap shrink-0"
                title="Play musical High/Low pitch tones for each mora"
              >
                <Waves className="w-4 h-4" /> Hear Pitch Tones
              </button>
            </div>
          </div>

          {/* Pitch Contour Graph (SVG) */}
          <div className="bg-[var(--surf-soft)] border border-[var(--line)] rounded-xl p-3">
            <div className="flex items-center justify-between text-xs text-[var(--mute)] mb-2 px-1">
              <span className="font-semibold text-[var(--ink-2)]">
                Tokyo Pitch Contour Graph
              </span>
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[var(--accent)] inline-block" /> Target Pattern
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[var(--indigo)] inline-block" /> Your Voice F0
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-44 select-none"
              role="img"
              aria-label={`Pitch accent contour graph for ${activeTarget.reading}`}
              data-testid="pitch-contour-svg"
            >
              {/* High & Low Reference Gridlines */}
              <line
                x1={padX - 10}
                y1={padY + 26}
                x2={svgW - padX + 10}
                y2={padY + 26}
                stroke="var(--line-strong)"
                strokeDasharray="4 4"
              />
              <line
                x1={padX - 10}
                y1={padY + plotH - 26}
                x2={svgW - padX + 10}
                y2={padY + plotH - 26}
                stroke="var(--line-strong)"
                strokeDasharray="4 4"
              />
              <text x="10" y={padY + 30} fontSize="11" fill="var(--mute)" fontWeight="600">
                HIGH
              </text>
              <text x="12" y={padY + plotH - 22} fontSize="11" fill="var(--mute)" fontWeight="600">
                LOW
              </text>

              {/* Target Contour Path */}
              {targetPathD && (
                <path
                  d={targetPathD}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={analysis ? 0.55 : 0.9}
                />
              )}

              {/* Target Mora Nodes & Kana Labels */}
              {targetPoints.map((pt, idx) => {
                const isDrop = activeTarget.pitch > 0 && idx + 1 === activeTarget.pitch;
                const moraFeedback = analysis?.moras[idx];
                return (
                  <g key={`${moras[idx]}-${idx}`}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isDrop ? 7.5 : 6}
                      fill={isDrop ? 'var(--accent)' : 'var(--surf)'}
                      stroke="var(--accent)"
                      strokeWidth="2.5"
                    />
                    {isDrop && (
                      <text
                        x={pt.x + 11}
                        y={pt.y - 6}
                        fontSize="11"
                        fill="var(--accent)"
                        fontWeight="700"
                      >
                        ┐drop
                      </text>
                    )}
                    <text
                      x={pt.x}
                      y={svgH - 8}
                      textAnchor="middle"
                      fontSize="16"
                      fontWeight="700"
                      fill="var(--ink)"
                      className="jp"
                    >
                      {moras[idx]}
                    </text>
                    {moraFeedback && moraFeedback.detected && (
                      <text
                        x={pt.x}
                        y={14}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill={moraFeedback.match ? 'var(--ok)' : 'var(--bad)'}
                      >
                        {moraFeedback.match ? '✓' : '✗'} {moraFeedback.detected}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Learner Recorded F0 Pitch Curve */}
              {learnerPathD && (
                <path
                  d={learnerPathD}
                  fill="none"
                  stroke="var(--indigo)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </svg>
          </div>

          {/* Primary Microphone Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={startRecording}
                data-testid="pitch-record-btn"
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-transform active:translate-y-px whitespace-nowrap shrink-0 ${
                  isRecording
                    ? 'bg-[var(--bad)] text-white'
                    : 'bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]'
                }`}
              >
                {isRecording ? (
                  <>
                    <MicOff className="w-4 h-4" /> Stop & Analyze
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" /> Pronounce Word
                  </>
                )}
              </button>

              {isRecording && (
                <div className="flex items-center gap-2 text-xs mono text-[var(--ink-2)]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--bad)] animate-pulse" />
                  <span>
                    {liveHz ? `${liveHz.toFixed(0)} Hz` : 'Listening...'}
                  </span>
                  {liveTranscript && (
                    <span className="jp text-[var(--indigo)] font-semibold">
                      「{liveTranscript}」
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Interactive Acoustic Tone Check (always usable even without hardware mic) */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => runSimulatedAttempt(true)}
                data-testid="pitch-sim-good"
                className="px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-medium text-[var(--ink-2)] hover:border-[var(--ok)] whitespace-nowrap shrink-0"
                title="Run acoustic analyzer with a matching Tokyo pitch sample"
              >
                <Sparkles className="w-3.5 h-3.5 inline mr-1" />
                Test Target Tone
              </button>
              <button
                type="button"
                onClick={() => runSimulatedAttempt(false)}
                data-testid="pitch-sim-bad"
                className="px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-medium text-[var(--mute)] hover:border-[var(--bad)] whitespace-nowrap shrink-0"
                title="See how an inverted pitch pattern is diagnosed"
              >
                <RotateCcw className="w-3.5 h-3.5 inline mr-1" />
                Test Inverted Tone
              </button>
            </div>
          </div>

          {micError && (
            <div className="p-3 rounded-xl border border-[var(--bad)] bg-[var(--bad-soft)] text-xs text-[var(--ink)]">
              {micError}
            </div>
          )}

          {/* Instant Feedback Panel */}
          {analysis && (
            <div
              data-testid="pitch-feedback-panel"
              className={`rounded-xl border p-4 space-y-3 ${
                analysis.overallScore >= 75
                  ? 'border-[var(--ok)] bg-[var(--ok-soft)]'
                  : 'border-[var(--bad)] bg-[var(--bad-soft)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {analysis.overallScore >= 75 ? (
                    <CheckCircle2 className="w-5 h-5 text-[var(--ok)] shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-[var(--bad)] shrink-0" />
                  )}
                  <div>
                    <div className="font-bold text-base text-[var(--ink)] tabular">
                      Overall Score: {analysis.overallScore}%
                    </div>
                    <div className="text-xs text-[var(--ink-2)]">
                      Detected: <strong>{analysis.detectedPatternLabel}</strong>
                      <span aria-hidden="true"> · </span>
                      Target: <strong>{analysis.expectedPatternLabel}</strong>
                      {analysis.medianHz && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="mono">Baseline {analysis.medianHz} Hz</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs font-semibold tabular">
                  <span>Pitch Contour: {analysis.pitchScore}%</span>
                  <span aria-hidden="true">·</span>
                  <span>Voice Clarity: {analysis.pronunciationScore}%</span>
                </div>
              </div>

              {/* Per-mora Breakdown */}
              <div className="flex flex-wrap gap-2">
                {analysis.moras.map((m) => (
                  <div
                    key={m.index}
                    className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 bg-[var(--surf)] ${
                      m.match ? 'border-[var(--ok)]' : 'border-[var(--bad)]'
                    }`}
                  >
                    <span className="jp font-bold text-sm" lang="ja">
                      {m.mora}
                    </span>
                    <span className="text-[var(--mute)]">
                      Want <strong>{m.expected}</strong>
                    </span>
                    <span className={m.match ? 'text-[var(--ok)] font-bold' : 'text-[var(--bad)] font-bold'}>
                      Got {m.detected || '—'}
                    </span>
                  </div>
                ))}
              </div>

              <ul className="space-y-1 text-sm text-[var(--ink)]">
                {analysis.feedbackLines.map((line, i) => (
                  <li key={i}>• {line}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Contextual Usage & Minimal Pair Note */}
          {(activeTarget.note || activeTarget.sampleSentence) && (
            <div className="pt-2 border-t border-[var(--line)] space-y-1.5 text-sm">
              {activeTarget.note && (
                <p className="text-[var(--ink-2)]">
                  <strong>Accent Tip:</strong> {activeTarget.note}
                </p>
              )}
              {activeTarget.sampleSentence && (
                <div className="flex items-center justify-between gap-2">
                  <span className="jp text-[var(--ink)]" lang="ja">
                    {activeTarget.sampleSentence}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      speakJapanese(
                        activeTarget.sampleReading || activeTarget.sampleSentence || '',
                        { enabled: soundEnabled }
                      )
                    }
                    className="px-2.5 py-1 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    🔊 Hear Sentence
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Zone: Selector & Concept Deck (5 cols) */}
        <aside className="lg:col-span-5 bg-[var(--surf)] border border-[var(--line)] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-[var(--bg-elev)] gap-1">
              <button
                type="button"
                onClick={() => setLabMode('pairs')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                  labMode === 'pairs'
                    ? 'bg-[var(--surf)] text-[var(--ink)] shadow-sm'
                    : 'text-[var(--mute)]'
                }`}
              >
                Minimal Pairs
              </button>
              <button
                type="button"
                onClick={() => setLabMode('vocab')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                  labMode === 'vocab'
                    ? 'bg-[var(--surf)] text-[var(--ink)] shadow-sm'
                    : 'text-[var(--mute)]'
                }`}
              >
                N5–N1 Vocab
              </button>
            </div>

            <select
              aria-label="Filter pitch words by JLPT level"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as JlptFilter)}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surf-soft)] text-xs font-semibold"
            >
              {(['all', 'N5', 'N4', 'N3', 'N2', 'N1'] as const).map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 'all' ? 'All Levels' : lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-[420px] overflow-y-auto space-y-1.5 pr-1">
            {allTargets.map((item) => {
              const isSelected = item.id === activeTarget.id;
              const best = state.pitchMastered?.[item.kanji];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (isRecordingRef.current) stopRecording();
                    setSelectedId(item.id);
                    setAnalysis(null);
                    setLiveTranscript('');
                    setLiveSamples([]);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--line)] bg-[var(--surf-soft)] hover:border-[var(--accent)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="jp font-bold text-base text-[var(--ink)]" lang="ja">
                        {item.kanji}
                      </span>
                      <PitchAccentBadge reading={item.reading} pattern={item.pitch} compact />
                    </div>
                    <div className="text-xs text-[var(--mute)] truncate mt-0.5">
                      {item.level} · {item.meaning}
                    </div>
                  </div>
                  <div className="text-xs font-semibold tabular shrink-0">
                    {best ? (
                      <span className="text-[var(--ok)]">✓ {best}%</span>
                    ) : (
                      <span className="text-[var(--mute)]">[{item.pitch}]</span>
                    )}
                  </div>
                </button>
              );
            })}
            {!allTargets.length && (
              <p className="text-sm text-[var(--mute)] py-6 text-center">
                No minimal pairs at this level — switch to N5–N1 Vocab or All Levels.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
