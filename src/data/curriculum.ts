import type {
  ConjugationQuestion,
  GrammarQuestion,
  StoryEntry,
} from '../types';

export interface LevelDef {
  title: string;
  mark: string;
  xp: number;
  testDesc: string;
  jlpt: 'Pre-N5' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
}

export const LEVELS: LevelDef[] = [
  { title: 'Hiragana Hatchling', mark: 'あ', xp: 0, testDesc: 'Read all 46 hiragana from a shuffled chart', jlpt: 'Pre-N5' },
  { title: 'Katakana Cub', mark: 'ア', xp: 150, testDesc: 'Read all 46 katakana from a shuffled chart', jlpt: 'Pre-N5' },
  { title: 'Kanji Sprout', mark: '日', xp: 350, testDesc: 'Recognize your first 25 kanji', jlpt: 'N5' },
  { title: 'Grammar Apprentice', mark: '文', xp: 650, testDesc: 'Score 80%+ on a core N5 particle quiz', jlpt: 'N5' },
  { title: 'Sentence Smith', mark: '話', xp: 1000, testDesc: 'Hold a 3-minute basic chat aloud', jlpt: 'N5' },
  { title: 'N5 Challenger', mark: '五', xp: 1500, testDesc: 'Pass a timed N5 mock exam (70%+)', jlpt: 'N5' },
  { title: 'N4 Wayfarer', mark: '四', xp: 2200, testDesc: 'Master core N4 kanji and te-form grammar', jlpt: 'N4' },
  { title: 'N4 Scholar', mark: '学', xp: 3000, testDesc: 'Pass a timed N4 mock exam (70%+)', jlpt: 'N4' },
  { title: 'N3 Pioneer', mark: '道', xp: 4000, testDesc: 'Read an N3 story and pass N3 grammar drills', jlpt: 'N3' },
  { title: 'N2 Strategist', mark: '二', xp: 5200, testDesc: 'Pass an N2 mock exam and master N2 pitch pairs', jlpt: 'N2' },
  { title: 'N1 Virtuoso', mark: '一', xp: 6600, testDesc: 'Pass an N1 mock exam with 70%+ accuracy', jlpt: 'N1' },
  { title: 'Nihongo Master', mark: '極', xp: 8200, testDesc: 'Top rank: maintain native-like pitch & fluency daily', jlpt: 'N1' },
];

export const DEFAULT_QUESTS: [string, string, number][] = [
  ['Finish SRS reviews', 'Kana and vocab due cards', 10],
  ['Complete one lesson', 'Grammar, story, or pitch lab', 10],
  ['Output & Voice task', 'Pronounce 5 words in Pitch Lab or shadow a clip', 20],
];

export const SKILLS: [string, string, number][] = [
  ['hira', 'Hiragana', 1],
  ['kata', 'Katakana', 1],
  ['kanji', 'Kanji', 1],
  ['vocab', 'Vocabulary', 1],
  ['gram', 'Grammar', 1],
  ['listen', 'Listening', 1],
  ['speak', 'Speaking & Pitch', 2],
  ['write', 'Writing', 2],
];

export const SKILL_RANKS: [number, string][] = [
  [0, 'Novice'],
  [60, 'Apprentice'],
  [180, 'Adept'],
  [420, 'Expert'],
  [900, 'Master'],
];

export const WEEKLY_BOSSES: string[] = [
  'Introduce yourself in Japanese for one minute, watching your pitch drops',
  'Score 85%+ on 5 minimal-pair words in the Voice & Pitch Lab',
  'Role-play ordering food: pronounce the whole dialogue aloud',
  'Describe your daily schedule in 5 Japanese sentences',
  'Write a 5-line diary entry using kana and kanji',
  'Shadow 5 phrases in the Speaking Studio at normal speed',
  'Read a graded story without furigana and pass its quiz',
  'Pass a Timed JLPT Mock Exam at your target level (N5–N1)',
];

