import { splitMoras, toHiragana } from '../data/kana';
import type { MoraPitchFeedback, PitchAnalysisResult, PitchSample } from '../types';

/**
 * YIN fundamental frequency (F0) estimator for monophonic human speech.
 * Operates on time-domain PCM Float32Array samples and returns Hz (75..480 Hz) or null if unvoiced/silence.
 */
export function detectPitchYIN(
  buffer: Float32Array,
  sampleRate: number,
  threshold = 0.18
): number | null {
  const len = buffer.length;
  if (len < 256 || sampleRate <= 0) return null;

  // Compute RMS energy to gate out silence / ambient room noise
  let rms = 0;
  for (let i = 0; i < len; i++) {
    rms += buffer[i] * buffer[i];
  }
  rms = Math.sqrt(rms / len);
  if (rms < 0.012) return null;

  const minLag = Math.max(2, Math.floor(sampleRate / 480));
  const maxLag = Math.min(Math.floor(len / 2), Math.floor(sampleRate / 75));
  if (maxLag <= minLag) return null;

  const diff = new Float32Array(maxLag + 1);
  for (let tau = 1; tau <= maxLag; tau++) {
    let sum = 0;
    const limit = len - maxLag;
    for (let i = 0; i < limit; i++) {
      const d = buffer[i] - buffer[i + tau];
      sum += d * d;
    }
    diff[tau] = sum;
  }

  // Cumulative mean normalized difference function (CMNDF)
  const cmndf = new Float32Array(maxLag + 1);
  cmndf[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxLag; tau++) {
    runningSum += diff[tau];
    cmndf[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
  }

  // Find first minimum below threshold
  let tauEstimate = -1;
  for (let tau = minLag; tau <= maxLag; tau++) {
    if (cmndf[tau] < threshold) {
      while (tau + 1 <= maxLag && cmndf[tau + 1] < cmndf[tau]) {
        tau++;
      }
      tauEstimate = tau;
      break;
    }
  }

  // Fallback to global minimum if moderately periodic
  if (tauEstimate === -1) {
    let bestTau = minLag;
    let bestVal = cmndf[minLag];
    for (let tau = minLag + 1; tau <= maxLag; tau++) {
      if (cmndf[tau] < bestVal) {
        bestVal = cmndf[tau];
        bestTau = tau;
      }
    }
    if (bestVal > 0.34) return null;
    tauEstimate = bestTau;
  }

  // Parabolic interpolation around tauEstimate for sub-sample precision
  let betterTau = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < maxLag) {
    const s0 = cmndf[tauEstimate - 1];
    const s1 = cmndf[tauEstimate];
    const s2 = cmndf[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-6) {
      betterTau = tauEstimate + (s2 - s0) / denom;
    }
  }

  const hz = sampleRate / betterTau;
  if (!Number.isFinite(hz) || hz < 75 || hz > 480) return null;
  return Math.round(hz * 10) / 10;
}

export function hzToSemitones(hz: number, baselineHz: number): number {
  if (hz <= 0 || baselineHz <= 0) return 0;
  return 12 * Math.log2(hz / baselineHz);
}

/**
 * Computes Tokyo-standard mora pitch heights ('H' | 'L') for a given mora count and accent nucleus.
 * - pat === 0 (Heiban): L H H H...
 * - pat === 1 (Atamadaka): H L L L...
 * - pat >= 2 (Nakadaka / Odaka): L H...H (up to pat) L...
 */
export function expectedContour(moraCount: number, pattern: number): ('H' | 'L')[] {
  const out: ('H' | 'L')[] = [];
  for (let i = 0; i < moraCount; i++) {
    const idx = i + 1;
    if (moraCount === 1) {
      out.push(pattern === 1 ? 'H' : 'L');
    } else if (pattern === 0) {
      out.push(idx === 1 ? 'L' : 'H');
    } else if (pattern === 1) {
      out.push(idx === 1 ? 'H' : 'L');
    } else {
      out.push(idx >= 2 && idx <= pattern ? 'H' : 'L');
    }
  }
  return out;
}

export function getPitchPatternLabel(pattern: number | null, moraCount: number): string {
  if (pattern === null || Number.isNaN(pattern)) return 'Unclear';
  if (pattern === 0) return '平板 Heiban [0]';
  if (pattern === 1) return '頭高 Atamadaka [1]';
  if (pattern >= moraCount) return `尾高 Odaka [${pattern}]`;
  return `中高 Nakadaka [${pattern}]`;
}

