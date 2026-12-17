import type { WordEntry, PitchMinimalPair } from '../types';

export const PITCH: Record<string, number> = {
  あめ: 1, はし: 1, にほん: 2, にほんご: 0, せんせい: 3, がくせい: 0, ともだち: 0, かぞく: 1,
  おかあさん: 2, おとうさん: 2, おにいさん: 2, おねえさん: 2, いもうと: 4, おとうと: 4,
  みず: 0, おちゃ: 0, ごはん: 1, パン: 1, にく: 2, さかな: 0, やさい: 0, くだもの: 2,
  りんご: 0, たまご: 2, ぎゅうにゅう: 0, コーヒー: 3, おさけ: 0, あさ: 1, ひる: 2, よる: 1,
  きょう: 1, あした: 3, きのう: 2, いま: 1, まいにち: 1, じかん: 0, とし: 2, つき: 2,
  ひ: 0, やま: 2, かわ: 2, うみ: 1, そら: 1, ゆき: 2, かぜ: 0, はな: 2,
  き: 1, いぬ: 2, ねこ: 1, とり: 0, くるま: 0, でんしゃ: 0, えき: 1, みち: 0, まち: 2,
  いえ: 2, へや: 2, がっこう: 0, だいがく: 0, びょういん: 0, ぎんこう: 0, としょかん: 2,
  みせ: 2, レストラン: 1, ホテル: 1, くうこう: 0, しごと: 0, かいしゃ: 0, おかね: 0,
  ほん: 1, しんぶん: 0, てがみ: 0, でんわ: 0, かばん: 0, とけい: 0, かさ: 1, くつ: 2,
  ふく: 2, めがね: 1, つくえ: 0, いす: 0, まど: 1, ドア: 1, ベッド: 1, テレビ: 1,
  たべる: 2, のむ: 1, いく: 0, くる: 1, かえる: 1, みる: 1, きく: 0, はなす: 2,
  よむ: 1, かく: 1, かう: 0, うる: 0, まつ: 1, あう: 1, やすむ: 2, はたらく: 0,
  べんきょう: 0, れんしゅう: 0, りょこう: 0, りょうり: 1, うんどう: 0, おんがく: 1,
  えいが: 1, しゃしん: 0, おおきい: 3, ちいさい: 3, たかい: 2, やすい: 2, あたらしい: 4,
  ふるい: 2, いい: 1, わるい: 2, ながい: 2, みじかい: 3, あつい: 2, さむい: 2,
  おいしい: 3, たのしい: 3, むずかしい: 4, やさしい: 0, いそがしい: 4, ひま: 0,
  げんき: 1, きれい: 1, しずか: 1, べんり: 1, すき: 2, じょうず: 3, へた: 2,
  ありがとう: 2, おはよう: 0, こんにちは: 0, こんばんは: 0, さようなら: 4, すみません: 4,
  いただきます: 5, ごちそうさま: 0, おねがいします: 0, だいじょうぶ: 3,
  // N4-N1 pitch entries
  うんてん: 0, けいかく: 0, けいけん: 0, せつめい: 0, いけん: 1, りゆう: 0, しゅみ: 1, ぶんか: 1, れきし: 0, けいざい: 1, しゃかい: 1,
  いみ: 1, やくそく: 0, じゅんび: 1, よやく: 0, れんらく: 0, しけん: 2, けんこう: 0, たいふう: 3, じしん: 0, けしき: 1,
  かんけい: 0, せきにん: 0, かのうせい: 0, じょうきょう: 0, もくてき: 0, えいきょう: 0, かいけつ: 0, はっけん: 0, ひょうげん: 3, せいかく: 0,
  こうどう: 0, きょうりょく: 0, しゅうちゅう: 0, せいちょう: 0, たいど: 1, かち: 1, ぎもん: 0, ぎむ: 1, けんり: 1, しょうらい: 1,
  かんきょう: 0, ざいさん: 1, せいじ: 0, ぶんや: 1, ていあん: 0, はんだん: 1, しょうめい: 0, じっけん: 0, いしき: 1, ひはん: 0,
  がいねん: 1, ろんり: 1, しんねん: 1, ちつじょ: 1, きはん: 0, ほしょう: 0, けいこう: 0, ほんしつ: 0, こんきょ: 1, しんちょう: 0,
  あやふや: 0, いちじるしい: 5, おごそか: 2, かたくな: 0, けんきょ: 1, じゅんすい: 0, たくみ: 0, たやすい: 3, ちみつ: 0, めいりょう: 0,
  あめ_candy: 0, はし_bridge: 2, はし_edge: 0, かき_oyster: 1, かき_persimmon: 0, かみ_god: 1, かみ_paper: 2, きる_cut: 1, きる_wear: 0,
};