const GM_N5_N4_RAW =
  "私＿学生です。|は|を,に,で|I am a student.|は marks the topic of the sentence.|N5;本＿読みます。|を|に,と,の|I read a book.|を marks the direct object of an action.|N5;七時＿起きます。|に|を,で,の|I get up at seven.|に marks a specific point in time.|N5;図書館＿勉強します。|で|に,を,の|I study at the library.|で marks the location where an action happens.|N5;友達＿話します。|と|を,で,の|I talk with a friend.|と means 'with' (together with someone).|N5;これは私＿本です。|の|を,に,で|This is my book.|の connects two nouns (possession).|N5;東京＿来ました。|から|を,の,と|I came from Tokyo.|から marks a starting point.|N5;犬＿好きです。|が|の,と,で|I like dogs.|好き takes が to mark what you like.|N5;電車＿行きます。|で|を,の,と|I go by train.|で marks the means of transport.|N5;駅＿行きます。|に|を,の,と|I go to the station.|に marks destination.|N5;この店は安い＿おいしいです。|し|を,に,で|This shop is cheap and delicious.|し lists multiple reasons or qualities.|N4;英語＿話せます。|が|に,で,と|I can speak English.|Potential verbs typically take が.|N4;東京は大阪＿大きいです。|より|から,まで,と|Tokyo is bigger than Osaka.|より means 'than' in comparisons.|N4;日本へ行ったことが＿。|あります|います,します,なります|I have been to Japan.|た-form + ことがある means 'have the experience of'.|N4;音楽を聞き＿勉強します。|ながら|たら,のに,ので|I study while listening to music.|Verb stem + ながら means simultaneous actions.|N4;約束した＿、彼は来ませんでした。|のに|ので,から,なら|Even though he promised, he didn't come.|のに expresses 'even though / despite'.|N4";

const GM_N3_N1: GrammarQuestion[] = [
  // N3
  {
    sentence: '日本の生活＿慣れてきました。',
    answer: 'に',
    distractors: ['を', 'で', 'から'],
    english: 'I have gotten used to life in Japan.',
    hint: '慣れる (to get used to) takes the particle に.',
    level: 'N3',
  },
  {
    sentence: '雨が降る＿、試合が中止になった。',
    answer: 'せいで',
    distractors: ['おかげで', 'ために', 'ように'],
    english: 'Because it rained, the match was canceled.',
    hint: 'せいで expresses a negative cause ("due to / because of").',
    level: 'N3',
  },
  {
    sentence: '毎日練習した＿、漢字が書けるようになった。',
    answer: 'おかげで',
    distractors: ['せいで', 'ばかりに', 'ものの'],
    english: 'Thanks to practicing every day, I became able to write kanji.',
    hint: 'おかげで expresses a positive cause ("thanks to").',
    level: 'N3',
  },
  {
    sentence: '忙しくて、昼ごはんを食べる時間＿ない。',
    answer: 'さえ',
    distractors: ['こそ', 'しか', 'ばかり'],
    english: "I'm so busy I don't even have time to eat lunch.",
    hint: 'さえ emphasizes an extreme example ("even").',
    level: 'N3',
  },
  {
    sentence: '彼は学生＿、とても礼儀正しい。',
    answer: 'にしては',
    distractors: ['にとって', 'について', 'に対して'],
    english: 'For a student, he is very polite.',
    hint: 'にしては means "for a ... / considering that ...".',
    level: 'N3',
  },
  {
    sentence: '風邪をひかない＿、毎日手洗いをしています。',
    answer: 'ように',
    distractors: ['ために', 'そうに', 'ばかりに'],
    english: 'I wash my hands daily so that I do not catch a cold.',
    hint: 'Negative potential/intransitive goal uses 〜ないように.',
    level: 'N3',
  },
  // N2
  {
    sentence: 'この問題は時間をかけて検討する＿値する。',
    answer: 'に',
    distractors: ['を', 'で', 'へ'],
    english: 'This issue is worth taking the time to examine.',
    hint: '〜に値する (ni atai suru) means "to be worthy of".',
    level: 'N2',
  },
  {
    sentence: 'インターネットの普及＿、情報の伝達が速くなった。',
    answer: 'に伴って',
    distractors: ['にかかわらず', 'をはじめ', 'どころか'],
    english: 'Along with the spread of the internet, information transmission became faster.',
    hint: '〜に伴って expresses an accompanying change ("along with").',
    level: 'N2',
  },
  {
    sentence: '年齢や性別＿、誰でも参加できます。',
    answer: 'にかかわらず',
    distractors: ['にあたって', 'に応じて', 'をめぐって'],
    english: 'Regardless of age or gender, anyone can participate.',
    hint: '〜にかかわらず means "regardless of".',
    level: 'N2',
  },
  {
    sentence: '新しい制度の導入＿、活発な議論が行われた。',
    answer: 'をめぐって',
    distractors: ['に沿って', 'にわたって', 'に反して'],
    english: 'Lively debate took place surrounding the introduction of the new system.',
    hint: '〜をめぐって means "concerning / surrounding (a disputed topic)".',
    level: 'N2',
  },
  {
    sentence: '彼は日本語が話せる＿、漢字の読み書きも完璧だ。',
    answer: 'ばかりか',
    distractors: ['ばかりに', 'ものの', 'わりに'],
    english: 'Not only can he speak Japanese, his kanji reading and writing are also flawless.',
    hint: '〜ばかりか means "not only ... but also".',
    level: 'N2',
  },
  // N1
  {
    sentence: 'その計画は予算不足＿、白紙に戻された。',
    answer: 'ゆえに',
    distractors: ['ながらも', 'とあって', 'ならではの'],
    english: 'Due to a lack of budget, the plan was sent back to the drawing board.',
    hint: '〜ゆえに is formal literary/written language for "because of / due to".',
    level: 'N1',
  },
  {
    sentence: 'いかなる困難があろう＿、信念を貫くつもりだ。',
    answer: 'とも',
    distractors: ['ともなく', 'ながら', 'ばかりに'],
    english: 'No matter what difficulties arise, I intend to stick to my convictions.',
    hint: 'いかなる〜うとも means "no matter what ... may be".',
    level: 'N1',
  },
  {
    sentence: '長年の努力＿、ついにこの発見に至った。',
    answer: 'の末に',
    distractors: ['を機に', 'をよそに', 'に至っては'],
    english: 'After years of effort, we finally arrived at this discovery.',
    hint: '〜の末に means "after a long process of ..., finally".',
    level: 'N1',
  },
  {
    sentence: '周囲の反対＿、彼は独立を決意した。',
    answer: 'をよそに',
    distractors: ['を踏まえて', 'を皮切りに', 'を余儀なくされ'],
    english: 'Paying no heed to the opposition around him, he decided to go independent.',
    hint: '〜をよそに means "ignoring / regardless of others\' reactions".',
    level: 'N1',
  },
  {
    sentence: '彼女はプロのピアニスト＿、美しい音色を奏でる。',
    answer: 'ならではの',
    distractors: ['ごときの', 'たるもの', 'あっての'],
    english: 'She produces a beautiful tone unique to a professional pianist.',
    hint: '〜ならではの means "distinctive to / possible only for".',
    level: 'N1',
  },
];

