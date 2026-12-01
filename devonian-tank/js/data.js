/* デボン紀すいそう — ゲームデータ（生き物・色変わり・強化・かざり） */
'use strict';

// habitat: bottom=底を歩く / low=下の方を泳ぐ / swim=どこでも泳ぐ / drift=ふわふわ漂う / amphib=水辺に上がれる
// diet: any=なんでも / meat=小エビしか食べない
// grow: おとなになるまでの秒数（お世話が完璧なとき）
// income: おとな1匹が1秒に生むコイン
const SPECIES = [
  {
    id: 'phacops', name: 'ファコプス', group: '三葉虫', era: 'デボン紀 前期〜後期', real: '全長 約5cm',
    desc: '方解石のレンズがびっしり並んだ大きな複眼をもつ三葉虫。危険を感じると体をくるりと丸めて身を守った。モロッコやドイツの化石が有名。',
    tip: '底に落ちた食べ残しを食べてくれるおそうじ屋さん。タップすると丸まる。',
    habitat: 'bottom', len: 64, foot: 0.17, speed: 16, agility: 3, price: 20, income: 0.12, grow: 240, appetite: 0.10,
    diet: 'any', scavenger: true,
    colors: { body: '#8c7764', belly: '#c3ae93', accent: '#5f4e40', eye: '#3a2f27' },
  },
  {
    id: 'cephalaspis', name: 'ケファラスピス', group: '無顎類（あごのない魚）', era: 'シルル紀後期〜デボン紀前期', real: '全長 約20cm',
    desc: 'あごをもたない魚のなかま。馬のひづめのような頭の甲らの上に、目が上向きについている。川底の泥をすくって小さな生き物を食べていたと考えられる。',
    tip: '水槽の下のほうでのんびり暮らす。',
    habitat: 'low', len: 90, foot: 0.1, speed: 26, agility: 2.5, price: 45, income: 0.22, grow: 360, appetite: 0.11,
    diet: 'any',
    colors: { body: '#7d7a4e', belly: '#d7cf9c', accent: '#9b7a3a', eye: '#2a2414' },
  },
  {
    id: 'bothriolepis', name: 'ボスリオレピス', group: '板皮類（胴甲類）', era: 'デボン紀 中期〜後期', real: '全長 約30cm',
    desc: '胸びれが骨のよろいに包まれ、関節で曲がる「腕」のようになっていた不思議な魚。南極をふくむすべての大陸から化石が見つかっている。',
    tip: '腕のような胸びれで、底のほうをごそごそ進む。',
    habitat: 'low', len: 92, foot: 0.12, speed: 22, agility: 2.2, price: 80, income: 0.35, grow: 420, appetite: 0.11,
    diet: 'any',
    colors: { body: '#a88e62', belly: '#e1d0a8', accent: '#7c6440', eye: '#2b2216' },
  },
  {
    id: 'eusthenopteron', name: 'ユーステノプテロン', group: '肉鰭類（にくきるい）', era: 'デボン紀 後期', real: '全長 約0.5〜1.8m',
    desc: 'ひれの中に、ヒトの腕の骨（上腕骨・尺骨・橈骨）にあたる骨をもっていた魚。カナダのミグアシャから保存のよい化石がたくさん出ている。',
    tip: 'おとなまで育てると、新しい仲間の手がかりが見つかるかも。',
    habitat: 'swim', len: 130, foot: 0.1, speed: 42, agility: 2.4, price: 140, income: 0.55, grow: 540, appetite: 0.12,
    diet: 'any',
    colors: { body: '#5f7f5a', belly: '#d9e3c2', accent: '#3f5c44', eye: '#1c241a' },
  },
  {
    id: 'dipterus', name: 'ディプテルス', group: '肺魚（はいぎょ）', era: 'デボン紀 中期', real: '全長 約35cm',
    desc: '現在のハイギョの遠い親戚。口の中の歯板で硬い貝などをすりつぶして食べていた。スコットランドの赤い砂岩（オールドレッドサンドストーン）から化石が出る。',
    tip: '水槽の下のほうをゆったり泳ぐ。',
    habitat: 'low', len: 120, foot: 0.1, speed: 30, agility: 2, price: 220, income: 0.8, grow: 600, appetite: 0.12,
    diet: 'any', unlock: { found: 3 },
    colors: { body: '#7b6146', belly: '#e0cfb0', accent: '#54412f', eye: '#21180f' },
  },
  {
    id: 'manticoceras', name: 'マンティコセラス', group: 'アンモノイド（ゴニアタイト）', era: 'デボン紀 後期', real: '殻の直径 数cm〜十数cm',
    desc: 'ジグザグの縫合線をもつゴニアタイトのなかま。デボン紀後期のフラスニアン期を代表する「示準化石」として地層の年代決めに使われる。',
    tip: '殻を先頭に、ぷかぷかとジェット噴射で進む。',
    habitat: 'drift', len: 72, foot: 0.3, speed: 30, agility: 1.6, price: 320, income: 1.1, grow: 600, appetite: 0.11,
    diet: 'any', unlock: { found: 4 },
    colors: { body: '#d8c39a', belly: '#f3e8cf', accent: '#9a6a3c', eye: '#20160c' },
  },
  {
    id: 'coccosteus', name: 'コッコステウス', group: '板皮類（節頸類）', era: 'デボン紀 中期', real: '全長 約40cm',
    desc: '頭と胴のよろいが関節でつながっていて、頭を持ち上げて口を大きく開けられた。歯のかわりに、骨の板がハサミのようにかみ合っていた。',
    tip: 'お肉が大好き。小エビしか食べない。',
    habitat: 'swim', len: 125, foot: 0.12, speed: 40, agility: 2.4, price: 600, income: 1.8, grow: 840, appetite: 0.13,
    diet: 'meat', unlock: { tank: 1 },
    colors: { body: '#6d6a72', belly: '#d3cfd6', accent: '#8a7a5e', eye: '#18161b' },
  },
  {
    id: 'cladoselache', name: 'クラドセラケ', group: '軟骨魚類（初期のサメ）', era: 'デボン紀 後期', real: '全長 約1.8m',
    desc: '最古級のサメのなかま。口が頭の先端にあり、うろこはほとんどなかった。アメリカのクリーブランド頁岩から、筋肉の跡まで残る化石が見つかっている。',
    tip: 'すばやく泳ぐハンター。小エビしか食べない。',
    habitat: 'swim', len: 165, foot: 0.1, speed: 62, agility: 2.6, price: 900, income: 2.6, grow: 900, appetite: 0.14,
    diet: 'meat', unlock: { tank: 1, found: 5 },
    colors: { body: '#5f7487', belly: '#e6edf2', accent: '#435668', eye: '#12181e' },
  },
  {
    id: 'panderichthys', name: 'パンデリクティス', group: '肉鰭類（四肢動物に近い魚）', era: 'デボン紀 後期', real: '全長 約1m',
    desc: '平たい頭のてっぺんに目があり、背びれと尻びれがない。魚よりもむしろ初期の四肢動物に近い体つきをしていた。ラトビアなどで化石が出ている。',
    tip: 'ユーステノプテロンの研究から見つかった仲間。',
    habitat: 'low', len: 150, foot: 0.1, speed: 36, agility: 2, price: 1300, income: 3.4, grow: 1080, appetite: 0.13,
    diet: 'any', unlock: { adult: 'eusthenopteron' },
    colors: { body: '#6b6b45', belly: '#ddd8b0', accent: '#4a4a2c', eye: '#1d1d10' },
  },
  {
    id: 'tiktaalik', name: 'ティクターリク', group: '肉鰭類（魚と四肢動物の中間）', era: 'デボン紀 後期', real: '全長 約1.2〜2.7m',
    desc: '2004年にカナダ北極圏のエルズミーア島で発見された。首があり、胸びれの中には手首のような骨があった。浅瀬でひれを支えに体を持ち上げられたと考えられている。',
    tip: '岸辺エリアがあると、ときどき陸に上がって休む。',
    habitat: 'amphib', len: 170, foot: 0.17, speed: 34, agility: 2, price: 2200, income: 5.2, grow: 1320, appetite: 0.13,
    diet: 'any', unlock: { adult: 'panderichthys', shore: true },
    colors: { body: '#7a7442', belly: '#e2d9a6', accent: '#4f4a28', eye: '#1e1c0e' },
  },
  {
    id: 'acanthostega', name: 'アカントステガ', group: '初期の四肢動物', era: 'デボン紀 後期', real: '全長 約60cm',
    desc: '前あしに8本の指をもつ初期の四肢動物。えらをもち、あしは陸を歩くより水中で水草をかき分けるのに向いていたと考えられている。グリーンランドで発見。',
    tip: '8本指のあしに注目。たまに岸辺に顔を出す。',
    habitat: 'amphib', len: 140, foot: 0.15, speed: 30, agility: 2, price: 3600, income: 7.5, grow: 1500, appetite: 0.13,
    diet: 'any', unlock: { adult: 'tiktaalik' },
    colors: { body: '#5c7350', belly: '#d6e0bd', accent: '#3d5136', eye: '#141c10' },
  },
  {
    id: 'ichthyostega', name: 'イクチオステガ', group: '初期の四肢動物', era: 'デボン紀 後期', real: '全長 約1.5m',
    desc: '後ろあしに7本の指をもつ。がっしりした肋骨と力強い前あしで、アザラシのように陸の上を体を引きずって進めたかもしれない。グリーンランドで発見。',
    tip: '陸の上が好き。岸辺で過ごす時間が長い。',
    habitat: 'amphib', len: 175, foot: 0.17, speed: 30, agility: 1.8, price: 5500, income: 10.5, grow: 1800, appetite: 0.14,
    diet: 'any', unlock: { adult: 'acanthostega' }, landLover: true,
    colors: { body: '#6e6354', belly: '#ddd2bf', accent: '#4a4136', eye: '#1a150f' },
  },
  {
    id: 'stethacanthus', name: 'ステタカントゥス', group: '軟骨魚類（サメに近いなかま）', era: 'デボン紀後期〜石炭紀', real: '全長 約70cm',
    desc: 'オスの背中には、てっぺんがブラシのように細かいトゲでおおわれた「金床（かなとこ）」形の背びれがあった。頭の上にも小さなトゲが並んでいた。',
    tip: 'クラドセラケをおとなに育てると見つかる。小エビしか食べない。',
    habitat: 'swim', len: 155, foot: 0.1, speed: 55, agility: 2.4, price: 4500, income: 9, grow: 1500, appetite: 0.14,
    diet: 'meat', unlock: { adult: 'cladoselache' },
    colors: { body: '#585e78', belly: '#dcdfe9', accent: '#383d52', eye: '#101219' },
  },
  {
    id: 'jaekelopterus', name: 'ジェケロプテルス', group: 'ウミサソリ', era: 'デボン紀 前期', real: '全長 約2.5m（推定）',
    desc: '知られているなかで最大級の節足動物。長さ約36cmのハサミ（鋏角）の化石から、全長2.5mほどあったと推定されている。ドイツの地層から見つかった。',
    tip: '底をのしのし歩き、オールのようなあしで泳ぐ。小エビしか食べない。',
    habitat: 'bottom', len: 210, foot: 0.09, speed: 24, agility: 2, price: 8000, income: 15, grow: 2100, appetite: 0.13,
    diet: 'meat', unlock: { found: 10 },
    colors: { body: '#8a4f3a', belly: '#d9a68c', accent: '#5e3426', eye: '#1b0f0a' },
  },
  {
    id: 'dunkleosteus', name: 'ダンクルオステウス', group: '板皮類（節頸類）', era: 'デボン紀 後期', real: '全長 推定3〜4m（かつては6m以上とも）',
    desc: 'デボン紀の海の頂点捕食者。歯のかわりに、かむたびに研がれる骨の刃をもち、とても強い力でかみついたと考えられている。大きさの推定は研究によって変わってきた。',
    tip: '大きな水槽が必要。小エビをたくさん食べる。',
    habitat: 'swim', len: 290, foot: 0.12, speed: 44, agility: 1.4, price: 15000, income: 26, grow: 2700, appetite: 0.14,
    diet: 'meat', unlock: { adult: 'coccosteus', tank: 3 },
    colors: { body: '#4e5864', belly: '#d2d8de', accent: '#7f8a96', eye: '#0e1114' },
  },
];
const SP = Object.fromEntries(SPECIES.map(s => [s.id, s]));