const WD_N5_RAW =
  "日|ひ|day or sun;月|つき|moon or month;火|ひ|fire;水|みず|water;木|き|tree;金|かね|money or gold;土|つち|earth;人|ひと|person;山|やま|mountain;川|かわ|river;口|くち|mouth;目|め|eye;手|て|hand;足|あし|foot or leg;犬|いぬ|dog;猫|ねこ|cat;本|ほん|book;車|くるま|car;雨|あめ|rain;上|うえ|above;下|した|below;中|なか|inside;右|みぎ|right side;左|ひだり|left side;学生|がくせい|student;先生|せんせい|teacher;電車|でんしゃ|train;今日|きょう|today;明日|あした|tomorrow;昨日|きのう|yesterday;友達|ともだち|friend;学校|がっこう|school;食べる|たべる|to eat;飲む|のむ|to drink;見る|みる|to see or watch;行く|いく|to go;来る|くる|to come;大きい|おおきい|big;小さい|ちいさい|small;一|いち|one;二|に|two;三|さん|three;四|よん|four;五|ご|five;六|ろく|six;七|なな|seven;八|はち|eight;九|きゅう|nine;十|じゅう|ten;百|ひゃく|hundred;千|せん|thousand;万|まん|ten thousand;円|えん|yen;年|とし|year;時|じ|hour or o'clock;分|ふん|minute;何|なに|what;名前|なまえ|name;私|わたし|I or me;母|はは|mother;父|ちち|father;子|こ|child;男|おとこ|man;女|おんな|woman;空|そら|sky;花|はな|flower;魚|さかな|fish;肉|にく|meat;米|こめ|rice;茶|ちゃ|tea;家|いえ|house;店|みせ|shop;駅|えき|station;国|くに|country;言う|いう|to say;話す|はなす|to speak;読む|よむ|to read;書く|かく|to write;聞く|きく|to listen or ask;立つ|たつ|to stand;休む|やすむ|to rest;好き|すき|to like;高い|たかい|tall or expensive;安い|やすい|cheap;新しい|あたらしい|new;古い|ふるい|old;長い|ながい|long;白い|しろい|white;赤い|あかい|red;青い|あおい|blue;出る|でる|to go out;入る|はいる|to enter;買う|かう|to buy;待つ|まつ|to wait;使う|つかう|to use;作る|つくる|to make;思う|おもう|to think;知る|しる|to know;多い|おおい|many;少ない|すくない|few;早い|はやい|early or fast;遅い|おそい|slow or late;強い|つよい|strong;弱い|よわい|weak;暑い|あつい|hot weather;寒い|さむい|cold weather;冷たい|つめたい|cold to touch;楽しい|たのしい|fun;忙しい|いそがしい|busy;難しい|むずかしい|difficult;易しい|やさしい|easy;黒い|くろい|black;朝|あさ|morning;昼|ひる|daytime;夜|よる|night;夕方|ゆうがた|evening;春|はる|spring;夏|なつ|summer;秋|あき|autumn;冬|ふゆ|winter;天気|てんき|weather;病院|びょういん|hospital;会社|かいしゃ|company;仕事|しごと|work;図書館|としょかん|library;銀行|ぎんこう|bank;映画|えいが|movie;音楽|おんがく|music;写真|しゃしん|photo;勉強|べんきょう|study;日本|にほん|Japan;英語|えいご|English;日本語|にほんご|Japanese language;旅行|りょこう|travel;北|きた|north;南|みなみ|south;東|ひがし|east;西|にし|west;今|いま|now;前|まえ|front or before;後|うしろ|behind;外|そと|outside;耳|みみ|ear;雪|ゆき|snow;風|かぜ|wind;海|うみ|sea;森|もり|forest;石|いし|stone;毎日|まいにち|every day;食べ物|たべもの|food;電話|でんわ|telephone;大学|だいがく|university;会う|あう|to meet;歩く|あるく|to walk;走る|はしる|to run;泳ぐ|およぐ|to swim;起きる|おきる|to wake up;寝る|ねる|to sleep;近い|ちかい|near;遠い|とおい|far;広い|ひろい|wide;重い|おもい|heavy;軽い|かるい|light in weight;明るい|あかるい|bright;暗い|くらい|dark;元気|げんき|healthy or energetic;時間|じかん|time;世界|せかい|world;家族|かぞく|family;料理|りょうり|cooking or dish;野菜|やさい|vegetables;果物|くだもの|fruit;牛乳|ぎゅうにゅう|milk;公園|こうえん|park;部屋|へや|room;切符|きっぷ|ticket;自転車|じてんしゃ|bicycle;飛行機|ひこうき|airplane;散歩|さんぽ|a walk or stroll;質問|しつもん|question;答え|こたえ|answer;意味|いみ|meaning;練習|れんしゅう|practice;試験|しけん|exam;約束|やくそく|promise or appointment";