export const GRAMMAR_BANK: GrammarQuestion[] = [
  ...GM_N5_N4_RAW.split(';').map((x) => {
    const [sentence, answer, distStr, english, hint, lvl] = x.split('|');
    return {
      sentence,
      answer,
      distractors: distStr.split(','),
      english,
      hint,
      level: lvl as 'N5' | 'N4',
    };
  }),
  ...GM_N3_N1,
];

export const CONJUGATIONS: ConjugationQuestion[] = [
  { base: '食べる', reading: 'たべる', form: 'Te-form (て)', answer: '食べて', distractors: ['食べって', '食べんで', '食べいて'], hint: 'Ichidan (る-verb): drop る and add て.', level: 'N5' },
  { base: '飲む', reading: 'のむ', form: 'Te-form (て)', answer: '飲んで', distractors: ['飲て', '飲って', '飲いて'], hint: 'Godan ending in む/ぶ/ぬ → んで.', level: 'N5' },
  { base: '行く', reading: 'いく', form: 'Te-form (て)', answer: '行って', distractors: ['行いて', '行んで', '行して'], hint: 'Exception! 行く takes って instead of いて.', level: 'N5' },
  { base: '買う', reading: 'かう', form: 'Plain Negative (ない)', answer: '買わない', distractors: ['買あない', '買ない', '買らない'], hint: 'Godan ending in う shifts to わ + ない.', level: 'N5' },
  { base: '高い', reading: 'たかい', form: 'Past Tense (い-adj)', answer: '高かった', distractors: ['高いでした', '高くた', '高った'], hint: 'い-adjective: drop い and add かった.', level: 'N5' },
  { base: '読む', reading: 'よむ', form: 'Potential (can do)', answer: '読める', distractors: ['読まれる', '読ける', '読べる'], hint: 'Godan: shift む → め + る (読める = can read).', level: 'N4' },
  { base: '食べる', reading: 'たべる', form: 'Potential (can do)', answer: '食べられる', distractors: ['食べれる', '食べえる', '食べける'], hint: 'Ichidan: drop る and add られる.', level: 'N4' },
  { base: '行く', reading: 'いく', form: "Volitional (let's)", answer: '行こう', distractors: ['行よう', '行おう', '行そう'], hint: "Godan: shift く → こ + う (行こう = let's go).", level: 'N4' },
  { base: '書く', reading: 'かく', form: 'Causative (make/let)', answer: '書かせる', distractors: ['書かれる', '書ける', '書こせる'], hint: 'Godan: shift く → か + せる (make/let write).', level: 'N3' },
  { base: '見る', reading: 'みる', form: 'Causative-Passive', answer: '見させられる', distractors: ['見られる', '見させる', '見られさせる'], hint: 'Ichidan: drop る + させられる (be made to watch).', level: 'N3' },
  { base: '待つ', reading: 'まつ', form: 'Causative-Passive (short)', answer: '待たされる', distractors: ['待たせられる', '待たせる', '待たれる'], hint: 'Godan (except す): a-stem + される (short causative-passive).', level: 'N2' },
  { base: 'する', reading: 'する', form: 'Conditional (えば)', answer: 'すれば', distractors: ['したら', 'しれば', 'すれれば'], hint: 'Irregular verb する → すれば (if one does).', level: 'N3' },
  { base: '来る', reading: 'くる', form: 'Imperative (command)', answer: '来い', distractors: ['来れ', '来ろ', '来よ'], hint: 'Irregular verb 来る imperative is 来い (こい).', level: 'N2' },
  { base: '見る', reading: 'みる', form: 'Humble (謙譲語)', answer: '拝見する', distractors: ['ご覧になる', 'お見えになる', 'おっしゃる'], hint: '拝見する (haiken suru) is the humble form of 見る.', level: 'N2' },
  { base: '言う', reading: 'いう', form: 'Honorific (尊敬語)', answer: 'おっしゃる', distractors: ['申し上げる', '申す', '伺う'], hint: 'おっしゃる is the honorific form of 言う.', level: 'N1' },
  { base: '知る', reading: 'しる', form: 'Literary Negative (ぬ)', answer: '知らぬ', distractors: ['知れぬ', '知るぬ', '知りぬ'], hint: 'Classical/N1 literary negative: a-stem + ぬ (知らぬ = unknown).', level: 'N1' },
];