const MORPHS = {
  normal:     { name: 'ノーマル', mult: 1,   note: '野生のままの色' },
  albino:     { name: 'アルビノ', mult: 1.6, note: '色素がなく、目が赤い' },
  leucistic:  { name: 'リューシ', mult: 1.6, note: '白い体に黒い目' },
  melanistic: { name: 'ブラック', mult: 1.4, note: '黒っぽい体' },
  gold:       { name: 'ゴールド', mult: 2.2, note: '金色にかがやく' },
  blue:       { name: 'ブルー',   mult: 2.8, note: '青みがかった体' },
  rainbow:    { name: 'オーロラ', mult: 5,   note: '色がうつりかわる幻の子' },
};
const MORPH_ORDER = ['normal', 'albino', 'leucistic', 'melanistic', 'gold', 'blue', 'rainbow'];
const MUTATION_TABLE = [['albino', 30], ['leucistic', 25], ['melanistic', 22], ['gold', 13], ['blue', 8], ['rainbow', 2]];

const UPGRADES = {
  tank:   { name: '水槽を広げる', unit: 'ひき', levels: [5, 8, 12, 17, 24], costs: [250, 1000, 4000, 14000],
            desc: '一緒に飼える数（卵もふくむ）が増える。' },
  filter: { name: 'ろ過フィルター', levels: [0, 0.25, 0.45, 0.6, 0.75], costs: [150, 700, 2800, 9000],
            desc: '水がよごれるスピードを下げる。泡も増える。' },
  feeder: { name: '自動えさやり', levels: [0, 180, 90, 45], costs: [400, 1800, 7000],
            desc: '決まった間隔でえさをまく。Lv2から小エビもまく。留守中も動く。' },
  light:  { name: '展示ライト', levels: [0, 0.1, 0.2, 0.3], costs: [500, 2500, 9000],
            desc: '水槽が見ばえよくなり、収入が増える。' },
};
const SHORE_COST = 1500;