const WD_N4_RAW =
  "運転|うんてん|driving;運動|うんどう|exercise;出発|しゅっぱつ|departure;到着|とうちゃく|arrival;計画|けいかく|plan;経験|けいけん|experience;準備|じゅんび|preparation;説明|せつめい|explanation;意見|いけん|opinion;理由|りゆう|reason;趣味|しゅみ|hobby;習慣|しゅうかん|habit or custom;文化|ぶんか|culture;歴史|れきし|history;経済|けいざい|economy;社会|しゃかい|society;自然|しぜん|nature;環境|かんきょう|environment;安全|あんぜん|safety;危険|きけん|danger;必要|ひつよう|necessary;便利|べんり|convenient;特別|とくべつ|special;普通|ふつう|ordinary or normal;簡単|かんたん|simple or easy;複雑|ふくざつ|complicated;丁寧|ていねい|polite;親切|しんせつ|kind;残念|ざんねん|regrettable;安心|あんしん|relief;心配|しんぱい|worry;予約|よやく|reservation;紹介|しょうかい|introduction;相談|そうだん|consultation;連絡|れんらく|contact;卒業|そつぎょう|graduation;入学|にゅうがく|school admission;会議|かいぎ|meeting;生産|せいさん|production;技術|ぎじゅつ|technology;研究|けんきゅう|research;教育|きょういく|education;健康|けんこう|health;気温|きおん|temperature;台風|たいふう|typhoon;地震|じしん|earthquake;景色|けしき|scenery;美術館|びじゅつかん|art museum;動物園|どうぶつえん|zoo;空港|くうこう|airport;帰る|かえる|to return home;急ぐ|いそぐ|to hurry;覚える|おぼえる|to remember;忘れる|わすれる|to forget;決める|きめる|to decide;信じる|しんじる|to believe;手伝う|てつだう|to help;調べる|しらべる|to investigate";