export const STORIES: StoryEntry[] = [
  {
    id: 's1',
    level: 'N5',
    title: '朝の習慣',
    en: 'Morning Routine',
    lines: [
      { html: '<ruby>私<rt>わたし</rt></ruby>は<ruby>毎日<rt>まいにち</rt></ruby><ruby>七時<rt>しちじ</rt></ruby>に<ruby>起<rt>お</rt></ruby>きます。', kana: 'わたしはまいにちしちじにおきます。', english: 'I wake up at seven every day.' },
      { html: 'まず、<ruby>冷<rt>つめ</rt></ruby>たい<ruby>水<rt>みず</rt></ruby>を<ruby>飲<rt>の</rt></ruby>みます。', kana: 'まず、つめたいみずをのみます。', english: 'First, I drink cold water.' },
      { html: 'それから、パンと<ruby>果物<rt>くだもの</rt></ruby>を<ruby>食<rt>た</rt></ruby>べます。', kana: 'それから、パンとくだものをたべます。', english: 'Then I eat bread and fruit.' },
      { html: '<ruby>八時<rt>はちじ</rt></ruby>に<ruby>電車<rt>でんしゃ</rt></ruby>で<ruby>学校<rt>がっこう</rt></ruby>へ<ruby>行<rt>い</rt></ruby>きます。', kana: 'はちじにでんしゃでがっこうへいきます。', english: 'At eight, I go to school by train.' },
    ],
    question: 'How does the narrator go to school?',
    options: ['By train', 'By bus', 'On foot', 'By bicycle'],
    answer: 'By train',
  },
  {
    id: 's2',
    level: 'N5',
    title: '公園の散歩',
    en: 'A Walk in the Park',
    lines: [
      { html: '<ruby>今日<rt>きょう</rt></ruby>はとてもいい<ruby>天気<rt>てんき</rt></ruby>です。', kana: 'きょうはとてもいいてんきです。', english: 'Today the weather is very nice.' },
      { html: '<ruby>友達<rt>ともだち</rt></ruby>と<ruby>大<rt>おお</rt></ruby>きい<ruby>公園<rt>こうえん</rt></ruby>を<ruby>散歩<rt>さんぽ</rt></ruby>しました。', kana: 'ともだちとおおきいこうえんをさんぽしました。', english: 'I walked through the big park with a friend.' },
      { html: '<ruby>赤<rt>あか</rt></ruby>い<ruby>花<rt>はな</rt></ruby>と<ruby>白<rt>しろ</rt></ruby>い<ruby>犬<rt>いぬ</rt></ruby>を<ruby>見<rt>み</rt></ruby>ました。', kana: 'あかいはなとしろいいぬをみました。', english: 'We saw red flowers and a white dog.' },
      { html: '<ruby>公園<rt>こうえん</rt></ruby>の<ruby>前<rt>まえ</rt></ruby>の<ruby>店<rt>みせ</rt></ruby>でお<ruby>茶<rt>ちゃ</rt></ruby>を<ruby>飲<rt>の</rt></ruby>みました。', kana: 'こうえんのまえのみせでおちゃをのみました。', english: 'We drank tea at a shop in front of the park.' },
    ],
    question: 'What did they drink at the shop?',
    options: ['Tea', 'Milk', 'Coffee', 'Water'],
    answer: 'Tea',
  },
  {
    id: 's4',
    level: 'N4',
    title: '京都への旅行',
    en: 'Trip to Kyoto',
    lines: [
      { html: '<ruby>来月<rt>らいげつ</rt></ruby>、<ruby>京都<rt>きょうと</rt></ruby>へ<ruby>旅行<rt>りょこう</rt></ruby>する<ruby>計画<rt>けいかく</rt></ruby>を<ruby>立<rt>た</rt></ruby>てました。', kana: 'らいげつ、きょうとへりょこうするけいかくをたてました。', english: 'I made a plan to travel to Kyoto next month.' },
      { html: '<ruby>出発<rt>しゅっぱつ</rt></ruby>の<ruby>前<rt>まえ</rt></ruby>に、ホテルを<ruby>予約<rt>よやく</rt></ruby>しておきます。', kana: 'しゅっぱつのまえに、ホテルをよやくしておきます。', english: 'Before departing, I will reserve a hotel in advance.' },
      { html: '<ruby>古<rt>ふる</rt></ruby>い<ruby>町<rt>まち</rt></ruby>の<ruby>景色<rt>けしき</rt></ruby>を<ruby>写真<rt>しゃしん</rt></ruby>にとりたいです。', kana: 'ふるいまちのけしきをしゃしんにとりたいです。', english: 'I want to take photos of the old town scenery.' },
      { html: '<ruby>日本料理<rt>にほんりょうり</rt></ruby>も<ruby>食<rt>た</rt></ruby>べてみたいです。', kana: 'にほんりょうりもたべてみたいです。', english: 'I also want to try eating Japanese cuisine.' },
    ],
    question: 'What will the narrator do before departing?',
    options: ['Reserve a hotel', 'Buy a bicycle', 'Visit a hospital', 'Take an exam'],
    answer: 'Reserve a hotel',
  },
  {
    id: 's3_n3',
    level: 'N3',
    title: '失敗から学ぶ',
    en: 'Learning from Mistakes',
    lines: [
      { html: '<ruby>初<rt>はじ</rt></ruby>めてのプレゼンで、<ruby>緊張<rt>きんちょう</rt></ruby>のあまり<ruby>言葉<rt>ことば</rt></ruby>に<ruby>詰<rt>つ</rt></ruby>まってしまった。', kana: 'はじめてのプレゼンで、きんちょうのあまりことばにつまってしまった。', english: 'During my first presentation, I was so nervous that I stumbled over my words.' },
      { html: 'しかし、その<ruby>失敗<rt>しっぱい</rt></ruby>のおかげで、<ruby>事前<rt>じぜん</rt></ruby>の<ruby>準備<rt>じゅんび</rt></ruby>の<ruby>大切<rt>たいせつ</rt></ruby>さに<ruby>気<rt>き</rt></ruby>づいた。', kana: 'しかし、そのしっぱいのおかげで、じぜんのじゅんびのたいせつさにきづいた。', english: 'However, thanks to that failure, I realized the importance of advance preparation.' },
      { html: '<ruby>次<rt>つぎ</rt></ruby>の<ruby>機会<rt>きかい</rt></ruby>には、<ruby>声<rt>こえ</rt></ruby>の<ruby>抑揚<rt>よくよう</rt></ruby>やピッチも<ruby>練習<rt>れんしゅう</rt></ruby>してから<ruby>臨<rt>のぞ</rt></ruby>むつもりだ。', kana: 'つぎのきかいには、こえのよくようやピッチもれんしゅうしてからのぞむつもりだ。', english: 'Next time, I plan to practice vocal intonation and pitch before stepping up.' },
    ],
    question: 'What did the narrator realize from the mistake?',
    options: ['The importance of advance preparation', 'That presentations are useless', 'To speak much faster', 'To avoid public speaking'],
    answer: 'The importance of advance preparation',
  },
  {
    id: 's2_n2',
    level: 'N2',
    title: '働き方の変化',
    en: 'Changing Work Styles',
    lines: [
      { html: 'デジタル<ruby>技術<rt>ぎじゅつ</rt></ruby>の<ruby>普及<rt>ふきゅう</rt></ruby>に<ruby>伴<rt>ともな</rt></ruby>って、<ruby>場所<rt>ばしょ</rt></ruby>を<ruby>問<rt>と</rt></ruby>わず<ruby>働<rt>はたら</rt></ruby>ける<ruby>環境<rt>かんきょう</rt></ruby>が<ruby>整<rt>ととの</rt></ruby>ってきた。', kana: 'デジタルぎじゅつのふきゅうにともなって、ばしょをとわずはたらけるかんきょうがととのってきた。', english: 'Along with the spread of digital tech, environments for working from anywhere have developed.' },
      { html: '一方で、<ruby>対面<rt>たいめん</rt></ruby>のコミュニケーションが<ruby>減<rt>へ</rt></ruby>ることで<ruby>課題<rt>かだい</rt></ruby>も<ruby>生<rt>しょう</rt></ruby>じている。', kana: 'いっぽうで、たいめんのコミュニケーションがへることでかだいもしょうじている。', english: 'On the other hand, challenges have arisen as face-to-face communication decreases.' },
      { html: '<ruby>効率<rt>こうりつ</rt></ruby>と<ruby>信頼<rt>しんらい</rt></ruby>をどう<ruby>両立<rt>りょうりつ</rt></ruby>させるかが、今後の<ruby>課題<rt>かだい</rt></ruby>となっている。', kana: 'こうりつとしんらいをどうりょうりつさせるかが、こんごのかだいとなっている。', english: 'How to balance efficiency and trust has become an ongoing challenge.' },
    ],
    question: 'What is identified as the key challenge moving forward?',
    options: ['Balancing efficiency and trust', 'Eliminating digital technology', 'Banning remote work', 'Shortening lunch breaks'],
    answer: 'Balancing efficiency and trust',
  },
  {
    id: 's1_n1',
    level: 'N1',
    title: '言葉の余白',
    en: 'The Space Between Words',
    lines: [
      { html: '<ruby>言語<rt>げんご</rt></ruby>とは<ruby>単<rt>たん</rt></ruby>に<ruby>情報<rt>じょうほう</rt></ruby>を<ruby>伝達<rt>でんたつ</rt></ruby>する<ruby>道具<rt>どうぐ</rt></ruby>にとどまらず、<ruby>文化<rt>ぶんか</rt></ruby>の<ruby>記憶<rt>きおく</rt></ruby>を<ruby>宿<rt>やど</rt></ruby>す<ruby>器<rt>うつわ</rt></ruby>でもある。', kana: 'げんごとはたんにじょうほうをでんたつするどうぐにとどまらず、ぶんかのきおくをやどすうつわでもある。', english: 'Language is not merely a tool for conveying information, but also a vessel housing cultural memory.' },
      { html: 'あえて<ruby>語<rt>かた</rt></ruby>られない「<ruby>余白<rt>よはく</rt></ruby>」にこそ、<ruby>話<rt>はな</rt></ruby>し<ruby>手<rt>て</rt></ruby>の<ruby>真意<rt>しんい</rt></ruby>や<ruby>美意識<rt>びいしき</rt></ruby>が<ruby>表<rt>あらわ</rt></ruby>れることがある。', kana: 'あえてかたられないよはくにこそ、はなしてのしんいやびいしきがあらわれることがある。', english: 'It is precisely in the unspoken margin that a speaker’s true intent and aesthetic sense may emerge.' },
      { html: '<ruby>表面<rt>ひょうめん</rt></ruby>的な<ruby>意味<rt>いみ</rt></ruby>だけでなく、<ruby>声<rt>こえ</rt></ruby>の<ruby>高低<rt>こうてい</rt></ruby>や<ruby>間<rt>ま</rt></ruby>を<ruby>洞察<rt>どうさつ</rt></ruby>することで、<ruby>初<rt>はじ</rt></ruby>めて深い<ruby>理解<rt>りかい</rt></ruby>に至るのだ。', kana: 'ひょうめんてきないみだけでなく、こえのこうていやまをどうさつすることで、はじめてふかいりかいにいたるのだ。', english: 'Only by discerning pitch rises/falls and pauses—not just surface meaning—do we reach deep understanding.' },
    ],
    question: 'According to the passage, how is deep understanding achieved?',
    options: ['By discerning pitch and pauses alongside surface meaning', 'By speaking as loudly as possible', 'By ignoring cultural memory', 'By memorizing dictionaries literally'],
    answer: 'By discerning pitch and pauses alongside surface meaning',
  },
];