// かざり：x は水の中での横位置（0〜1）
const DECOR = [
  { id: 'rock',      name: 'コケむした石',            price: 60,   x: 0.13, desc: 'どの時代にもある、ふつうの石。' },
  { id: 'brachio',   name: '腕足動物の殻',            price: 120,  x: 0.56, desc: 'スピリファーなど、デボン紀の海にたくさんいた貝のような生き物。' },
  { id: 'rugose',    name: '四放サンゴ',              price: 200,  x: 0.64, desc: 'ラッパのような形の古いサンゴ。古生代の終わりに絶滅した。' },
  { id: 'favosites', name: 'ハチノスサンゴ',          price: 320,  x: 0.27, desc: '床板サンゴのなかま。断面がハチの巣のように見える。' },
  { id: 'crinoid',   name: 'ウミユリの群れ',          price: 480,  x: 0.43, desc: '植物のように見えるが、ウニやヒトデのなかまの動物。' },
  { id: 'stroma',    name: '層孔虫の礁',              price: 850,  x: 0.06, desc: 'デボン紀の巨大な礁をつくった、海綿のなかまの生き物。' },
  { id: 'archaeo',   name: 'アーケオプテリスの流木',  price: 1300, x: 0.33, desc: '最初の本格的な「木」のひとつ。デボン紀後期に森をつくった。' },
];

const FOODS = {
  plankton: { name: 'プランクトン', cost: 0, nutr: 9,  count: 3, sink: 16, r: 2.4 },
  shrimp:   { name: '小エビ',       cost: 3, nutr: 30, count: 1, sink: 26, r: 5 },
};

const FOSSIL_FINDS = ['サメの歯の化石', 'アンモナイトのかけら', '三葉虫の脱皮がら', 'ウミユリの茎', '魚のうろこの化石', '腕足動物の殻', 'コノドント（小さな歯）'];

const PET_NAMES = ['もち', 'ごま', 'きなこ', 'あずき', 'ぽん', 'ちび', 'まめ', 'ころ', 'ぷく', 'ふく', 'しらす', 'わかめ', 'こんぶ',
  'ひじき', 'すず', 'ぺこ', 'にぼし', 'たまご', 'ぽぽ', 'るる', 'てん', 'ぎん', 'こはく', 'みかん', 'うに', 'のり', 'くるみ', 'ぷりん',
  'だいず', 'おかか', 'もずく', 'あられ', 'ちくわ', 'さんご', 'いわし', 'つみれ', 'ほたて', 'がんも', 'みそ', 'ゆず'];