// Authentic JLPT N3, N2, N1 Vocabulary with Pitch Accent
const WD_N3_RAW: [string, string, string, number][] = [
  ['関係', 'かんけい', 'relationship or connection', 0],
  ['責任', 'せきにん', 'responsibility', 0],
  ['可能性', 'かのうせい', 'possibility', 0],
  ['状況', 'じょうきょう', 'situation or circumstances', 0],
  ['目的', 'もくてき', 'purpose or goal', 0],
  ['影響', 'えいきょう', 'influence or effect', 0],
  ['解決', 'かいけつ', 'solution or resolution', 0],
  ['発見', 'はっけん', 'discovery', 0],
  ['表現', 'ひょうげん', 'expression', 3],
  ['性格', 'せいかく', 'personality or character', 0],
  ['行動', 'こうどう', 'action or behavior', 0],
  ['協力', 'きょうりょく', 'cooperation', 0],
  ['集中', 'しゅうちゅう', 'concentration', 0],
  ['成長', 'せいちょう', 'growth or development', 0],
  ['態度', 'たいど', 'attitude', 1],
  ['価値', 'かち', 'value or worth', 1],
  ['疑問', 'ぎもん', 'doubt or question', 0],
  ['義務', 'ぎむ', 'duty or obligation', 1],
  ['権利', 'けんり', 'right or privilege', 1],
  ['将来', 'しょうらい', 'future', 1],
  ['感動', 'かんどう', 'deep emotion or being moved', 0],
  ['感謝', 'かんしゃ', 'gratitude', 1],
  ['期待', 'きたい', 'expectation', 0],
  ['努力', 'どりょく', 'effort', 1],
  ['成功', 'せいこう', 'success', 0],
  ['失敗', 'しっぱい', 'failure', 0],
  ['比較', 'ひかく', 'comparison', 0],
  ['変化', 'へんか', 'change or transformation', 1],
  ['増加', 'ぞうか', 'increase', 0],
  ['減少', 'げんしょう', 'decrease', 0],
  ['理解', 'りかい', 'understanding', 1],
  ['確認', 'かくにん', 'confirmation', 0],
  ['記憶', 'きおく', 'memory', 0],
  ['印象', 'いんしょう', 'impression', 0],
  ['現実', 'げんじつ', 'reality', 0],
];

const WD_N2_RAW: [string, string, string, number][] = [
  ['分野', 'ぶんや', 'field or domain', 1],
  ['提案', 'ていあん', 'proposal or suggestion', 0],
  ['判断', 'はんだん', 'judgment or decision', 1],
  ['証明', 'しょうめい', 'proof or verification', 0],
  ['実験', 'じっけん', 'experiment', 0],
  ['意識', 'いしき', 'consciousness or awareness', 1],
  ['批判', 'ひはん', 'criticism', 0],
  ['構造', 'こうぞう', 'structure', 0],
  ['制度', 'せいど', 'system or institution', 1],
  ['政策', 'せいさく', 'policy', 0],
  ['現象', 'げんしょう', 'phenomenon', 0],
  ['傾向', 'けいこう', 'tendency or trend', 0],
  ['対象', 'たいしょう', 'target or subject', 0],
  ['維持', 'いじ', 'maintenance or preservation', 1],
  ['改善', 'かいぜん', 'improvement (kaizen)', 0],
  ['効率', 'こうりつ', 'efficiency', 0],
  ['普及', 'ふきゅう', 'diffusion or spread', 0],
  ['導入', 'どうにゅう', 'introduction or adoption', 0],
  ['検討', 'けんとう', 'examination or consideration', 0],
  ['評価', 'ひょうか', 'evaluation or rating', 1],
  ['基準', 'きじゅん', 'standard or criterion', 0],
  ['範囲', 'はんい', 'scope or range', 1],
  ['要素', 'ようそ', 'element or factor', 1],
  ['背景', 'はいけい', 'background or context', 0],
  ['規模', 'きぼ', 'scale or scope', 1],
  ['発揮', 'はっき', 'demonstration of ability', 0],
  ['克服', 'こくふく', 'overcoming a difficulty', 0],
  ['達成', 'たっせい', 'achievement', 0],
  ['貢献', 'こうけん', 'contribution', 0],
  ['柔軟', 'じゅうなん', 'flexible or supple', 0],
];