export const SHADOW_LINES: [string, string, string, 'N5' | 'N4' | 'N3' | 'N2' | 'N1'][] = [
  ['はじめまして、よろしくおねがいします。', 'Nice to meet you, please treat me well.', 'Greeting', 'N5'],
  ['すみません、えきはどこですか。', 'Excuse me, where is the station?', 'Travel', 'N5'],
  ['これをひとつください。', 'One of these, please.', 'Shopping', 'N5'],
  ['もういちどゆっくりいってください。', 'Please say that again slowly.', 'Survival', 'N5'],
  ['にほんごをまいにちべんきょうしています。', 'I study Japanese every day.', 'Daily', 'N4'],
  ['しゃしんをとってもいいですか。', 'May I take a photo?', 'Travel', 'N4'],
  ['おせわになっております。', 'Thank you for your continued support.', 'Business', 'N3'],
  ['ごけんとうのほど、よろしくおねがいいたします。', 'Thank you kindly for your consideration.', 'Formal', 'N2'],
  ['おそれいりますが、もういちどごかくにんいただけますか。', 'I beg your pardon, could you double-check that?', 'Keigo', 'N1'],
];

export interface TrophyDef {
  icon: string;
  title: string;
  desc: string;
  check: (s: {
    xp: number;
    kh: number;
    kk: number;
    best: number;
    bosses: number;
    perfect: number;
    mins: number;
    out: number;
    nk: number;
    srValues: { b: number }[];
    srCount: number;
    dcStreak: number;
    packMaxed: boolean;
    storiesDone: number;
    kanjiMastCount: number;
    pitchMasteredCount: number;
    customCount: number;
    vc: number;
    gc: number;
    lc: number;
    cc: number;
    wc: number;
    fc: number;
    sprint: number;
    mockPass: boolean;
    n4Studied: number;
    n3Studied: number;
    n2Studied: number;
    n1Studied: number;
  }) => boolean;
}