export function computeTranscriptSimilarity(
  transcript: string,
  targetKanji: string,
  targetReading: string
): { score: number; matched: boolean } {
  const clean = (s: string) =>
    toHiragana(s)
      .replace(/[\s。、？！!?,.\-「」]/g, '')
      .trim();

  const tRaw = transcript.trim();
  if (!tRaw) return { score: 0, matched: false };

  const tKana = clean(tRaw);
  const tgtKana = clean(targetReading);
  const tgtKanjiClean = targetKanji.replace(/[\s。、？！!?,.\-「」]/g, '').trim();

  if (tRaw.includes(tgtKanjiClean) || tKana.includes(tgtKana)) {
    return { score: 100, matched: true };
  }

  // Character overlap / Levenshtein similarity in hiragana space
  const targetChars = [...tgtKana];
  const heardChars = [...tKana];
  if (!targetChars.length || !heardChars.length) return { score: 0, matched: false };

  // Compute Longest Common Subsequence length for fair sequence alignment
  const m = targetChars.length;
  const n = heardChars.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (targetChars[i - 1] === heardChars[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  const lcs = dp[m][n];
  const ratio = lcs / Math.max(m, n);
  const score = Math.round(ratio * 100);
  return { score, matched: score >= 60 };
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/**
 * Evaluates a learner's F0 pitch contour against a target Tokyo Japanese pitch accent pattern.
 */
export function analyzePitchContour(
  rawSamples: PitchSample[],
  reading: string,
  targetPattern: number,
  targetKanji: string,
  transcript = ''
): PitchAnalysisResult {
  const moras = splitMoras(reading);
  const moraCount = Math.max(1, moras.length);
  const expLevels = expectedContour(moraCount, targetPattern);
  const expectedCurve = expLevels.map((lvl, i) => ({
    x: moraCount === 1 ? 0.5 : i / (moraCount - 1),
    level: lvl,
  }));

  const voiced = rawSamples.filter((s) => s.hz !== null && s.hz >= 75 && s.hz <= 480) as {
    timeMs: number;
    hz: number;
  }[];

  const transcriptEval = computeTranscriptSimilarity(transcript, targetKanji, reading);

  if (voiced.length < 3) {
    return {
      overallScore: transcriptEval.matched ? 45 : 0,
      pitchScore: 0,
      pronunciationScore: transcriptEval.score,
      expectedPattern: targetPattern,
      detectedPattern: null,
      expectedPatternLabel: getPitchPatternLabel(targetPattern, moraCount),
      detectedPatternLabel: 'No voice pitch detected',
      transcript,
      transcriptMatched: transcriptEval.matched,
      moras: moras.map((m, idx) => ({
        mora: m,
        index: idx,
        expected: expLevels[idx],
        detected: null,
        avgSemitone: null,
        match: false,
      })),
      normalizedCurve: [],
      expectedCurve,
      feedbackLines: [
        'No steady vocal pitch was captured. Speak closer to the microphone for 1–2 seconds.',
      ],
      medianHz: null,
    };
  }

  // Trim to active voiced utterance span
  const startMs = voiced[0].timeMs;
  const endMs = Math.max(startMs + 120, voiced[voiced.length - 1].timeMs);
  const spanMs = endMs - startMs;
  const medHz = median(voiced.map((v) => v.hz));

  const normalizedCurve = rawSamples
    .filter((s) => s.timeMs >= startMs && s.timeMs <= endMs)
    .map((s) => ({
      x: Math.min(1, Math.max(0, (s.timeMs - startMs) / spanMs)),
      semitone: s.hz !== null ? Math.max(-9, Math.min(9, hzToSemitones(s.hz, medHz))) : null,
      hz: s.hz,
    }));

  // Partition into mora bins and classify each mora High / Low
  const moraSemis: (number | null)[] = [];
  for (let i = 0; i < moraCount; i++) {
    const binStart = startMs + (i / moraCount) * spanMs;
    const binEnd = startMs + ((i + 1) / moraCount) * spanMs;
    const pts = voiced.filter(
      (v) => v.timeMs >= binStart && (i === moraCount - 1 ? v.timeMs <= binEnd : v.timeMs < binEnd)
    );
    if (pts.length > 0) {
      const avgHz = pts.reduce((acc, p) => acc + p.hz, 0) / pts.length;
      moraSemis.push(hzToSemitones(avgHz, medHz));
    } else {
      moraSemis.push(null);
    }
  }

  // Interpolate any unvoiced consonant mora bin from neighbors
  for (let i = 0; i < moraCount; i++) {
    if (moraSemis[i] === null) {
      const prev = i > 0 ? moraSemis[i - 1] : null;
      const next = i < moraCount - 1 ? moraSemis[i + 1] : null;
      if (prev !== null && next !== null) moraSemis[i] = (prev + next) / 2;
      else if (prev !== null) moraSemis[i] = prev;
      else if (next !== null) moraSemis[i] = next;
    }
  }

  const validSemis = moraSemis.filter((v): v is number => v !== null);
  const thresholdSemi = validSemis.length
    ? (Math.max(...validSemis) + Math.min(...validSemis)) / 2 - 0.25
    : 0;

  const detectedLevels: ('H' | 'L' | null)[] = moraSemis.map((s) =>
    s === null ? null : s >= thresholdSemi ? 'H' : 'L'
  );

  // Detect downstep location
  let detectedPattern: number | null = 0;
  if (moraCount === 1) {
    detectedPattern = detectedLevels[0] === 'H' ? 1 : 0;
  } else {
    let sharpestDropIdx = -1;
    let sharpestDropMag = 0.8; // Minimum 0.8 semitone drop to count as pitch accent drop
    for (let i = 0; i < moraCount - 1; i++) {
      const s0 = moraSemis[i];
      const s1 = moraSemis[i + 1];
      if (s0 !== null && s1 !== null) {
        const drop = s0 - s1;
        if (drop > sharpestDropMag) {
          sharpestDropMag = drop;
          sharpestDropIdx = i + 1;
        }
      }
    }
    if (sharpestDropIdx !== -1) {
      detectedPattern = sharpestDropIdx;
    } else if (detectedLevels[0] === 'H' && detectedLevels[moraCount - 1] === 'L') {
      detectedPattern = 1;
    } else {
      detectedPattern = 0;
    }
  }

  const moraFeedback: MoraPitchFeedback[] = moras.map((m, idx) => {
    const exp = expLevels[idx];
    const det = detectedLevels[idx];
    const match = det === exp;
    return {
      mora: m,
      index: idx,
      expected: exp,
      detected: det,
      avgSemitone: moraSemis[idx] !== null ? Math.round((moraSemis[idx] as number) * 10) / 10 : null,
      match,
    };
  });

  const matchingMoras = moraFeedback.filter((m) => m.match).length;
  const moraAccuracy = matchingMoras / moraCount;
  const patternMatchBonus = detectedPattern === targetPattern ? 0.25 : 0;
  const pitchScore = Math.min(100, Math.round(moraAccuracy * 75 + patternMatchBonus * 100));

  // If transcript wasn't supplied by browser speech API (e.g., offline or unsupported), weight pitch primarily
  const hasTranscript = transcript.trim().length > 0;
  const pronunciationScore = hasTranscript ? transcriptEval.score : pitchScore;
  const overallScore = hasTranscript
    ? Math.round(pitchScore * 0.65 + pronunciationScore * 0.35)
    : pitchScore;

  const feedbackLines: string[] = [];
  if (detectedPattern === targetPattern && moraAccuracy >= 0.75) {
    feedbackLines.push(
      `Excellent pitch contour! Your tone matches ${getPitchPatternLabel(targetPattern, moraCount)}.`
    );
  } else {
    if (targetPattern === 1 && detectedPattern !== 1) {
      feedbackLines.push(
        `Start HIGH on the first mora「${moras[0]}」, then drop sharply for the rest of the word.`
      );
    } else if (targetPattern === 0 && detectedPattern === 1) {
      feedbackLines.push(
        `You started too high on「${moras[0]}」. Keep「${moras[0]}」LOW, rise on「${moras[1] || moras[0]}」, and stay level.`
      );
    } else if (targetPattern >= 2 && detectedPattern !== targetPattern) {
      feedbackLines.push(
        `Start LOW on「${moras[0]}」, rise, and drop right after mora ${targetPattern}「${moras[targetPattern - 1] || ''}」.`
      );
    } else {
      feedbackLines.push(
        `Detected ${getPitchPatternLabel(detectedPattern, moraCount)} vs target ${getPitchPatternLabel(targetPattern, moraCount)}.`
      );
    }
  }

  if (hasTranscript) {
    if (transcriptEval.matched) {
      feedbackLines.push(`Voice recognized cleanly as「${transcript}」.`);
    } else {
      feedbackLines.push(
        `Speech recognizer heard「${transcript}」instead of「${targetKanji} (${reading})」— enunciate each mora clearly.`
      );
    }
  }

  return {
    overallScore,
    pitchScore,
    pronunciationScore,
    expectedPattern: targetPattern,
    detectedPattern,
    expectedPatternLabel: getPitchPatternLabel(targetPattern, moraCount),
    detectedPatternLabel: getPitchPatternLabel(detectedPattern, moraCount),
    transcript,
    transcriptMatched: transcriptEval.matched,
    moras: moraFeedback,
    normalizedCurve,
    expectedCurve,
    feedbackLines,
    medianHz: Math.round(medHz),
  };
}

/**
 * Generates deterministic synthetic F0 pitch samples for testing or interactive acoustic demonstration.
 */
export function generateSyntheticPitchSamples(
  reading: string,
  pattern: number,
  accurate = true,
  baseHz = 185
): PitchSample[] {
  const moras = splitMoras(reading);
  const count = Math.max(1, moras.length);
  // If inaccurate, flip Heiban <-> Atamadaka to demonstrate mismatch feedback
  const simPattern = accurate ? pattern : pattern === 1 ? 0 : 1;
  const levels = expectedContour(count, simPattern);
  const samples: PitchSample[] = [];
  const totalMs = count * 260;
  const steps = count * 12;

  for (let i = 0; i < steps; i++) {
    const t = (i / (steps - 1)) * totalMs;
    const moraIdx = Math.min(count - 1, Math.floor((i / steps) * count));
    const lvl = levels[moraIdx];
    const semiShift = lvl === 'H' ? 2.8 : -2.6;
    const microRipple = Math.sin(i * 0.6) * 0.25;
    const hz = baseHz * Math.pow(2, (semiShift + microRipple) / 12);
    samples.push({ timeMs: Math.round(t), hz: Math.round(hz * 10) / 10 });
  }
  return samples;
}
