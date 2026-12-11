/* エフェクター・ラボ — コンパクトエフェクター（BOSS現行コンパクト＋他社の定番機）
   価格: 価格.comに掲載された新品最安値の例（税込・2025〜2026年の掲載）。販売店・時期で変わります。
   est:true は国内の価格を確認できず、同じシリーズの価格から出した目安。
   つまみ（knobs）は実機のつまみ名。音はWeb Audioでのイメージで、実機の回路そのものではありません。 */
window.EFL = window.EFL || {};
(function (E) {
  'use strict';
  const K = (n, k, inv) => ({ n: n, k: k, inv: !!inv });
  const KK = { kakaku: '価格.com 最安値の掲載例' };
  const KC = id => 'https://kakaku.com/item/' + id + '/';

  E.COMPACT_GROUPS = ['c_drive', 'c_mod', 'c_time', 'c_dyn', 'c_pitch', 'c_util', 'c_bass'];

  // 1台分の定義 → 共通の形に
  function C(id, brand, code, full, group, year, jpy, src, s) {
    return Object.assign({
      id: id, kind: 'compact', brand: brand, name: code, full: full, group: group, year: year, jpy: jpy,
      est: false, priceSrc: KK.kakaku, src: src ? KC(src) : null, shape: 'boss', bypass: brand === 'BOSS' ? 'バッファード' : null,
      battery: true, stereo: false, knobs: [], v: {}, o: {}, features: [], pros: [], cons: [], rivals: [], vs: {}, unsure: []
    }, s);
  }

  const M = [
    /* ---------- 歪み（BOSS） ---------- */
    C('sd1', 'BOSS', 'SD-1', 'SUPER OverDrive', 'c_drive', 1981, 9350, '28030110001', {
      fx: 'od', o: { kind: 'od', hp: 620, midf: 720, midg: 6, tlo: 900, toct: 3.4 }, v: { drive: .5, tone: .5, level: .55 },
      knobs: [K('LEVEL', 'level'), K('TONE', 'tone'), K('DRIVE', 'drive')], circuit: 'アナログ', color: '#f2c418',
      tone: '中域が持ち上がる甘い歪み。アンプをもう一段プッシュするブースターとしても定番。',
      features: ['非対称クリッピング', '1万円以下で買える定番OD'], pros: ['安い', 'ブースターにもなる'], cons: ['低音は少し削れる'],
      rivals: ['sd1w', 'ts9', 'od3'], vs: { sd1w: 'カスタムモードで低音とゲインが増え、全ディスクリート回路になる（日本製）。' }
    }),
    C('sd1w', 'BOSS', 'SD-1W', 'SUPER OverDrive（技 Waza Craft）', 'c_drive', 2014, 15500, 'K0000677035', {
      fx: 'od', o: { kind: 'od', hp: 620, midf: 720, midg: 6, tlo: 900, toct: 3.4 }, v: { drive: .5, tone: .5, level: .55 },
      modes: [{ n: 'STANDARD' }, { n: 'CUSTOM', o: { kind: 'od', hp: 360, midf: 800, midg: 4, dmax: 1.35, tlo: 1000, toct: 3.6 } }],
      knobs: [K('LEVEL', 'level'), K('TONE', 'tone'), K('DRIVE', 'drive')], circuit: 'アナログ', series: 'Waza Craft', color: '#e8b80f',
      tone: 'STANDARDはSD-1の音、CUSTOMは低音とゲインが増えて単体で歪ませやすい。',
      features: ['STANDARD／CUSTOMの2モード', '全ディスクリート回路', '日本製'], pros: ['1台で2キャラ'], cons: ['SD-1より約6千円高い'],
      rivals: ['sd1', 'ts808', 'bd2w']
    }),
    C('od3', 'BOSS', 'OD-3', 'OverDrive', 'c_drive', 1997, 12100, '28030110002', {
      fx: 'od', o: { kind: 'trans', hp: 140, midg: 1.5, dmax: 1.6, tlo: 900, toct: 3.8 }, v: { drive: .5, tone: .5, level: .55 },
      knobs: [K('LEVEL', 'level'), K('TONE', 'tone'), K('DRIVE', 'drive')], circuit: 'アナログ', color: '#f7d33a',
      tone: '低音まで太く出る素直なオーバードライブ。単体でも歪み量が足りる。',
      features: ['ローエンドが出る設計', 'ゲイン幅が広い'], pros: ['単体で使いやすい'], cons: ['ブースター用途ならSD-1の方が締まる'],
      rivals: ['sd1', 'od1x', 'bd2']
    }),
    C('od1x', 'BOSS', 'OD-1X', 'OverDrive', 'c_drive', 2014, 18000, 'K0000615658', {
      fx: 'od', o: { kind: 'trans', hp: 110, midg: 1, dmax: 1.8, tlo: 1200, toct: 3 }, v: { drive: .5, tone: .6, level: .55, low: .5, high: .55 },
      knobs: [K('LEVEL', 'level'), K('LOW', 'low'), K('HIGH', 'high'), K('DRIVE', 'drive')], circuit: 'デジタル（MDP）', series: 'Xシリーズ', color: '#a8302b',
      tone: 'MDP（デジタル処理）で、歪ませても音がつぶれにくい。LOW／HIGHの2バンドで細かく作れる。',
      features: ['MDPテクノロジー', 'LOW／HIGHの2バンドEQ'], pros: ['音の分離が良い'], cons: ['アナログの粗さが欲しい人には綺麗すぎる'],
      rivals: ['od3', 'sd1', 'bd2']
    }),
    C('bd2', 'BOSS', 'BD-2', 'Blues Driver', 'c_drive', 1995, 12100, '28030110003', {
      fx: 'od', o: { kind: 'blues', hp: 90, midg: 0, dmax: 1.6, tlo: 1000, toct: 3.8 }, v: { drive: .45, tone: .55, level: .55 },
      knobs: [K('LEVEL', 'level'), K('TONE', 'tone'), K('GAIN', 'drive')], circuit: 'アナログ', color: '#2f74d0',
      tone: 'ピッキングの強弱にそのまま反応する、真空管アンプ風の歪み。クリーンからクランチまで。',
      features: ['弾き方で歪みが変わる', '定番の青いOD'], pros: ['表現力が高い', 'アンプを選ばない'], cons: ['高音が強く出やすい'],
      rivals: ['bd2w', 'sd1', 'ts9'], vs: { bd2w: 'CUSTOMモードで低音と太さが増え、全ディスクリート回路に。' }
    }),
    C('bd2w', 'BOSS', 'BD-2W', 'Blues Driver（技 Waza Craft）', 'c_drive', 2014, 19800, 'K0000677033', {
      fx: 'od', o: { kind: 'blues', hp: 90, midg: 0, dmax: 1.6, tlo: 1000, toct: 3.8 }, v: { drive: .45, tone: .55, level: .55 },
      modes: [{ n: 'STANDARD' }, { n: 'CUSTOM', o: { kind: 'blues', hp: 65, midg: 2, dmax: 1.9, tlo: 900, toct: 3.7 } }],
      knobs: [K('LEVEL', 'level'), K('TONE', 'tone'), K('GAIN', 'drive')], circuit: 'アナログ', series: 'Waza Craft', color: '#2a66bd',
      tone: 'STANDARDはBD-2、CUSTOMはより太く暖かい。BD-2の高音のキツさが気になる人向け。',
      features: ['STANDARD／CUSTOM', '全ディスクリート回路', '日本製'], pros: ['BD-2より太い音も出せる'], cons: ['BD-2より約8千円高い'],
      rivals: ['bd2', 'jb2', 'sd1w']
    }),
    C('ds1', 'BOSS', 'DS-1', 'Distortion', 'c_drive', 1978, 8800, '28030110005', {
      fx: 'dist', o: { kind: 'dist', hp: 120, midf: 500, midg: -3, tlo: 600, toct: 4.4 }, v: { drive: .6, tone: .5, level: .5 },
      knobs: [K('TONE', 'tone'), K('LEVEL', 'level'), K('DIST', 'drive')], circuit: 'アナログ', color: '#f27b1a',
      tone: 'ジャキッとしたエッジの効いたディストーション。オレンジの定番で、最も安いBOSSの1台。',
      features: ['1978年からの定番', 'BOSS最安クラス'], pros: ['とにかく安い', 'ロックの基本の音'], cons: ['TONEを上げると耳に痛い'],
      rivals: ['ds1w', 'ds1x', 'rat2'], vs: { ds1w: 'CUSTOMモードで低音とゲインが増える。', ds1x: 'MDPで分離が良くなり、LOW／HIGHの2バンドEQが付く。' }
    }),
    C('ds1w', 'BOSS', 'DS-1W', 'Distortion（技 Waza Craft）', 'c_drive', 2021, 19800, null, {
      est: true, priceSrc: '国内価格を確認できず（他のWaza Craft歪みの価格からの目安）',
      fx: 'dist', o: { kind: 'dist', hp: 120, midf: 500, midg: -3, tlo: 600, toct: 4.4 }, v: { drive: .6, tone: .5, level: .5 },
      modes: [{ n: 'STANDARD' }, { n: 'CUSTOM', o: { kind: 'dist', hp: 80, midf: 600, midg: 0, dmax: 1.25, tlo: 750, toct: 4 } }],
      knobs: [K('TONE', 'tone'), K('LEVEL', 'level'), K('DIST', 'drive')], circuit: 'アナログ', series: 'Waza Craft', color: '#e96f14',
      tone: 'STANDARDはDS-1、CUSTOMは低音が太くゲインも高い。',
      features: ['STANDARD／CUSTOM', '2段ゲイン回路'], pros: ['DS-1の音＋モダンな音'], cons: ['価格はDS-1の2倍以上'], unsure: ['jpy'],
      rivals: ['ds1', 'ds1x', 'mt2w']
    }),
    C('ds1x', 'BOSS', 'DS-1X', 'Distortion', 'c_drive', 2014, 16500, 'K0000615657', {
      fx: 'dist', o: { kind: 'dist', hp: 90, midg: 0, dmax: 1.1, tlo: 1500, toct: 2.5 }, v: { drive: .6, tone: .6, level: .5, low: .55, high: .5 },
      knobs: [K('LEVEL', 'level'), K('LOW', 'low'), K('HIGH', 'high'), K('DRIVE', 'drive')], circuit: 'デジタル（MDP）', series: 'Xシリーズ', color: '#1d1d20',
      tone: 'DS-1の名を継ぐが音は別物。和音でも濁りにくい現代的なディストーション。',
      features: ['MDPテクノロジー', 'LOW／HIGHの2バンドEQ'], pros: ['音が潰れにくい'], cons: ['DS-1らしいジャキジャキ感は薄い'],
      rivals: ['ds1', 'ml2', 'mt2']
    }),
    C('ds2', 'BOSS', 'DS-2', 'TURBO Distortion', 'c_drive', 1987, 13200, '28030110006', {
      fx: 'dist', o: { kind: 'dist', hp: 120, midf: 600, midg: -2, tlo: 650, toct: 4.2 }, v: { drive: .6, tone: .5, level: .5 },
      modes: [{ n: 'MODE I' }, { n: 'MODE II（ターボ）', o: { kind: 'dist', hp: 200, midf: 950, midg: 7, dmax: 1.2, tlo: 700, toct: 4 } }],
      knobs: [K('LEVEL', 'level'), K('TONE', 'tone'), K('DIST', 'drive')], circuit: 'アナログ', color: '#f0601b',
      tone: 'MODE IはDS-1に近く、MODE IIは中域が盛り上がってソロが前に出る。',
      features: ['2モード切替', 'リモートでモード切替可能'], pros: ['リフとソロを1台で'], cons: ['MODE IIは癖が強い'],
      rivals: ['ds1', 'mt2', 'rat2']
    }),
    C('mt2', 'BOSS', 'MT-2', 'Metal Zone', 'c_drive', 1991, 14300, '28030110008', {
      fx: 'hidist', o: { kind: 'metal', hp: 140, midg: -1 }, v: { drive: .7, tone: .5, level: .45, low: .6, high: .6, mid: .4, midf: .5 },
      knobs: [K('LEVEL', 'level'), K('LOW', 'low'), K('HIGH', 'high'), K('MIDDLE', 'mid'), K('MID FREQ', 'midf'), K('DIST', 'drive')], circuit: 'アナログ', color: '#2b2d30',
      tone: '超高ゲインと強力な3バンドEQ。ミドルを削ればメタル、上げればリードにも。',
      features: ['3バンドEQ（パラメトリック・ミドル）', '2軸つまみ×2'], pros: ['音作りの幅が広い', 'ゲインが足りないことはない'], cons: ['EQを詰めないと音がこもる'],
      rivals: ['mt2w', 'ml2', 'hm2w'], vs: { mt2w: 'CUSTOMモードで低音とゲインの感じが変わる。' }
    }),
    C('mt2w', 'BOSS', 'MT-2W', 'Metal Zone（技 Waza Craft）', 'c_drive', 2021, 20900, null, {
      src: 'https://search.kakaku.com/BOSS%20MT-2W%20Metal%20Zone/',
      fx: 'hidist', o: { kind: 'metal', hp: 140, midg: -1 }, v: { drive: .7, tone: .5, level: .45, low: .6, high: .6, mid: .4, midf: .5 },
      modes: [{ n: 'STANDARD' }, { n: 'CUSTOM', o: { kind: 'metal', hp: 105, midg: 1, dmax: 1.15 } }],
      knobs: [K('LEVEL', 'level'), K('LOW', 'low'), K('HIGH', 'high'), K('MIDDLE', 'mid'), K('MID FREQ', 'midf'), K('DIST', 'drive')], circuit: 'アナログ', series: 'Waza Craft', color: '#26282b',
      tone: 'STANDARDはMT-2、CUSTOMは低音が締まって太い。',
      features: ['STANDARD／CUSTOM', '3バンドEQ'], pros: ['MT-2の音＋モダンな音'], cons: ['MT-2より約7千円高い'],
      rivals: ['mt2', 'ml2', 'ds1w']
    }),
    C('ml2', 'BOSS', 'ML-2', 'Metal Core', 'c_drive', 2013, 14300, '28030110467', {
      fx: 'hidist', o: { kind: 'metal', hp: 180, midg: -1, dmax: 1.3 }, v: { drive: .75, tone: .5, level: .45, low: .6, high: .55 },
      knobs: [K('LEVEL', 'level'), K('LOW', 'low'), K('HIGH', 'high'), K('DIST', 'drive')], circuit: 'アナログ', color: '#1b1b1d',
      tone: 'MT-2より低音が締まった、刻みに強いモダン・メタル系。',
      features: ['超高ゲイン', 'LOW／HIGH EQ'], pros: ['刻みがタイト'], cons: ['クランチ用途には不向き'],
      rivals: ['mt2', 'hm2w', 'ds1x']
    }),
    C('hm2w', 'BOSS', 'HM-2W', 'Heavy Metal（技 Waza Craft）', 'c_drive', 2020, 20900, 'K0001492491', {
      fx: 'hidist', o: { kind: 'metal', hp: 90, midf: 700, midq: .6, midg: -8, dmax: .9, lof: 110, hif: 3200 }, v: { drive: .65, tone: .55, level: .45, low: .75, high: .7 },
      modes: [{ n: 'STANDARD' }, { n: 'CUSTOM', o: { kind: 'metal', hp: 70, midf: 700, midq: .6, midg: -6, dmax: 1.15, lof: 110, hif: 3200 } }],
      knobs: [K('LEVEL', 'level'), K('COLOR MIX LOW', 'low'), K('COLOR MIX HIGH', 'high'), K('DIST', 'drive')], circuit: 'アナログ', series: 'Waza Craft', color: '#232325',
      tone: '中域をえぐって低音と高音を持ち上げる「チェーンソー」系サウンドの元祖を復刻。',
      features: ['STANDARD／CUSTOM', 'COLOR MIXの2バンド'], pros: ['他にない攻撃的な音'], cons: ['キャラが強く用途を選ぶ'],
      rivals: ['mt2', 'ml2', 'bigmuff']
    }),
    C('fz1w', 'BOSS', 'FZ-1W', 'Fuzz（技 Waza Craft）', 'c_drive', 2019, 20600, 'K0001492494', {
      fx: 'fuzz', o: { kind: 'germ', hp: 60, tlo: 500, toct: 4 }, v: { drive: .65, tone: .5, level: .45 },
      modes: [{ n: 'VINTAGE' }, { n: 'MODERN', o: { kind: 'fuzz', hp: 80, midg: 2, tlo: 600, toct: 4 } }],
      knobs: [K('LEVEL', 'level'), K('TONE', 'tone'), K('FUZZ', 'drive')], circuit: 'アナログ', series: 'Waza Craft', color: '#6d4a2b',
      tone: 'VINTAGEは60年代の丸いファズ、MODERNは輪郭のはっきりした現代的なファズ。',
      features: ['VINTAGE／MODERN', 'ファズの歴史を1台に'], pros: ['ファズの入門にちょうどいい'], cons: ['ファズとしては価格高め'],
      rivals: ['bigmuff', 'ds1', 'rat2']
    }),
    C('jb2', 'BOSS', 'JB-2', 'Angry Driver', 'c_drive', 2020, 24800, 'K0001000958', {
      fx: 'od', o: { kind: 'blues', hp: 90, dmax: 1.6, tlo: 1000, toct: 3.8 }, v: { drive: .5, tone: .55, level: .55 },
      modes: [{ n: 'BD側（Blues Driver）' }, { n: 'JB側（Angry Charlie）', o: { kind: 'ts', hp: 280, midf: 800, midg: 4, dmax: 1.7, tlo: 900, toct: 3.6 } },
        { n: '2つを直列', o: { kind: 'dist', hp: 120, midf: 800, midg: 3, dmax: 1.0, tlo: 800, toct: 3.8 } }],
      knobs: [K('LEVEL', 'level'), K('TONE', 'tone'), K('GAIN', 'drive')], circuit: 'アナログ', color: '#203a63',
      tone: 'BD-2系の回路と、JHSのAngry Charlie系の回路を1台に。順番や組み合わせを切り替えられる。',
      features: ['2つの歪み回路', '直列・並列などのモード', 'JHSとのコラボ'], pros: ['クランチから重めの歪みまで1台'], cons: ['実機は片側3つ・計6つのつまみで操作が多い'],
      rivals: ['bd2', 'bd2w', 'od1x'], unsure: ['knobs']
    }),
    /* ---------- 歪み（他社） ---------- */
    C('ts9', 'Ibanez', 'TS9', 'Tube Screamer', 'c_drive', 1982, 12500, '28031210250', {
      fx: 'od', o: { kind: 'ts', hp: 720, midf: 720, midg: 7, tlo: 900, toct: 3.2, dmax: .9 }, v: { drive: .5, tone: .5, level: .55 },
      knobs: [K('DRIVE', 'drive'), K('TONE', 'tone'), K('LEVEL', 'level')], circuit: 'アナログ', bypass: 'バッファード', shape: 'ts', color: '#2f8a3c',
      tone: '中域にコブのある、太くなめらかなオーバードライブ。ブースター用途の大定番。',
      features: ['ミッドが盛り上がるTS系', '世界的な定番'], pros: ['アンプの歪みと相性抜群'], cons: ['低音と高音は控えめ'],
      rivals: ['ts808', 'sd1', 'bd2'], vs: { ts808: '少し丸く甘い、オリジナルに近い音になる。' }
    }),
    C('ts808', 'Ibanez', 'TS808', 'Tube Screamer', 'c_drive', 1979, 17800, '28031210249', {
      fx: 'od', o: { kind: 'ts', hp: 720, midf: 720, midg: 6.5, tlo: 850, toct: 3.0, dmax: .85 }, v: { drive: .5, tone: .5, level: .55 },
      knobs: [K('OVERDRIVE', 'drive'), K('TONE', 'tone'), K('LEVEL', 'level')], circuit: 'アナログ', bypass: 'バッファード', shape: 'ts', color: '#3d9a49',
      tone: 'TSのオリジナルを復刻したモデル。TS9よりわずかに丸く、甘い。',
      features: ['TSの元祖の復刻', 'TS9とほぼ同じ回路'], pros: ['ビンテージ寄りの甘さ'], cons: ['TS9より約5千円高い'],
      rivals: ['ts9', 'sd1w', 'bd2w']
    }),
    C('rat2', 'Pro Co', 'RAT2', 'Distortion', 'c_drive', 1988, 14850, 'K0000698793', {
      fx: 'dist', o: { kind: 'rat', hp: 80, midg: 1, tlo: 700, toct: 4.2 }, v: { drive: .55, tone: .55, level: .5 },
      knobs: [K('DISTORTION', 'drive'), K('FILTER', 'tone', true), K('VOLUME', 'level')], circuit: 'アナログ', shape: 'box', color: '#151516',
      tone: 'ゲインを上げるとファズに近い荒々しい歪み。FILTERは右に回すほど高音が丸くなる（逆向き）。',
      features: ['OD〜ファズまで1台', 'FILTERは右で暗くなる'], pros: ['音の幅が広い', '頑丈'], cons: ['FILTERの向きに慣れが必要'],
      rivals: ['ds1', 'distplus', 'bigmuff']
    }),
    C('bigmuff', 'Electro-Harmonix', 'Big Muff Pi', 'Fuzz / Distortion / Sustainer', 'c_drive', 1969, 12800, 'K0000947231', {
      fx: 'fuzz', o: { kind: 'muff', hp: 50, scoop: -9, scoopf: 900, tlo: 500, toct: 4 }, v: { drive: .65, tone: .5, level: .45 },
      knobs: [K('VOLUME', 'level'), K('TONE', 'tone'), K('SUSTAIN', 'drive')], circuit: 'アナログ', shape: 'muff', color: '#c9cbce', label: '#c4262e',
      tone: '中域が凹んだ、壁のように分厚いファズ。音が長く伸びる。',
      features: ['中域が凹む分厚いファズ', 'サステインが長い'], pros: ['安くて個性が強い'], cons: ['バンドの中で埋もれやすい'],
      rivals: ['fz1w', 'rat2', 'hm2w']
    }),
    C('distplus', 'MXR', 'Distortion+', 'M104', 'c_drive', 1973, 15800, '28030610124', {
      fx: 'dist', o: { kind: 'dplus', hp: 220, midg: 2, tlo: 2600, toct: 0 }, v: { drive: .55, tone: .5, level: .5 },
      knobs: [K('OUTPUT', 'level'), K('DISTORTION', 'drive')], circuit: 'アナログ', bypass: 'トゥルーバイパス', shape: 'mxr', color: '#f3c62b',
      tone: 'つまみ2つの古典的な歪み。中低域が締まって、荒めにジャリっと歪む。',
      features: ['つまみ2つだけ', '70年代からの定番'], pros: ['迷わず音が決まる'], cons: ['トーン調整がない'],
      rivals: ['ds1', 'rat2', 'od3']
    }),
    C('epboost', 'Xotic', 'EP Booster', 'Echoplex Preamp Booster', 'c_drive', 2009, 18700, 'K0000065748', {
      fx: 'boost', o: { kind: 'boost', hp: 40, midg: 0, hif: 3000 }, v: { drive: .25, tone: .75, level: .55, high: .58 },
      knobs: [K('BOOST', 'level')], circuit: 'アナログ', shape: 'mini', color: '#b9bdc3',
      tone: 'テープエコーのプリアンプ部分を元にしたブースター。音に張りと艶が出る。',
      features: ['つまみ1つのブースター', '小型筐体'], pros: ['かけっぱなしにしたくなる音'], cons: ['歪みペダルではない'],
      rivals: ['sd1', 'bbpre', 'ls2']
    }),
    C('bbpre', 'Xotic', 'BB Preamp', 'Preamp / Overdrive', 'c_drive', 2003, 29700, 'K0000055155', {
      fx: 'od', o: { kind: 'trans', hp: 90, midg: 2, dmax: 1.6, tlo: 1300, toct: 3 }, v: { drive: .5, tone: .6, level: .55, low: .5, high: .55 },
      knobs: [K('VOLUME', 'level'), K('TREBLE', 'high'), K('BASS', 'low'), K('GAIN', 'drive')], circuit: 'アナログ', shape: 'box', color: '#d8c58d',
      tone: '±15dBの2バンドEQ付き。クリーンブーストから太いオーバードライブまで。',
      features: ['TREBLE／BASSの2バンドEQ', 'ハンドワイヤード'], pros: ['音作りの自由度が高い'], cons: ['価格が高め'],
      rivals: ['od1x', 'bd2w', 'epboost']
    }),
    /* ---------- モジュレーション ---------- */
    C('ch1', 'BOSS', 'CH-1', 'SUPER Chorus', 'c_mod', 1989, 16500, '28030110011', {
      fx: 'chorus', o: { base: .012 }, v: { rate: .35, depth: .5, mix: .55, tone: .6 },
      knobs: [K('E.LEVEL', 'mix'), K('EQ', 'tone'), K('RATE', 'rate'), K('DEPTH', 'depth')], circuit: 'アナログ', stereo: true, color: '#3f9bdc',
      tone: '透明感のある明るいコーラス。EQで音の明るさを調整できる。',
      features: ['ステレオ出力', 'EQつまみ'], pros: ['クセが少なく使いやすい'], cons: ['ビンテージ感は薄め'],
      rivals: ['ce5', 'ce2w', 'dc2w']
    }),
    C('ce5', 'BOSS', 'CE-5', 'Chorus Ensemble', 'c_mod', 1991, 15800, '28030110010', {
      fx: 'chorus', o: { base: .012 }, v: { rate: .35, depth: .5, mix: .55, tone: .65, lowf: .2 },
      knobs: [K('E.LEVEL', 'mix'), K('LOW FILTER', 'lowf'), K('HIGH FILTER', 'tone'), K('RATE', 'rate'), K('DEPTH', 'depth')], circuit: 'アナログ', stereo: true, color: '#59bfd3',
      tone: 'ハイとローのフィルターで、揺れる帯域を細かく決められるコーラス。',
      features: ['LOW／HIGHのフィルター', 'ステレオ出力'], pros: ['低音を揺らさず設定できる'], cons: ['つまみが多い'],
      rivals: ['ch1', 'ce2w', 'ceb3']
    }),
    C('ce2w', 'BOSS', 'CE-2W', 'Chorus（技 Waza Craft）', 'c_mod', 2016, 26400, 'K0000900072', {
      fx: 'chorus', o: { base: .011 }, v: { rate: .35, depth: .5, mix: .5 },
      modes: [{ n: 'STANDARD（CE-2）' }, { n: 'CE-1 CHORUS', o: { base: .014 } }, { n: 'CE-1 VIBRATO', fx: 'vibrato' }],
      knobs: [K('RATE', 'rate'), K('DEPTH', 'depth')], circuit: 'アナログ（BBD）', series: 'Waza Craft', stereo: true, color: '#62a9e6',
      tone: '名機CE-2とCE-1の音を1台に。BBD素子の、暖かく揺れるアナログ・コーラス。',
      features: ['CE-2／CE-1コーラス／CE-1ビブラート', 'BBD素子', 'ステレオ出力'], pros: ['ビンテージ・コーラスの本命'], cons: ['CH-1より約1万円高い'],
      rivals: ['ch1', 'dc2w', 'vb2w'], vs: { ch1: '明るく透明な音になり、EQで調整できる。ビンテージ感は薄れる。' }
    }),
    C('dc2w', 'BOSS', 'DC-2W', 'Dimension C（技 Waza Craft）', 'c_mod', 2018, 28600, null, {
      src: 'https://search.kakaku.com/boss%20%E3%82%B3%E3%83%BC%E3%83%A9%E3%82%B9/',
      fx: 'chorus', o: { base: .007 }, v: { rate: .15, depth: .2, mix: .5 },
      modes: [{ n: 'MODE 1', set: { rate: .1, depth: .12 } }, { n: 'MODE 2', set: { rate: .15, depth: .2 } }, { n: 'MODE 3', set: { rate: .25, depth: .28 } }, { n: 'MODE 4', set: { rate: .3, depth: .4 } }],
      knobs: [], circuit: 'アナログ', series: 'Waza Craft', stereo: true, color: '#86c8e6',
      tone: 'うねりを感じにくい、空間がふわっと広がるタイプのコーラス。つまみはなくボタンでモードを選ぶ。',
      features: ['4つのモード（組み合わせも可）', 'ステレオ出力', 'つまみなし'], pros: ['かけっぱなしでも邪魔にならない'], cons: ['揺れ感を強くしたい人には物足りない'],
      rivals: ['ce2w', 'ch1', 'ce5']
    }),
    C('bf3', 'BOSS', 'BF-3', 'Flanger', 'c_mod', 2009, 18700, '28030110012', {
      fx: 'flanger', v: { rate: .25, depth: .6, fb: .6, manual: .4 },
      modes: [{ n: 'STANDARD' }, { n: 'ULTRA', o: { ultra: true } }],
      knobs: [K('RES', 'fb'), K('DEPTH', 'depth'), K('RATE', 'rate'), K('MANUAL', 'manual')], circuit: 'デジタル', stereo: true, color: '#6a4c9c',
      tone: 'ジェット機のような強いうねり。ULTRAモードでさらに深くかかる。',
      features: ['STANDARD／ULTRA ほか', 'ステレオ出力'], pros: ['かかり方を細かく作れる'], cons: ['デジタルらしい綺麗な質感'],
      rivals: ['ph3', 'ch1', 'phase90'], unsure: ['modes']
    }),
    C('ph3', 'BOSS', 'PH-3', 'Phase Shifter', 'c_mod', 2000, 17600, '28030110013', {
      fx: 'phaser', o: { stages: 8 }, v: { rate: .35, depth: .7, reso: .4 },
      modes: [{ n: '4 STAGE', o: { stages: 4 } }, { n: '8 STAGE', o: { stages: 8 } }, { n: '12 STAGE', o: { stages: 12 } }],
      knobs: [K('RATE', 'rate'), K('DEPTH', 'depth'), K('RES', 'reso')], circuit: 'デジタル', color: '#2f9b6c',
      tone: '段数を切り替えて、軽い揺れから濃いうねりまで。',
      features: ['4／8／10／12段＋特殊モード', 'テンポ入力対応'], pros: ['1台で色々なフェイザー'], cons: ['Phase 90の素朴さとは別物'],
      rivals: ['phase90', 'bf3', 'tr2']
    }),
    C('phase90', 'MXR', 'Phase 90', 'M101', 'c_mod', 1974, 13999, 'K0001595303', {
      fx: 'phaser', o: { stages: 4 }, v: { rate: .35, depth: .75, reso: .35 },
      knobs: [K('SPEED', 'rate')], circuit: 'アナログ', bypass: 'トゥルーバイパス', shape: 'mxr', color: '#f07d1b',
      tone: 'つまみはSPEEDだけ。シュワシュワと回る、フェイザーの代名詞。',
      features: ['つまみ1つ', '4段フェイズ'], pros: ['迷わず良い音'], cons: ['かかり方は変えられない'],
      rivals: ['ph3', 'bf3', 'ch1']
    }),
    C('tr2', 'BOSS', 'TR-2', 'Tremolo', 'c_mod', 1997, 12100, '28030110014', {
      fx: 'tremolo', v: { rate: .5, depth: .7, wave: .3 },
      knobs: [K('RATE', 'rate'), K('WAVE', 'wave'), K('DEPTH', 'depth')], circuit: 'アナログ', color: '#2b9655',
      tone: '音量を周期的に揺らす。WAVEでなめらか（三角波）〜カクカク（矩形波）を連続で変えられる。',
      features: ['WAVEで波形を連続可変'], pros: ['安くてシンプル'], cons: ['テンポ同期はできない'],
      rivals: ['sl2', 'vb2w', 'ph3']
    }),
    C('vb2w', 'BOSS', 'VB-2W', 'Vibrato（技 Waza Craft）', 'c_mod', 2016, 28600, 'K0000867564', {
      fx: 'vibrato', v: { rate: .5, depth: .4 },
      modes: [{ n: 'STANDARD' }, { n: 'CUSTOM', set: { depth: .65 } }],
      knobs: [K('RATE', 'rate'), K('DEPTH', 'depth')], circuit: 'アナログ（BBD）', series: 'Waza Craft', color: '#5a6bd0',
      tone: '音程そのものを揺らす本物のビブラート。名機VB-2の復刻。',
      features: ['STANDARD／CUSTOM', 'RISE TIME（揺れ始めの速さ）'], pros: ['他にない揺れ'], cons: ['価格が高い', '使いどころを選ぶ'],
      rivals: ['ce2w', 'tr2', 'rt2']
    }),
    C('sl2', 'BOSS', 'SL-2', 'Slicer', 'c_mod', 2018, 18700, 'K0001615477', {
      fx: 'slicer', v: { rate: .5, pattern: .2, mix: .85, direct: 0 },
      knobs: [K('EFFECT LEVEL', 'mix'), K('DIRECT LEVEL', 'direct'), K('PATTERN', 'pattern'), K('RATE', 'rate')], circuit: 'デジタル', stereo: true, color: '#55306f',
      tone: '音を細かく刻んで、弾くだけでリズムパターンにする。',
      features: ['刻みパターン多数', 'テンポ入力対応', 'ステレオ'], pros: ['単音でもノリが出る'], cons: ['普通の曲では出番が少ない'],
      rivals: ['tr2', 'sy1', 'rt2']
    }),
    C('rt2', 'BOSS', 'RT-2', 'Rotary Ensemble', 'c_mod', 2025, 28424, 'K0001700399', {
      fx: 'rotary', v: { speed: .25, drive: .3, level: .6 },
      knobs: [K('SPEED', 'speed'), K('DRIVE', 'drive'), K('LEVEL', 'level')], circuit: 'デジタル', stereo: true, battery: null, color: '#86202c',
      tone: '回転スピーカー（オルガン用）の揺れと広がりを再現。スピードの切り替えが聴きどころ。',
      features: ['回転スピーカー・シミュレーター', 'ステレオ出力', '2025年発売'], pros: ['オルガンのような揺れ'], cons: ['新しく情報が少ない'],
      rivals: ['vb2w', 'ce2w', 'ph3'], unsure: ['knobs', 'battery']
    }),
    /* ---------- ディレイ・リバーブ ---------- */
    C('dd8', 'BOSS', 'DD-8', 'Digital Delay', 'c_time', 2019, 19800, 'K0001198044', {
      fx: 'ddelay', o: { tmax: 1.6 }, v: { time: .35, fb: .35, mix: .35 },
      modes: [{ n: 'STANDARD' }, { n: 'ANALOG', fx: 'adelay' }, { n: 'TAPE', fx: 'tape' }, { n: 'MOD', fx: 'moddelay' }, { n: 'LOOPER', fx: 'loop' }],
      knobs: [K('E.LEVEL', 'mix'), K('F.BACK', 'fb'), K('TIME', 'time')], circuit: 'デジタル', stereo: true, tap: '外部スイッチで', looper: 40, color: '#efefea', label: '#1d1d1f',
      tone: '11種類のディレイを1台に。アナログ風・テープ風・揺れ・ルーパーまで。',
      features: ['11モード（一部を再現）', '最大10秒', '40秒ルーパー', 'ステレオ入出力'], pros: ['ディレイ1台目の正解'], cons: ['モードが多く選ぶのに迷う'],
      rivals: ['dd3t', 'flashback2', 'dm2w'], vs: { dd3t: 'モードが減り、ステレオやルーパーがなくなる代わりに安い。', flashback2: 'TonePrintでアプリから音を変えられる。' }
    }),
    C('dd3t', 'BOSS', 'DD-3T', 'Digital Delay', 'c_time', 2019, 18500, 'K0001198043', {
      fx: 'ddelay', o: { tmin: .2, tmax: .8 }, v: { time: .45, fb: .35, mix: .35 },
      modes: [{ n: 'L（200〜800ms）' }, { n: 'M（50〜200ms）', o: { tmin: .05, tmax: .2 } }, { n: 'S（12.5〜50ms）', o: { tmin: .0125, tmax: .05 } }],
      knobs: [K('E.LEVEL', 'mix'), K('F.BACK', 'fb'), K('D.TIME', 'time')], circuit: 'デジタル', tap: 'あり', color: '#f2f2ee', label: '#1d1d1f',
      tone: '名機DD-3の澄んだデジタル・ディレイに、タップテンポを追加。',
      features: ['DD-3の音', 'タップテンポ', 'S／M／Lのレンジ'], pros: ['シンプルで迷わない'], cons: ['最大800ms'],
      rivals: ['dd8', 'carboncopy', 'dm2w']
    }),
    C('dm2w', 'BOSS', 'DM-2W', 'Delay（技 Waza Craft）', 'c_time', 2014, 19800, 'K0000677034', {
      fx: 'adelay', o: { tmin: .02, tmax: .3 }, v: { time: .5, fb: .4, mix: .4 },
      modes: [{ n: 'STANDARD（〜300ms）' }, { n: 'CUSTOM（〜800ms）', o: { tmin: .02, tmax: .8 } }],
      knobs: [K('REPEAT RATE', 'time', true), K('ECHO', 'mix'), K('INTENSITY', 'fb')], circuit: 'アナログ（BBD）', series: 'Waza Craft', color: '#d2496a',
      tone: '繰り返すたびにこもっていく、暖かいアナログ・ディレイ。',
      features: ['STANDARD／CUSTOM', 'BBD素子', 'ダイレクト出力'], pros: ['音に溶け込むやまびこ'], cons: ['長いディレイはCUSTOMでも800msまで'],
      rivals: ['carboncopy', 'dd3t', 're2']
    }),
    C('re2', 'BOSS', 'RE-2', 'Space Echo', 'c_time', 2023, 26000, 'K0001438749', {
      fx: 'tape', o: { tmin: .06, tmax: .7 }, v: { time: .5, fb: .4, mix: .35 },
      knobs: [K('REPEAT RATE', 'time', true), K('INTENSITY', 'fb'), K('ECHO', 'mix')], circuit: 'デジタル', battery: true, color: '#3f6a4b',
      tone: 'テープエコー名機のコンパクト版。揺らぎとサチュレーションのある太いエコー。',
      features: ['テープエコーの再現', '複数ヘッドの組み合わせ', 'スプリング・リバーブ'], pros: ['セッション1台で空間系が完結'], cons: ['普通のディレイより個性が強い'],
      rivals: ['dm2w', 'dd8', 'rv6'], unsure: ['knobs', 'stereo']
    }),
    C('carboncopy', 'MXR', 'Carbon Copy', 'M169 Analog Delay', 'c_time', 2008, 24200, 'K0000041758', {
      fx: 'adelay', o: { tmin: .02, tmax: .6 }, v: { time: .5, fb: .4, mix: .4 },
      modes: [{ n: 'MOD OFF' }, { n: 'MOD ON', fx: 'moddelay' }],
      knobs: [K('REGEN', 'fb'), K('MIX', 'mix'), K('DELAY', 'time')], circuit: 'アナログ（BBD）', bypass: 'トゥルーバイパス', shape: 'mxr', color: '#1e5a3a',
      tone: 'こもったアナログ・ディレイに、ボタンで揺れ（モジュレーション）を足せる。',
      features: ['最大600ms', 'MODボタン'], pros: ['アナログ・ディレイの定番'], cons: ['DM-2Wより高い'],
      rivals: ['dm2w', 'dd3t', 'flashback2']
    }),
    C('flashback2', 'tc electronic', 'Flashback 2', 'Delay', 'c_time', 2017, 18810, null, {
      src: 'https://kakaku.com/item/K0001121825/auction/',
      fx: 'ddelay', o: { tmax: 1.6 }, v: { time: .35, fb: .35, mix: .35 },
      modes: [{ n: '2290' }, { n: 'ANALOG', fx: 'adelay' }, { n: 'TAPE', fx: 'tape' }, { n: 'MOD', fx: 'moddelay' }, { n: 'PING PONG', fx: 'pingpong' }],
      knobs: [K('DELAY', 'time'), K('FEEDBACK', 'fb'), K('FX LEVEL', 'mix')], circuit: 'デジタル', stereo: true, tap: 'あり', shape: 'box', color: '#8d9298',
      tone: '多彩なディレイに加えて、スマホアプリ（TonePrint）で音を入れ替えられる。',
      features: ['複数のディレイタイプ', 'TonePrint', 'ステレオ'], pros: ['アプリで拡張'], cons: ['音の傾向は少しドライ'],
      rivals: ['dd8', 'hof2', 'carboncopy']
    }),
    C('rv6', 'BOSS', 'RV-6', 'Reverb', 'c_time', 2016, 19000, 'K0000824994', {
      fx: 'hall', v: { decay: .55, tone: .55, mix: .35 },
      modes: [{ n: 'HALL' }, { n: 'ROOM', fx: 'room' }, { n: 'PLATE', fx: 'plate' }, { n: 'SPRING', fx: 'spring' }, { n: 'SHIMMER', fx: 'shimmer' }],
      knobs: [K('E.LEVEL', 'mix'), K('TONE', 'tone'), K('TIME', 'decay')], circuit: 'デジタル', stereo: true, color: '#1e3a6d',
      tone: 'ホール・ルーム・プレート・スプリング・シマーなど8種類の残響。',
      features: ['8モード（一部を再現）', 'ステレオ入出力'], pros: ['リバーブ1台目の定番'], cons: ['細かい設定はできない'],
      rivals: ['hof2', 're2', 'dd8']
    }),
    C('hof2', 'tc electronic', 'Hall of Fame 2', 'Reverb', 'c_time', 2017, 20800, 'K0001121826', {
      fx: 'hall', v: { decay: .55, tone: .55, mix: .35 },
      modes: [{ n: 'HALL' }, { n: 'ROOM', fx: 'room' }, { n: 'PLATE', fx: 'plate' }, { n: 'SPRING', fx: 'spring' }, { n: 'SHIMMER', fx: 'shimmer' }],
      knobs: [K('DECAY', 'decay'), K('TONE', 'tone'), K('LEVEL', 'mix')], circuit: 'デジタル', stereo: true, shape: 'box', color: '#3b3d41',
      tone: '揺らすと残響が変わる「MASH」スイッチと、アプリで音を入れ替えるTonePrintが特徴。',
      features: ['複数のリバーブタイプ', 'MASH（踏み込みで操作）', 'TonePrint'], pros: ['アプリで拡張できる'], cons: ['RV-6より少し高い'],
      rivals: ['rv6', 'flashback2', 're2']
    }),
    /* ---------- コンプ・EQ・フィルター ---------- */
    C('cs3', 'BOSS', 'CS-3', 'Compression Sustainer', 'c_dyn', 1986, 14300, null, {
      src: 'https://kakaku.com/item/28030110019/auction/',
      fx: 'comp', v: { sustain: .5, level: .6, attack: .35, tone: .5 },
      knobs: [K('LEVEL', 'level'), K('TONE', 'tone'), K('ATTACK', 'attack'), K('SUSTAIN', 'sustain')], circuit: 'アナログ', color: '#3aa1da',
      tone: '粒をそろえて音を長く伸ばす、昔ながらのコンプ。カッティングの定番。',
      features: ['ATTACKとTONEで調整'], pros: ['安くて扱いやすい'], cons: ['強くかけるとノイズが増える'],
      rivals: ['cp1x', 'dynacomp', 'bc1x'], vs: { cp1x: '原音の自然さを保ったまま圧縮でき、RATIOも決められる。' }
    }),
    C('cp1x', 'BOSS', 'CP-1X', 'Compressor', 'c_dyn', 2014, 22000, 'K0000920060', {
      fx: 'comp', o: { soft: false }, v: { sustain: .45, level: .6, attack: .3, ratio: .35 },
      knobs: [K('LEVEL', 'level'), K('RATIO', 'ratio'), K('ATTACK', 'attack'), K('COMP', 'sustain')], circuit: 'デジタル（MDP）', series: 'Xシリーズ', color: '#24375c',
      tone: 'かかっているのを感じさせない、自然なコンプ。かけっぱなし向き。',
      features: ['MDPテクノロジー', 'RATIOつまみ', 'インジケーター付き'], pros: ['音が痩せにくい'], cons: ['CS-3の「パコッ」とした感じは出ない'],
      rivals: ['cs3', 'dynacomp', 'bc1x']
    }),
    C('dynacomp', 'MXR', 'Dyna Comp', 'M102', 'c_dyn', 1972, 16200, '28030610122', {
      fx: 'comp', v: { sustain: .6, level: .6, attack: .05 },
      knobs: [K('OUTPUT', 'level'), K('SENSITIVITY', 'sustain')], circuit: 'アナログ', bypass: 'トゥルーバイパス', shape: 'mxr', color: '#c9332f',
      tone: 'つまみ2つの古典的なコンプ。パキッとしたアタックとサステイン。',
      features: ['つまみ2つ', '70年代からの定番'], pros: ['音が決まりやすい'], cons: ['細かい調整はできない'],
      rivals: ['cs3', 'cp1x']
    }),
    C('ns2', 'BOSS', 'NS-2', 'Noise Suppressor', 'c_dyn', 1987, 16000, '28030110030', {
      fx: 'gate', v: { thresh: .4, decay: .45 },
      knobs: [K('THRESHOLD', 'thresh'), K('DECAY', 'decay')], circuit: 'アナログ', color: '#e8e8e4', label: '#1d1d1f',
      tone: '弾いていない時のノイズを消す。歪みペダルの多いボードでは定番。',
      features: ['センド／リターンで歪みをまとめて処理', '電源分配用のジャック'], pros: ['ハイゲインのノイズ対策'], cons: ['強くかけると余韻も切れる'],
      rivals: ['mt2', 'ls2']
    }),
    C('ge7', 'BOSS', 'GE-7', 'Equalizer', 'c_dyn', 1981, 14850, '28030110016', {
      fx: 'geq', o: { bands: [100, 200, 400, 800, 1600, 3200, 6400] }, v: { b1: .5, b2: .5, b3: .5, b4: .6, b5: .55, b6: .5, b7: .45, level: .5 },
      knobs: [K('100', 'b1'), K('200', 'b2'), K('400', 'b3'), K('800', 'b4'), K('1.6k', 'b5'), K('3.2k', 'b6'), K('6.4k', 'b7'), K('LEVEL', 'level')], circuit: 'アナログ', color: '#ecece8', label: '#1d1d1f', sliders: true,
      tone: '7つの帯域を±15dBで調整。音の補正やソロ用のブースターに。',
      features: ['7バンド・グラフィックEQ', 'LEVELでブースターにも'], pros: ['どんなボードにも使い道がある'], cons: ['設定を詰めるのに慣れが必要'],
      rivals: ['geb7', 'epboost']
    }),
    C('crybaby', 'Dunlop', 'Cry Baby', 'GCB95', 'c_dyn', 1982, 14700, '28031110235', {
      fx: 'wah', v: { pos: .5 }, exp: true, knobs: [], circuit: 'アナログ', shape: 'wah', color: '#1a1a1b',
      tone: 'ペダルを踏んで「ワウ」と鳴らす、ワウペダルの代名詞。',
      features: ['ペダル操作', '世界一売れたワウ'], pros: ['定番の音'], cons: ['ボードの場所を取る'],
      rivals: ['ge7', 'sy1']
    }),
    /* ---------- ピッチ・シンセ・アンプ ---------- */
    C('oc5', 'BOSS', 'OC-5', 'Octave', 'c_pitch', 2020, 18700, null, {
      src: 'https://kakaku.com/item/K0001299119/auction/',
      fx: 'octave', v: { direct: .6, oct1: .6, oct2: .15 },
      knobs: [K('DIRECT', 'direct'), K('OCT 1', 'oct1'), K('OCT 2', 'oct2')], circuit: 'デジタル', color: '#e1b42e', stereo: null,
      tone: '1オクターブ下と2オクターブ下を重ねて、ベースのような太さに。和音にも対応。',
      features: ['1オクターブ下／2オクターブ下', '和音対応（POLYモード）'], pros: ['追従が速い'], cons: ['ベース用ではない'],
      rivals: ['ps6', 'xs1', 'sy1']
    }),
    C('ps6', 'BOSS', 'PS-6', 'Harmonist', 'c_pitch', 2010, 20900, null, {
      src: 'https://kakaku.com/item/K0000149530/pricehistory/',
      fx: 'harm3', o: { balance: true }, v: { mix: .5 },
      modes: [{ n: 'HARMONY（3度上）' }, { n: 'PITCH SHIFT（1oct下）', fx: 'octdown' }, { n: 'DETUNE', fx: 'detune' }],
      knobs: [K('BALANCE', 'mix')], circuit: 'デジタル', color: '#4d409c',
      tone: 'キーに合わせたハモリ、ピッチシフト、デチューン、ペダルで音程を変えるS-BENDの4モード。',
      features: ['HARMONIST／PITCH SHIFT／DETUNE／S-BEND'], pros: ['ハモリが1人で'], cons: ['ハモリはキー設定が必要'],
      rivals: ['xs1', 'oc5'], unsure: ['knobs']
    }),
    C('xs1', 'BOSS', 'XS-1', 'Poly Shifter', 'c_pitch', 2026, 28600, 'K0001712918', {
      fx: 'octup', o: { balance: true }, v: { mix: .5 },
      modes: [{ n: '+1oct' }, { n: '−1oct', fx: 'octdown' }, { n: '+5度', fx: 'harm5' }],
      knobs: [K('BALANCE', 'mix')], circuit: 'デジタル', battery: null, color: '#2c6a8e',
      tone: '和音のままピッチを変えられる、2026年の新型ポリフォニック・ピッチシフター。',
      features: ['ポリフォニック・ピッチシフト', '2026年発売'], pros: ['和音でも崩れにくい'], cons: ['発売直後で情報が少ない'],
      rivals: ['ps6', 'oc5'], unsure: ['knobs', 'battery', 'modes']
    }),
    C('sy1', 'BOSS', 'SY-1', 'Synthesizer', 'c_pitch', 2019, 24771, 'K0001174745', {
      fx: 'synth', v: { tone: .5, mix: .7, direct: .3, reso: .5 },
      modes: [{ n: 'LEAD', o: { kind: 'lead' } }, { n: 'PAD', o: { kind: 'pad' } }, { n: 'BASS', o: { kind: 'bass' } }, { n: 'SEQ', o: { kind: 'seq' } }],
      knobs: [K('TONE', 'tone'), K('E.LEVEL', 'mix'), K('D.LEVEL', 'direct')], circuit: 'デジタル', color: '#3a306a',
      tone: '普通のギターをつなぐだけでシンセの音に。専用ピックアップ不要。',
      features: ['121種類のシンセ音色（一部を再現）', 'ギターそのままでOK'], pros: ['手軽にシンセ'], cons: ['和音の追従は限定的'],
      rivals: ['sl2', 'oc5', 'crybaby'], unsure: ['knobs']
    }),
    C('ac3', 'BOSS', 'AC-3', 'Acoustic Simulator', 'c_pitch', 2007, 17500, '28030110018', {
      fx: 'acosim', v: { top: .55, body: .6, level: .6, rev: .2 },
      modes: [{ n: 'STANDARD' }, { n: 'JUMBO', o: { jumbo: true } }, { n: 'ENHANCE', o: { enh: true } }, { n: 'PIEZO', o: { piezo: true } }],
      knobs: [K('LEVEL', 'level'), K('REVERB', 'rev'), K('TOP', 'top'), K('BODY', 'body')], circuit: 'デジタル', color: '#8a5a32',
      tone: 'エレキのままアコギ風の音に。ライブで1曲だけアコギが欲しい時に。',
      features: ['4タイプ', 'リバーブ付き'], pros: ['持ち替え不要'], cons: ['本物のアコギとは別物'],
      rivals: ['ir2', 'sy1']
    }),
    C('ir2', 'BOSS', 'IR-2', 'Amp & Cabinet', 'c_pitch', 2023, 26400, 'K0001588788', {
      fx: 'amp_crunch', v: { gain: .5, bass: .5, mid: .5, treble: .55, level: .55 }, tier: 'mlir',
      modes: [{ n: 'CRUNCH' }, { n: 'CLEAN', fx: 'amp_clean' }, { n: 'LEAD', fx: 'amp_lead' }, { n: 'HIGH GAIN', fx: 'amp_metal' }],
      knobs: [K('GAIN', 'gain'), K('TONE', 'treble'), K('LEVEL', 'level')], circuit: 'デジタル', battery: null, color: '#222326',
      tone: 'アンプとキャビネットをコンパクトに。アンプがない場所でも、ミキサーやヘッドホンに直接つないで鳴らせる。',
      features: ['アンプ＋キャビネットIR', 'ライン出力向け'], pros: ['アンプ無しで本番も'], cons: ['エフェクトは別に必要'],
      rivals: ['ms80irp', 'ac3'], unsure: ['knobs', 'battery']
    }),
    /* ---------- チューナー・ルーパー・切替 ---------- */
    C('tu3', 'BOSS', 'TU-3', 'Chromatic Tuner', 'c_util', 2009, 13200, 'K0000078562', {
      fx: 'tuner', tuner: true, knobs: [], circuit: 'デジタル', color: '#1f2022',
      tone: 'ボードの一番最初に置く定番チューナー。他のペダルへ電源を送るジャック付き。',
      features: ['21段階LEDメーター', '高輝度モード', '電源分配（DC OUT）'], pros: ['どのボードにも1台'], cons: ['音は変わらない'],
      rivals: ['tu3w', 'polytune3'], vs: { tu3w: '回路を見直したWaza版。バイパス音がより自然に。', polytune3: '全弦を一度に見られ、バッファーも切り替えられる。' }
    }),
    C('tu3w', 'BOSS', 'TU-3W', 'Chromatic Tuner（技 Waza Craft）', 'c_util', 2016, 19800, null, {
      src: 'https://search.kakaku.com/TU-3W/',
      fx: 'tuner', tuner: true, knobs: [], circuit: 'デジタル', series: 'Waza Craft', color: '#2a2a2d',
      tone: 'TU-3のWaza Craft版。チューニング機能は同じで、通した音（バイパス音）の質を高めた。',
      features: ['TU-3と同じ表示', '回路の見直し', '日本製'], pros: ['ボード全体の音質を意識する人向け'], cons: ['TU-3より約7千円高い'],
      rivals: ['tu3', 'polytune3']
    }),
    C('polytune3', 'tc electronic', 'PolyTune 3', 'Polyphonic Tuner', 'c_util', 2017, 10700, null, {
      src: 'https://review.kakaku.com/review/K0001121881/',
      fx: 'tuner', tuner: true, knobs: [], circuit: 'デジタル', battery: null, bypass: 'トゥルーバイパス／バッファー切替', shape: 'box', color: '#1c1c1f',
      tone: '全部の弦を一度に鳴らして、どの弦がずれているか一目でわかる。',
      features: ['全弦同時チューニング', 'バッファー内蔵（切替）'], pros: ['チューニングが速い', 'TU-3より安い'], cons: ['表示はTU-3より小さい'],
      rivals: ['tu3', 'tu3w']
    }),
    C('ls2', 'BOSS', 'LS-2', 'Line Selector', 'c_util', 1991, 13200, null, {
      src: 'https://kakaku.com/item/28030110031/auction/',
      fx: 'lvl', v: { level: .5, lvlb: .65 },
      modes: [{ n: 'A' }, { n: 'B', o: { useB: true } }],
      knobs: [K('A LEVEL', 'level'), K('B LEVEL', 'lvlb')], circuit: 'アナログ', color: '#6e7277',
      tone: 'ペダルの組み合わせ（ループ）を切り替えたり、音量を2段階で切り替えたりできる。',
      features: ['2ループ切替', 'レベル調整', '電源分配'], pros: ['ソロ用の音量アップにも'], cons: ['音そのものは変わらない'],
      rivals: ['ge7', 'epboost']
    }),
    C('rc1', 'BOSS', 'RC-1', 'Loop Station', 'c_util', 2014, 13400, 'K0000706770', {
      fx: 'loop', looper: 720, knobs: [], circuit: 'デジタル', stereo: true, color: '#b42c2c',
      tone: 'LEDのリングで録音状態が見える、いちばんシンプルなルーパー。',
      features: ['最大12分（ステレオ）', 'LEDリング表示'], pros: ['迷わず使える'], cons: ['保存は1フレーズ'],
      rivals: ['rc5', 'ditto'], vs: { rc5: 'リズム、99フレーズの保存、USB取り込みが増える。' }
    }),
    C('rc5', 'BOSS', 'RC-5', 'Loop Station', 'c_util', 2021, 24000, 'K0001299122', {
      fx: 'loop', looper: 46800, rhythm: 57, knobs: [], circuit: 'デジタル', stereo: true, battery: null, color: '#2a2b2f',
      tone: 'リズム付きの多機能ルーパー。フレーズを99個保存できる。',
      features: ['最大13時間', 'リズム内蔵', '99フレーズ保存', 'USB-C'], pros: ['一人練習がはかどる'], cons: ['RC-1より大きく高い'],
      rivals: ['rc1', 'ditto', 'ms90lpp'], unsure: ['rhythm', 'battery']
    }),
    C('ditto', 'tc electronic', 'Ditto Looper', 'Looper', 'c_util', 2013, 11800, 'K0000679285', {
      fx: 'loop', looper: 300, knobs: [], circuit: 'デジタル', battery: false, bypass: 'トゥルーバイパス', shape: 'mini', color: '#a8acb1',
      tone: 'つまみ1つのミニ・ルーパー。ボードの隙間に置ける。',
      features: ['最大5分', 'ミニサイズ'], pros: ['安くて小さい'], cons: ['電池は使えない'],
      rivals: ['rc1', 'rc5']
    }),
    /* ---------- ベース用 ---------- */
    C('odb3', 'BOSS', 'ODB-3', 'Bass OverDrive', 'c_bass', 1994, 14300, null, {
      src: 'https://kakaku.com/item/28030110009/auction/',
      fx: 'bassod', o: { kind: 'bass', blend: true }, v: { drive: .5, tone: .5, level: .55, blend: .45, low: .55, high: .5 },
      knobs: [K('LEVEL', 'level'), K('BALANCE', 'blend', true), K('BASS', 'low'), K('TREBLE', 'high'), K('GAIN', 'drive')], circuit: 'アナログ', color: '#c9d43c', label: '#1d1d1f',
      tone: '原音と歪みの割合をBALANCEで決められる。低音が痩せないベース用の歪み。',
      features: ['BALANCE（原音とのブレンド）', '2バンドEQ'], pros: ['ベース用歪みの定番'], cons: ['歪みは荒め'],
      rivals: ['bb1x', 'bigmuff']
    }),
    C('bb1x', 'BOSS', 'BB-1X', 'Bass Driver', 'c_bass', 2016, 23100, 'K0000737298', {
      fx: 'bassod', o: { kind: 'bass', blend: true }, v: { drive: .5, tone: .5, level: .55, blend: .5, low: .55, high: .5 },
      knobs: [K('LEVEL', 'level'), K('BLEND', 'blend', true), K('LOW', 'low'), K('HIGH', 'high'), K('DRIVE', 'drive')], circuit: 'デジタル（MDP）', series: 'Xシリーズ', color: '#8e9297',
      tone: 'MDPで、歪ませても芯と低音が残る。プリアンプ的にも使える。',
      features: ['MDPテクノロジー', 'BLEND', '2バンドEQ'], pros: ['音が埋もれにくい'], cons: ['ODB-3より約9千円高い'],
      rivals: ['odb3', 'bc1x']
    }),
    C('bc1x', 'BOSS', 'BC-1X', 'Bass Comp', 'c_bass', 2016, 22000, null, {
      est: true, priceSrc: '国内価格を確認できず（CP-1Xの価格からの目安）',
      fx: 'comp', v: { sustain: .45, level: .6, ratio: .35, release: .4 },
      knobs: [K('LEVEL', 'level'), K('RATIO', 'ratio'), K('THRESHOLD', 'sustain'), K('RELEASE', 'release')], circuit: 'デジタル（MDP）', series: 'Xシリーズ', color: '#3a3d42',
      tone: '低音から高音まで帯域ごとに自然に圧縮する、ベース用のコンプ。',
      features: ['MDPテクノロジー', 'インジケーター付き'], pros: ['かけっぱなしで音がまとまる'], cons: ['地味な効果'],
      rivals: ['cp1x', 'cs3', 'dynacomp'], unsure: ['jpy']
    }),
    C('ceb3', 'BOSS', 'CEB-3', 'Bass Chorus', 'c_bass', 1995, 16500, '28030110015', {
      est: true, priceSrc: '国内価格を確認できず（CH-1の価格からの目安）',
      fx: 'chorus', o: { base: .012 }, v: { rate: .3, depth: .5, mix: .5, lowf: .55 },
      knobs: [K('E.LEVEL', 'mix'), K('LOW FILTER', 'lowf'), K('DEPTH', 'depth'), K('RATE', 'rate')], circuit: 'アナログ', stereo: true, color: '#67b5dc',
      tone: '低音は揺らさず、上の帯域だけにコーラスをかけられるベース用。',
      features: ['LOW FILTER', 'ステレオ出力'], pros: ['低音がぼやけない'], cons: ['使う曲を選ぶ'],
      rivals: ['ce5', 'ch1'], unsure: ['jpy']
    }),
    C('geb7', 'BOSS', 'GEB-7', 'Bass Equalizer', 'c_bass', 1987, 16500, '28030110021', {
      fx: 'geq', o: { bands: [50, 120, 400, 500, 800, 4500, 10000] }, v: { b1: .55, b2: .55, b3: .45, b4: .5, b5: .55, b6: .55, b7: .5, level: .5 },
      knobs: [K('50', 'b1'), K('120', 'b2'), K('400', 'b3'), K('500', 'b4'), K('800', 'b5'), K('4.5k', 'b6'), K('10k', 'b7'), K('LEVEL', 'level')], circuit: 'アナログ', color: '#4aa6db', sliders: true,
      tone: 'ベース用の帯域に合わせた7バンドEQ。',
      features: ['7バンド（ベース向けの帯域）'], pros: ['音作りの土台に'], cons: ['設定を詰めるのに慣れが必要'],
      rivals: ['ge7', 'bc1x']
    })
  ];

  // 共通の形へ
  const PHRASE_OF = { c_drive: 'riff', c_mod: 'clean', c_time: 'lead', c_dyn: 'clean', c_pitch: 'lead', c_util: 'riff', c_bass: 'bass' };
  E.blockFor = function (m, mi, vals) {
    const md = (m.modes && m.modes[mi]) || {};
    const fx = md.fx || m.fx;
    return { fx: fx, on: true, o: Object.assign({}, m.o, md.o), v: Object.assign({}, E.FX[fx].def, m.v, vals || {}, md.set || {}) };
  };
  // ON にしたときの音量の跳ね上がりを抑える（歪み・アンプ・シンセは素の音より大きく出やすい）
  const TRIM = { drive: 0.5, amp: 0.45, pitch: 1 };
  M.forEach(m => {
    const cat = E.FX[m.fx].cat;
    if (m.o.trim == null && m.id !== 'epboost' && TRIM[cat] != null && (cat !== 'pitch' || m.fx === 'synth')) m.o.trim = m.fx === 'synth' ? 0.5 : TRIM[cat];
    m.tier = m.tier || 'none';
    m.simul = 1; m.fxN = m.modes ? m.modes.length : 1; m.fxs = m.modes ? 'モード' + m.modes.length + '種' : '1種類';
    m.amps = m.fx.indexOf('amp_') === 0 ? 'アンプ' + (m.modes ? m.modes.length : 1) + '種' : 'なし'; m.ampsN = m.fx.indexOf('amp_') === 0 ? (m.modes || [1]).length : 0;
    m.lib = Array.from(new Set([m.fx].concat((m.modes || []).map(x => x.fx).filter(Boolean))));
    m.trim = m.label || null; m.fs = 1;
    m.power = m.battery === false ? 'ACアダプター（9V）' : m.battery ? '9V電池／ACアダプター' : 'ACアダプター（電池は要確認）';
    const ph = m.fx === 'amp_crunch' ? 'riff' : m.fx === 'acosim' ? 'strum' : PHRASE_OF[m.group];
    const ps = (m.modes || [{ n: '基本の音' }]).map((x, i) => ({ name: x.n, mi: i }));
    m.presets = ps.map(p => ({ name: p.name, phrase: ph, mode: p.mi, blocks: [E.blockFor(m, p.mi)] }));
    m.phrase = ph;
    E.MODELS.push(m);
  });

  E.COMPACT_SOURCES = [
    ['価格.com BOSSのエフェクター一覧（コンパクトの価格は各機種の詳細画面に個別のリンク）', 'https://kakaku.com/gakki/effector/itemlist.aspx?pdf_ma=2567'],
    ['価格.com BOSS RT-2 Rotary Ensemble', 'https://kakaku.com/item/K0001700399/'],
    ['価格.com BOSS XS-1 Poly Shifter', 'https://kakaku.com/item/K0001712918/']
  ];
})(window.EFL);
