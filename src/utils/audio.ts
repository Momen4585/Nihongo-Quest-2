import { splitMoras } from '../data/kana';
import { expectedContour } from './pitch';

let audioCtx: AudioContext | null = null;
let cachedJaVoice: SpeechSynthesisVoice | null = null;
let webAudioEl: HTMLAudioElement | null = null;

function getAudioContext(): AudioContext | null {
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function refreshVoices(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  try {
    const vs = window.speechSynthesis.getVoices() || [];
    cachedJaVoice =
      vs.find((v) => /^ja[-_]JP$/i.test(v.lang)) ||
      vs.find((v) => /^ja/i.test(v.lang)) ||
      null;
    return cachedJaVoice;
  } catch {
    return null;
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  try {
    window.speechSynthesis.onvoiceschanged = () => refreshVoices();
  } catch {
    // ignore
  }
}

export function getVoiceEngineLabel(): string {
  if (cachedJaVoice) return `Browser Japanese Voice (${cachedJaVoice.name})`;
  return 'Cloud Japanese Audio + Web Speech';
}

export function stopSpeech(): void {
  try {
    if (webAudioEl) {
      webAudioEl.pause();
      webAudioEl.currentTime = 0;
      webAudioEl = null;
    }
  } catch {
    // ignore
  }
  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

export function playTone(freq: number, duration = 0.14, type: OscillatorType = 'triangle', enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // ignore audio errors
  }
}

export function playChime(combo: number, enabled = true): void {
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  playTone(scale[Math.min(combo, scale.length - 1)], 0.16, 'triangle', enabled);
}

/**
 * Plays a gentle pitched chime melody matching the Tokyo pitch accent contour (Low=220Hz, High=311Hz).
 * Allows learners to hear the exact relative pitch rise/fall per mora.
 */
export function playPitchMelody(reading: string, pattern: number, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const moras = splitMoras(reading);
  const levels = expectedContour(Math.max(1, moras.length), pattern);
  const stepSec = 0.21;
  levels.forEach((lvl, i) => {
    try {
      const start = ctx.currentTime + i * stepSec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = lvl === 'H' ? 311.13 : 220.0; // Eb4 vs A3 (tritone/fifth clarity)
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + stepSec * 0.88);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + stepSec);
    } catch {
      // ignore
    }
  });
}

export function speakJapanese(
  text: string,
  opts: { slow?: boolean; enabled?: boolean; onDone?: () => void } = {}
): void {
  const { slow = false, enabled = true, onDone } = opts;
  if (!enabled || !text.trim()) {
    if (onDone) onDone();
    return;
  }
  const clean = text.trim();
  const rate = slow ? 0.62 : 0.9;

  try {
    if ('speechSynthesis' in window) {
      const voice = refreshVoices();
      if (voice) {
        stopSpeech();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = voice.lang || 'ja-JP';
        u.voice = voice;
        u.rate = rate;
        let done = false;
        const finish = () => {
          if (!done) {
            done = true;
            if (onDone) onDone();
          }
        };
        u.onend = finish;
        u.onerror = finish;
        window.speechSynthesis.speak(u);
        return;
      }
    }
  } catch {
    // fallback to cloud audio
  }

  try {
    stopSpeech();
    const url =
      'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ja&q=' +
      encodeURIComponent(clean);
    const audio = new Audio(url);
    audio.playbackRate = Math.max(0.55, Math.min(1.25, rate));
    webAudioEl = audio;
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        if (webAudioEl === audio) webAudioEl = null;
        if (onDone) onDone();
      }
    };
    audio.onended = finish;
    audio.onerror = finish;
    audio.play().catch(finish);
  } catch {
    if (onDone) onDone();
  }
}

export function triggerHaptic(pattern: number | number[], enabled = true): void {
  if (!enabled) return;
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    // ignore
  }
}

export function launchConfetti(): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#c42b55', '#f06c94', '#c97d1a', '#1f7a5a', '#2c4a96'];
  for (let i = 0; i < 40; i++) {
    const el = document.createElement('div');
    el.className = 'cf-piece';
    el.style.left = `${Math.random() * 100}vw`;
    el.style.background = colors[i % colors.length];
    el.style.setProperty('--dx', `${Math.random() * 180 - 90}px`);
    el.style.animationDelay = `${Math.random() * 0.35}s`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2400);
  }
  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) =>
    setTimeout(() => playTone(f, 0.2, 'triangle', true), idx * 95)
  );
}
