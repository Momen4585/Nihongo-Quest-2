import type { KanaSetKey } from '../types';

export const H = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'.split('');
export const R = 'a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n'.split(' ');
export const K = H.map((c) => String.fromCharCode(c.charCodeAt(0) + 96));

export const VH = 'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ'.split('');
export const VK = VH.map((c) => String.fromCharCode(c.charCodeAt(0) + 96));
export const VR = 'ga gi gu ge go za ji zu ze zo da di du de do ba bi bu be bo pa pi pu pe po'.split(' ');

export const YH = 'きゃきゅきょしゃしゅしょちゃちゅちょにゃにゅにょひゃひゅひょみゃみゅみょりゃりゅりょぎゃぎゅぎょじゃじゅじょびゃびゅびょぴゃぴゅぴょ'.match(/../g) || [];
export const YK = YH.map((s) => [...s].map((c) => String.fromCharCode(c.charCodeAt(0) + 96)).join(''));
export const YR = 'kya kyu kyo sha shu sho cha chu cho nya nyu nyo hya hyu hyo mya myu myo rya ryu ryo gya gyu gyo ja ju jo bya byu byo pya pyu pyo'.split(' ');

export const SETS: Record<KanaSetKey, [string[], string[]]> = {
  h: [H, R],
  k: [K, R],
  d: [VH, VR],
  e: [VK, VR],
  y: [YH, YR],
  z: [YK, YR],
};

export const SCOPE_SETS: Record<'b' | 'h' | 'k' | 'a', KanaSetKey[]> = {
  b: ['h', 'k'],
  h: ['h', 'd', 'y'],
  k: ['k', 'e', 'z'],
  a: ['h', 'k', 'd', 'e', 'y', 'z'],
};

export const GOJUON_MAP: (number | null)[] = [
  0, 1, 2, 3, 4,
  5, 6, 7, 8, 9,
  10, 11, 12, 13, 14,
  15, 16, 17, 18, 19,
  20, 21, 22, 23, 24,
  25, 26, 27, 28, 29,
  30, 31, 32, 33, 34,
  35, null, 36, null, 37,
  38, 39, 40, 41, 42,
  43, null, null, null, 44,
  45, null, null, null, null,
];

export const STROKE_HINTS: Record<string, string> = {
  あ: '1. Short horizontal left→right · 2. Curved vertical through center · 3. Sweeping loop around',
  い: '1. Left curved hook down · 2. Shorter right curve',
  う: '1. Top slanted dash · 2. Large sweeping right curve',
  え: '1. Top dash · 2. Z-like horizontal, diagonal down-left, then wave right',
  お: '1. Horizontal · 2. Vertical down & big loop right · 3. Small top-right dot',
  か: '1. Horizontal-hook curve · 2. Diagonal through · 3. Right dot',
  き: '1. Top bar · 2. Second bar · 3. Slanted stem · 4. Bottom curve',
  く: '1. Single crisp angle: diagonal down-left, then down-right',
  け: '1. Left vertical with tiny flick · 2. Short horizontal · 3. Right vertical curving left',
  こ: '1. Top slight curve with hook · 2. Bottom saucer curve',
  さ: '1. Horizontal bar · 2. Slanted stem · 3. Bottom curve',
  し: '1. Single fishhook stroke: straight down then sweep up-right',
  す: '1. Horizontal bar · 2. Vertical down, small loop left, tail down',
  せ: '1. Long horizontal · 2. Right short stem with hook · 3. Left L-curve',
  そ: '1. One continuous zig-zag then sweeping C-curve below',
  た: '1. Horizontal · 2. Diagonal down-left · 3. Top-right curve · 4. Bottom-right curve',
  ち: '1. Horizontal · 2. Vertical curving into a big round belly right',
  つ: '1. One smooth wave arching right and curling back left',
  て: '1. Horizontal right, then curve smoothly down and right',
  と: '1. Short diagonal down-right · 2. Curved hook sweeping down and right',
  日: '1. Left vertical · 2. Top & right L-frame · 3. Middle bar · 4. Bottom closing bar',
  月: '1. Left curved vertical · 2. Top & right hook · 3. Upper bar · 4. Lower bar',
  山: '1. Center tall vertical · 2. Left L-stroke · 3. Right vertical',
  川: '1. Left curved line · 2. Center straight short line · 3. Right long vertical',
  人: '1. Long sweeping left leg · 2. Supporting right leg from mid-stem',
  口: '1. Left vertical · 2. Top & right corner · 3. Bottom closing stroke',
  木: '1. Horizontal · 2. Center vertical · 3. Left diagonal · 4. Right diagonal',
  水: '1. Center vertical hook · 2. Left angle · 3. Right top flick · 4. Right sweep',
  火: '1. Left dot · 2. Right flick · 3. Center left sweep · 4. Right leg',
  大: '1. Horizontal · 2. Center left sweep · 3. Right diagonal leg',
};

const KANA_ROMAJI_MAP: Record<string, string> = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo', しゃ: 'sha', しゅ: 'shu', しょ: 'sho',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho', にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo', みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo', ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  じゃ: 'ja', じゅ: 'ju', じょ: 'jo', びゃ: 'bya', びゅ: 'byu', びょ: 'byo',
  ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo', ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo',
  てぃ: 'ti', でぃ: 'di', うぃ: 'wi', うぇ: 'we', うぉ: 'wo',
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
  '。': '. ', '、': ', ', '？': '? ', '！': '! ', '「': '"', '」': '"',
};

export function toHiragana(str: string): string {
  return String(str || '').replace(/[\u30a1-\u30f6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

export function kanaToRomaji(input: string): string {
  const h = toHiragana(input);
  let out = '';
  for (let i = 0; i < h.length; i++) {
    const ch = h[i];
    if (ch === 'っ') {
      const next2 = KANA_ROMAJI_MAP[h.slice(i + 1, i + 3)];
      const next1 = KANA_ROMAJI_MAP[h[i + 1]];
      const nxt = next2 || next1 || '';
      if (nxt.startsWith('ch')) out += 't';
      else if (nxt && /^[a-z]/.test(nxt)) out += nxt[0];
      continue;
    }
    if (ch === 'ー') {
      const m = out.match(/[aeiou]$/);
      if (m) out += m[0];
      continue;
    }
    const pair = h.slice(i, i + 2);
    if (KANA_ROMAJI_MAP[pair]) {
      out += KANA_ROMAJI_MAP[pair];
      i++;
      continue;
    }
    if (ch === 'ん') {
      const nxt = KANA_ROMAJI_MAP[h[i + 1]] || '';
      out += /^[aiueoy]/.test(nxt) ? "n'" : 'n';
      continue;
    }
    out += KANA_ROMAJI_MAP[ch] != null ? KANA_ROMAJI_MAP[ch] : ch;
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function splitMoras(kana: string): string[] {
  const s = String(kana || '').replace(/[^\u3040-\u30ffー]/g, '');
  const small = /[ゃゅょぁぃぅぇぉャュョァィゥェォ]/;
  const out: string[] = [];
  for (const ch of s) {
    if (small.test(ch) && out.length) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}