const WD_N1_RAW: [string, string, string, number][] = [
  ['概念', 'がいねん', 'concept or general idea', 1],
  ['論理', 'ろんり', 'logic', 1],
  ['信念', 'しんねん', 'belief or conviction', 1],
  ['秩序', 'ちつじょ', 'public order or discipline', 1],
  ['規範', 'きはん', 'norm or standard', 0],
  ['保証', 'ほしょう', 'guarantee or assurance', 0],
  ['本質', 'ほんしつ', 'essence or true nature', 0],
  ['根拠', 'こんきょ', 'basis or grounds', 1],
  ['慎重', 'しんちょう', 'cautious or prudent', 0],
  ['謙虚', 'けんきょ', 'humble or modest', 1],
  ['純粋', 'じゅんすい', 'pure or genuine', 0],
  ['明瞭', 'めいりょう', 'clear and distinct', 0],
  ['緻密', 'ちみつ', 'minute, precise, or meticulous', 0],
  ['顕著', 'けんちょ', 'remarkable or prominent', 1],
  ['妥当', 'だとう', 'valid or appropriate', 0],
  ['矛盾', 'むじゅん', 'contradiction', 0],
  ['葛藤', 'かっとう', 'internal conflict or dilemma', 0],
  ['模索', 'もさく', 'groping for or exploring', 0],
  ['洞察', 'どうさつ', 'insight or penetration', 0],
  ['洗練', 'せんれん', 'refinement or polish', 0],
  ['培う', 'つちかう', 'to cultivate or foster', 3],
  ['見極める', 'みきわめる', 'to ascertain or discern', 4],
  ['揺るがす', 'ゆるがす', 'to shake or undermine', 3],
  ['著しい', 'いちじるしい', 'remarkable or striking', 5],
  ['容易い', 'たやすい', 'easy or simple', 3],
  ['厳か', 'おごそか', 'solemn or majestic', 2],
  ['頑な', 'かたくな', 'stubborn or obstinate', 0],
  ['巧み', 'たくみ', 'skillful or adroit', 0],
  ['曖昧', 'あいまい', 'ambiguous or vague', 0],
  ['普遍', 'ふへん', 'universal or ubiquitous', 0],
];