export const TROPHIES: TrophyDef[] = [
  { icon: '🌱', title: 'First Step', desc: 'Earn any XP', check: (s) => s.xp > 0 },
  { icon: '✨', title: 'Kana Starter', desc: 'Collect 10 kana', check: (s) => s.kh + s.kk >= 10 },
  { icon: 'あ', title: 'Hiragana Complete', desc: 'Collect all 46 hiragana', check: (s) => s.kh >= 46 },
  { icon: 'ア', title: 'Katakana Complete', desc: 'Collect all 46 katakana', check: (s) => s.kk >= 46 },
  { icon: '🔥', title: 'Week Warrior', desc: '7-day streak', check: (s) => s.best >= 7 },
  { icon: '🏮', title: 'Fortnight Focus', desc: '14-day streak', check: (s) => s.best >= 14 },
  { icon: '🗻', title: 'Month Master', desc: '30-day streak', check: (s) => s.best >= 30 },
  { icon: '⭐', title: '500 Club', desc: 'Reach 500 XP', check: (s) => s.xp >= 500 },
  { icon: '💎', title: '1000 Club', desc: 'Reach 1,000 XP', check: (s) => s.xp >= 1000 },
  { icon: '⚔️', title: 'Boss Slayer', desc: 'Win a weekly boss', check: (s) => s.bosses >= 1 },
  { icon: '👑', title: 'Boss Hunter', desc: 'Win 4 bosses', check: (s) => s.bosses >= 4 },
  { icon: '🎯', title: 'Perfect Day', desc: 'Clear all 3 quests in a day', check: (s) => s.perfect >= 1 },
  { icon: '🕐', title: 'Ten Hours In', desc: 'Log 10 hours', check: (s) => s.mins >= 600 },
  { icon: '🗣️', title: 'Output Hero', desc: '2 hours speaking/writing', check: (s) => s.out >= 120 },
  { icon: '📖', title: 'Word Nerd', desc: '20 correct word answers', check: (s) => s.vc >= 20 },
  { icon: '📚', title: 'Vocab Vet', desc: '100 correct word answers', check: (s) => s.vc >= 100 },
  { icon: '⚡', title: 'Sprint Ace', desc: 'Score 25 in a sprint', check: (s) => s.sprint >= 25 },
  { icon: '📅', title: 'Daily Devotee', desc: '7-day daily challenge streak', check: (s) => s.dcStreak >= 7 },
  { icon: '🈴', title: 'Pack Master', desc: 'Master every kanji in a pack', check: (s) => s.packMaxed },
  { icon: '🧠', title: 'Memory Keeper', desc: '20 words at Box 3+', check: (s) => s.srValues.filter((e) => e.b >= 3).length >= 20 },
  { icon: '🏯', title: 'Kana Sage', desc: 'Collect all 208 kana', check: (s) => s.nk >= 208 },
  { icon: '⛩️', title: 'Particle Pro', desc: '30 correct grammar answers', check: (s) => s.gc >= 30 },
  { icon: '🎧', title: 'Keen Ear', desc: '20 correct listening answers', check: (s) => s.lc >= 20 },
  { icon: '⚙️', title: 'Form Shifter', desc: '20 correct conjugation answers', check: (s) => s.cc >= 20 },
  { icon: '🖌️', title: 'Calligrapher', desc: 'Practice 15 characters on pad', check: (s) => s.wc >= 15 },
  { icon: '🃏', title: 'Flashcard Fan', desc: 'Review 25 flashcards', check: (s) => s.fc >= 25 },
  { icon: '📕', title: 'Story Reader', desc: 'Finish your first graded story', check: (s) => s.storiesDone >= 1 },
  { icon: '漢', title: 'Kanji Adept', desc: 'Master 10 Kanji in Kanji Studio', check: (s) => s.kanjiMastCount >= 10 },
  { icon: '🎓', title: 'JLPT Ready', desc: 'Pass a Timed JLPT Mini-Exam (70%+)', check: (s) => s.mockPass },
  { icon: '🎙️', title: 'Pitch Initiated', desc: 'Score 75%+ on your first Pitch Lab word', check: (s) => s.pitchMasteredCount >= 1 },
  { icon: '〰️', title: 'Pitch Virtuoso', desc: 'Master 10 words in the Voice & Pitch Lab', check: (s) => s.pitchMasteredCount >= 10 },
  { icon: '🌿', title: 'N4 Explorer', desc: 'Study 15 N4 words', check: (s) => s.n4Studied >= 15 },
  { icon: '⛩️', title: 'N3 Pioneer', desc: 'Study 10 N3 words', check: (s) => s.n3Studied >= 10 },
  { icon: '🏯', title: 'N2 Strategist', desc: 'Study 10 N2 words', check: (s) => s.n2Studied >= 10 },
  { icon: '🐉', title: 'N1 Virtuoso', desc: 'Study 10 N1 words', check: (s) => s.n1Studied >= 10 },
  { icon: '🌟', title: 'Nihongo Legend', desc: 'Reach 5,000 XP', check: (s) => s.xp >= 5000 },
];
