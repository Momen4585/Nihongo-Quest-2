import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzePitchContour,
  computeTranscriptSimilarity,
  detectPitchYIN,
  expectedContour,
  generateSyntheticPitchSamples,
} from './pitch';
import { kanaToRomaji, splitMoras } from '../data/kana';

function synthesizeSine(freqHz: number, sampleRate: number, length: number, amp = 0.3): Float32Array {
  const buf = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    buf[i] = amp * Math.sin((2 * Math.PI * freqHz * i) / sampleRate);
  }
  return buf;
}

test('detectPitchYIN accurately detects male and female fundamental frequencies', () => {
  const sr = 44100;
  const maleHz = detectPitchYIN(synthesizeSine(135, sr, 2048), sr);
  assert.ok(maleHz !== null, 'Expected non-null male F0');
  assert.ok(Math.abs(maleHz - 135) < 2.5, `Expected ~135 Hz, got ${maleHz}`);

  const femaleHz = detectPitchYIN(synthesizeSine(235, sr, 2048), sr);
  assert.ok(femaleHz !== null, 'Expected non-null female F0');
  assert.ok(Math.abs(femaleHz - 235) < 3.0, `Expected ~235 Hz, got ${femaleHz}`);

  const silence = new Float32Array(2048);
  assert.equal(detectPitchYIN(silence, sr), null);
});

test('expectedContour generates accurate Tokyo pitch patterns', () => {
  // Heiban [0]: L H H H
  assert.deepEqual(expectedContour(4, 0), ['L', 'H', 'H', 'H']);
  // Atamadaka [1]: H L L
  assert.deepEqual(expectedContour(3, 1), ['H', 'L', 'L']);
  // Nakadaka [2] on 4 moras: L H L L
  assert.deepEqual(expectedContour(4, 2), ['L', 'H', 'L', 'L']);
  // Odaka [2] on 2 moras: L H
  assert.deepEqual(expectedContour(2, 2), ['L', 'H']);
});

test('splitMoras handles yoon combinations and small kana as single moras', () => {
  assert.deepEqual(splitMoras('きょう'), ['きょ', 'う']);
  assert.deepEqual(splitMoras('ぎゅうにゅう'), ['ぎゅ', 'う', 'にゅ', 'う']);
  assert.deepEqual(splitMoras('がっこう'), ['が', 'っ', 'こ', 'う']);
});

test('kanaToRomaji converts Hepburn romaji cleanly', () => {
  assert.equal(kanaToRomaji('しんぶん'), 'shinbun');
  assert.equal(kanaToRomaji('きっぷ'), 'kippu');
  assert.equal(kanaToRomaji('きょう'), 'kyou');
});

test('analyzePitchContour scores accurate vs mismatched pitch accent contours', () => {
  // Accurate Atamadaka [1] for あめ (rain)
  const goodSamples = generateSyntheticPitchSamples('あめ', 1, true, 180);
  const goodRes = analyzePitchContour(goodSamples, 'あめ', 1, '雨', '雨');
  assert.equal(goodRes.detectedPattern, 1);
  assert.ok(goodRes.pitchScore >= 85, `Expected high pitchScore, got ${goodRes.pitchScore}`);
  assert.ok(goodRes.overallScore >= 85, `Expected high overallScore, got ${goodRes.overallScore}`);
  assert.equal(goodRes.transcriptMatched, true);

  // Mismatched Heiban [0] spoken when Atamadaka [1] (rain) was expected
  const badSamples = generateSyntheticPitchSamples('あめ', 1, false, 180);
  const badRes = analyzePitchContour(badSamples, 'あめ', 1, '雨', '雨');
  assert.notEqual(badRes.detectedPattern, 1);
  assert.ok(badRes.pitchScore < 50, `Expected low pitchScore for wrong contour, got ${badRes.pitchScore}`);
});

test('computeTranscriptSimilarity matches kanji, hiragana, and partial matches', () => {
  assert.deepEqual(computeTranscriptSimilarity('雨', '雨', 'あめ'), { score: 100, matched: true });
  assert.deepEqual(computeTranscriptSimilarity('あめ', '雨', 'あめ'), { score: 100, matched: true });
  assert.equal(computeTranscriptSimilarity('くるま', '雨', 'あめ').matched, false);
});