export const EXAMPLES: Record<string, [string, string]> = {};
(
  "学生|私は学生です。|I am a student.;先生|先生は優しいです。|The teacher is kind.;電車|電車で行きます。|I go by train.;今日|今日は雨です。|Today it is rainy.;明日|明日、学校に行きます。|I go to school tomorrow.;昨日|昨日、映画を見ました。|I watched a movie yesterday.;友達|友達と話します。|I talk with a friend.;学校|学校は楽しいです。|School is fun.;食べる|魚を食べます。|I eat fish.;飲む|お茶を飲みます。|I drink tea.;行く|駅に行きます。|I go to the station.;犬|犬が好きです。|I like dogs.;本|本を読みます。|I read a book.;車|車は高いです。|The car is expensive.;雨|雨が降ります。|It rains.;山|山は高いです。|The mountain is tall.;買う|本を買います。|I buy a book.;書く|名前を書きます。|I write my name.;話す|日本語を話します。|I speak Japanese.;聞く|音楽を聞きます。|I listen to music.;高い|この車は高いです。|This car is expensive.;新しい|新しい学校です。|It is a new school.;天気|今日はいい天気です。|The weather is nice today.;病院|病院に行きます。|I go to the hospital.;仕事|仕事は忙しいです。|Work is busy.;勉強|毎日勉強します。|I study every day.;日本語|日本語は面白いです。|Japanese is interesting.;旅行|日本に旅行します。|I travel to Japan.;大きい|大きい犬です。|It is a big dog.;小さい|小さい猫がいます。|There is a small cat.;安い|このお茶は安いです。|This tea is cheap.;古い|古い本を読みます。|I read an old book.;好き|猫が好きです。|I like cats.;見る|映画を見ます。|I watch a movie.;来る|友達が来ます。|A friend comes.;読む|毎日本を読みます。|I read books every day.;言う|何と言いますか。|What do you say?;作る|ご飯を作ります。|I make a meal.;待つ|駅で友達を待ちます。|I wait for a friend at the station.;使う|電話を使います。|I use the phone.;朝|朝、水を飲みます。|I drink water in the morning.;夜|夜は寒いです。|It is cold at night.;春|春は花がきれいです。|Flowers are pretty in spring.;夏|夏は暑いです。|Summer is hot.;秋|秋は涼しいです。|Autumn is cool.;冬|冬は寒いです。|Winter is cold.;海|海は青いです。|The sea is blue.;雪|雪は白いです。|Snow is white.;花|花は赤いです。|The flower is red.;運転|父は車を運転します。|My father drives a car.;運動|毎朝運動しています。|I exercise every morning.;出発|九時に出発します。|We depart at nine o'clock.;計画|旅行の計画を立てました。|I made a travel plan.;経験|いい経験になりました。|It became a good experience.;準備|もう準備ができました。|The preparations are ready.;説明|もう一度説明してください。|Please explain one more time.;趣味|趣味は写真を撮ることです。|My hobby is taking photos.;文化|日本の文化に興味があります。|I am interested in Japanese culture.;便利|この駅はとても便利です。|This station is very convenient.;関係|お互いに良い関係を築きます。|We build a good relationship with each other.;責任|自分の行動に責任を持ちます。|I take responsibility for my actions.;可能性|新しい可能性を探っています。|We are exploring new possibilities.;提案|会議で新しい提案を出しました。|I presented a new proposal at the meeting.;判断|状況を冷静に判断しました。|I judged the situation calmly.;概念|抽象的な概念をわかりやすく説明します。|I explain abstract concepts clearly.;本質|問題の本質を見極めることが大切です。|It is important to discern the essence of the problem.;矛盾|二つの意見に矛盾があります。|There is a contradiction between the two opinions."
)
  .split(';')
  .forEach((x) => {
    const a = x.split('|');
    EXAMPLES[a[0]] = [a[1], a[2]];
  });

export const MNEMONICS: Record<string, string> = {};
(
  "日|A box-shaped sun with a line through it.;月|An upright crescent moon.;山|Three peaks rising from the ground.;川|Three streams of flowing water.;木|A tree with a trunk and branches.;森|Three trees make a forest.;口|An open mouth.;目|An eye turned on its side.;手|A hand with spread fingers.;人|A person seen from the side, walking.;休|A person (亻) leaning on a tree (木) to rest.;明|Sun (日) beside moon (月) means bright.;男|A field (田) plus power (力): the one who works the field.;好|A woman (女) with a child (子): something you love.;雨|Drops falling from a cloud.;火|Flames leaping up.;水|Water flowing in streams.;大|A person stretching arms wide to show something big.;小|Something divided into small pieces.;本|A tree (木) with a mark at the root: origin or book.;見|An eye (目) on legs (儿) walking around to see.;聞|An ear (耳) listening at a gate (門).;言|Sound waves rising from a mouth (口).;話|Words (言) from a tongue (舌) make a conversation.;安|A woman (女) under a roof (宀): safe, peaceful, inexpensive.;学|A child (子) under a roof learning.;花|Grass (艹) that transforms (化) into a flower.;魚|A fish with head, scaly body (田), and tail (灬).;車|Top-down view of a wheeled cart with an axle.;駅|A horse (馬) relay stop becomes a modern station.;心|A curved heart with three beats.;忘|Death/loss (亡) in the heart (心) means to forget.;思|A field/brain (田) over a heart (心) means to think.;働|A person (亻) who moves (動) is working.;住|A person (亻) who is master (主) of a place lives there.;道|A head (首) moving along a road (⻌).;信|A person (亻) standing by their word (言) means trust.;急|A hand grabbing a heart (心) in a hurry.;運|A chariot (軍) moving along a road (⻌) carries luck."
)
  .split(';')
  .forEach((x) => {
    const a = x.split('|');
    MNEMONICS[a[0]] = a[1];
  });

function parseRawWords(raw: string, level: 'N5' | 'N4'): WordEntry[] {
  return raw.split(';').map((x) => {
    const [kanji, reading, meaning] = x.split('|');
    return {
      kanji,
      reading,
      meaning,
      level,
      pitch: PITCH[reading],
      exampleJp: EXAMPLES[kanji]?.[0],
      exampleEn: EXAMPLES[kanji]?.[1],
      mnemonic: MNEMONICS[kanji],
    };
  });
}

function tupleToWords(rows: [string, string, string, number][], level: 'N3' | 'N2' | 'N1'): WordEntry[] {
  return rows.map(([kanji, reading, meaning, pitch]) => ({
    kanji,
    reading,
    meaning,
    level,
    pitch,
    exampleJp: EXAMPLES[kanji]?.[0],
    exampleEn: EXAMPLES[kanji]?.[1],
    mnemonic: MNEMONICS[kanji],
  }));
}

export const BASE_WORDS: WordEntry[] = [
  ...parseRawWords(WD_N5_RAW, 'N5'),
  ...parseRawWords(WD_N4_RAW, 'N4'),
  ...tupleToWords(WD_N3_RAW, 'N3'),
  ...tupleToWords(WD_N2_RAW, 'N2'),
  ...tupleToWords(WD_N1_RAW, 'N1'),
];

export const PITCH_MINIMAL_PAIRS: PitchMinimalPair[] = [
  {
    id: 'ame',
    reading: 'あめ',
    level: 'N5',
    note: 'Start HIGH on あ then drop for "rain" [1]. Start LOW on あ then rise for "candy" [0].',
    items: [
      { kanji: '雨', reading: 'あめ', pitch: 1, meaning: 'rain', sampleSentence: '雨が降ります。', sampleReading: 'あめがふります' },
      { kanji: '飴', reading: 'あめ', pitch: 0, meaning: 'candy', sampleSentence: '飴を食べます。', sampleReading: 'あめをたべます' },
    ],
  },
  {
    id: 'hashi',
    reading: 'はし',
    level: 'N5',
    note: 'Chopsticks drops after は [1] (HA-shi); Bridge rises and drops after し [2] (ha-SHI-ga); Edge stays flat high [0].',
    items: [
      { kanji: '箸', reading: 'はし', pitch: 1, meaning: 'chopsticks', sampleSentence: '箸を使います。', sampleReading: 'はしをつかいます' },
      { kanji: '橋', reading: 'はし', pitch: 2, meaning: 'bridge', sampleSentence: '橋を渡ります。', sampleReading: 'はしをわたります' },
      { kanji: '端', reading: 'はし', pitch: 0, meaning: 'edge / corner', sampleSentence: '端に置きます。', sampleReading: 'はしにおきます' },
    ],
  },
  {
    id: 'hana',
    reading: 'はな',
    level: 'N5',
    note: 'Flower [2] drops after な when followed by が (ha-NA ga). Nose [0] stays flat through が (ha-NA-GA).',
    items: [
      { kanji: '花', reading: 'はな', pitch: 2, meaning: 'flower', sampleSentence: '花が咲きます。', sampleReading: 'はながさきます' },
      { kanji: '鼻', reading: 'はな', pitch: 0, meaning: 'nose', sampleSentence: '鼻が高いです。', sampleReading: 'はながたかいです' },
    ],
  },
  {
    id: 'kaki',
    reading: 'かき',
    level: 'N4',
    note: 'Oyster [1] starts high on か. Persimmon [0] starts low and stays flat.',
    items: [
      { kanji: '牡蠣', reading: 'かき', pitch: 1, meaning: 'oyster', sampleSentence: '牡蠣を食べます。', sampleReading: 'かきをたべます' },
      { kanji: '柿', reading: 'かき', pitch: 0, meaning: 'persimmon', sampleSentence: '柿が甘いです。', sampleReading: 'かきがあまいです' },
    ],
  },
  {
    id: 'kami',
    reading: 'かみ',
    level: 'N4',
    note: 'God / deity [1] starts high and drops after か. Paper/Hair [2] starts low and rises on み.',
    items: [
      { kanji: '神', reading: 'かみ', pitch: 1, meaning: 'god / spirit', sampleSentence: '神に祈ります。', sampleReading: 'かみにいのります' },
      { kanji: '紙', reading: 'かみ', pitch: 2, meaning: 'paper', sampleSentence: '紙に書きます。', sampleReading: 'かみにかきます' },
    ],
  },
  {
    id: 'kiru',
    reading: 'きる',
    level: 'N5',
    note: 'To cut [1] drops sharply after き (KI-ru). To wear [0] rises on る (ki-RU).',
    items: [
      { kanji: '切る', reading: 'きる', pitch: 1, meaning: 'to cut', sampleSentence: '紙を切ります。', sampleReading: 'かみをきります' },
      { kanji: '着る', reading: 'きる', pitch: 0, meaning: 'to wear (top)', sampleSentence: '服を着ます。', sampleReading: 'ふくをきます' },
    ],
  },
  {
    id: 'atsui',
    reading: 'あつい',
    level: 'N4',
    note: 'Hot [2] peaks on つ then drops on い (a-TSU-i). Thick [0] rises and stays level (a-TSU-I).',
    items: [
      { kanji: '暑い', reading: 'あつい', pitch: 2, meaning: 'hot (weather)', sampleSentence: '今日は暑いです。', sampleReading: 'きょうはあついです' },
      { kanji: '厚い', reading: 'あつい', pitch: 0, meaning: 'thick', sampleSentence: '本が厚いです。', sampleReading: 'ほんがあついです' },
    ],
  },
  {
    id: 'nihon',
    reading: 'にほん',
    level: 'N5',
    note: 'Japan [2] rises on ほ and drops before ん (ni-HO-n). Japanese language [0] is flat (ni-HO-N-GO).',
    items: [
      { kanji: '日本', reading: 'にほん', pitch: 2, meaning: 'Japan', sampleSentence: '日本へ行きます。', sampleReading: 'にほんへいきます' },
      { kanji: '日本語', reading: 'にほんご', pitch: 0, meaning: 'Japanese language', sampleSentence: '日本語を話します。', sampleReading: 'にほんごをはなします' },
    ],
  },
  {
    id: 'kankei',
    reading: 'かんけい',
    level: 'N3',
    note: 'Heiban [0] rises after か and stays smooth across ん・け・い.',
    items: [
      { kanji: '関係', reading: 'かんけい', pitch: 0, meaning: 'relationship', sampleSentence: '良い関係です。', sampleReading: 'よいかんけいです' },
      { kanji: '態度', reading: 'たいど', pitch: 1, meaning: 'attitude', sampleSentence: '態度が丁寧です。', sampleReading: 'たいどがていねいです' },
    ],
  },
  {
    id: 'bunnya',
    reading: 'ぶんや',
    level: 'N2',
    note: 'Atamadaka [1] starts crisp and high on ぶ, dropping immediately after.',
    items: [
      { kanji: '分野', reading: 'ぶんや', pitch: 1, meaning: 'field / domain', sampleSentence: '専門分野です。', sampleReading: 'せんもんぶんやです' },
      { kanji: '提案', reading: 'ていあん', pitch: 0, meaning: 'proposal', sampleSentence: '提案を出します。', sampleReading: 'ていあんをだします' },
    ],
  },
  {
    id: 'gainen',
    reading: 'がいねん',
    level: 'N1',
    note: 'Atamadaka [1] vs Heiban [0] — essential distinction in N1 academic & formal speech.',
    items: [
      { kanji: '概念', reading: 'がいねん', pitch: 1, meaning: 'concept', sampleSentence: '新しい概念です。', sampleReading: 'あたらしいがいねんです' },
      { kanji: '矛盾', reading: 'むじゅん', pitch: 0, meaning: 'contradiction', sampleSentence: '矛盾があります。', sampleReading: 'むじゅんがあります' },
    ],
  },
];
