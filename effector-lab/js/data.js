/* エフェクター・ラボ — データ
   価格: 2026年12月時点で確認できた国内販売店の掲載例・メーカー直販価格（税込）。
   est:true の価格は米国価格や旧価格からの目安（推定）。 unsure は要確認の項目。 */
window.EFL = window.EFL || {};
(function (E) {
  'use strict';

  E.CATS = {
    dyn:    { name: 'ダイナミクス', short: 'DYN', color: '#e0b400' },
    filter: { name: 'フィルター',   short: 'FLT', color: '#3fae4a' },
    drive:  { name: '歪み',         short: 'DRV', color: '#f06a1d' },
    amp:    { name: 'アンプ',       short: 'AMP', color: '#e5322d' },
    mod:    { name: 'モジュレーション', short: 'MOD', color: '#2f80ed' },
    pitch:  { name: 'ピッチ',       short: 'PIT', color: '#8a5cf6' },
    delay:  { name: 'ディレイ',     short: 'DLY', color: '#13a8b8' },
    reverb: { name: 'リバーブ',     short: 'REV', color: '#d4508c' },
    aco:    { name: 'アコースティック', short: 'ACO', color: '#b07a3c' },
    util:   { name: 'ユーティリティ', short: 'UTL', color: '#8b8f96' }
  };

  E.PARAM_LABEL = {
    drive: 'ドライブ', tone: 'トーン', level: 'レベル', gain: 'ゲイン', bass: 'ベース', mid: 'ミドル',
    treble: 'トレブル', sustain: 'サステイン', low: 'ロー', high: 'ハイ', rate: 'レイト', depth: 'デプス',
    mix: 'ミックス', fb: 'フィードバック', time: 'タイム', decay: 'ディケイ', pos: 'ペダル', sens: 'センス',
    reso: 'レゾナンス', freq: '周波数', bits: 'ビット', body: 'ボディ', top: 'トップ',
    midf: 'ミッド周波数', blend: 'ブレンド', attack: 'アタック', ratio: 'レシオ', release: 'リリース', thresh: 'スレッショルド',
    manual: 'マニュアル', wave: '波形', pattern: 'パターン', direct: '原音', oct1: '1oct下', oct2: '2oct下', speed: 'スピード',
    rev: 'リバーブ', lvlb: 'Bレベル', b1: '帯域1', b2: '帯域2', b3: '帯域3', b4: '帯域4', b5: '帯域5', b6: '帯域6', b7: '帯域7'
  };

  // id: [表示名, カテゴリ, エンジン, 初期値, オプション, 聴きどころ]
  const F = {
    comp:     ['コンプレッサー', 'dyn', 'comp', { sustain: .5, level: .6 }, {}, '音量の粒がそろい、サステインが伸びる'],
    optcomp:  ['オプトコンプ', 'dyn', 'comp', { sustain: .35, level: .6 }, { soft: true }, '自然にかかる柔らかい圧縮'],
    limiter:  ['リミッター', 'dyn', 'comp', { sustain: .8, level: .6 }, { limit: true }, 'ピークだけを強く抑える'],
    vol:      ['ボリュームペダル', 'dyn', 'vol', { pos: .8 }, {}, 'ペダルで音量を操作'],
    boost:    ['クリーンブースト', 'drive', 'drive', { drive: .3, tone: .6, level: .6 }, { kind: 'boost' }, '音量と張りを持ち上げる'],
    transod:  ['トランスペアレントOD', 'drive', 'drive', { drive: .4, tone: .55, level: .55 }, { kind: 'trans' }, '原音のキャラを残した素直な歪み'],
    od:       ['ミッドブーストOD', 'drive', 'drive', { drive: .5, tone: .5, level: .55 }, { kind: 'od' }, '中域が盛り上がる太いオーバードライブ'],
    bluesd:   ['ブルースドライブ', 'drive', 'drive', { drive: .45, tone: .6, level: .55 }, { kind: 'blues' }, 'ピッキングに追従する軽い歪み'],
    dist:     ['ディストーション', 'drive', 'drive', { drive: .6, tone: .5, level: .5 }, { kind: 'dist' }, '硬めでエッジのある歪み'],
    hidist:   ['ハイゲイン・ディスト', 'drive', 'drive', { drive: .75, tone: .5, level: .45 }, { kind: 'metal' }, '低音が締まった深い歪み'],
    fuzz:     ['ファズ', 'drive', 'drive', { drive: .7, tone: .45, level: .45 }, { kind: 'fuzz' }, '毛羽立った太いサウンド'],
    gefuzz:   ['ゲルマニウム・ファズ', 'drive', 'drive', { drive: .6, tone: .5, level: .45 }, { kind: 'germ' }, '丸く甘いビンテージ系ファズ'],
    octfuzz:  ['オクターブ・ファズ', 'drive', 'drive', { drive: .65, tone: .6, level: .45 }, { kind: 'oct' }, '1オクターブ上が混ざる金属的なファズ'],
    bassod:   ['ベースOD', 'drive', 'drive', { drive: .5, tone: .5, level: .55 }, { kind: 'bass' }, '低音を残したまま歪ませる'],
    amp_clean:  ['USクリーン', 'amp', 'amp', { gain: .25, bass: .5, mid: .45, treble: .6, level: .6 }, { voice: 'clean' }, 'きらびやかなクリーンアンプ'],
    amp_tclean: ['トランジスタ・クリーン', 'amp', 'amp', { gain: .15, bass: .5, mid: .5, treble: .55, level: .6 }, { voice: 'tclean' }, '癖のないフラットなクリーン'],
    amp_crunch: ['UKクランチ', 'amp', 'amp', { gain: .55, bass: .5, mid: .6, treble: .55, level: .55 }, { voice: 'crunch' }, '中域の濃いクランチ'],
    amp_lead:   ['ブティック・リード', 'amp', 'amp', { gain: .7, bass: .5, mid: .55, treble: .5, level: .5 }, { voice: 'lead' }, '滑らかに伸びるリードトーン'],
    amp_metal:  ['モダン・ハイゲイン', 'amp', 'amp', { gain: .85, bass: .6, mid: .35, treble: .55, level: .45 }, { voice: 'metal' }, 'ドンシャリで締まったハイゲイン'],
    bass_amp:   ['ベースアンプ（真空管）', 'amp', 'amp', { gain: .35, bass: .6, mid: .5, treble: .45, level: .6 }, { voice: 'bass' }, '太く温かいベースアンプ'],
    bass_pre:   ['ベース・プリアンプ', 'amp', 'amp', { gain: .3, bass: .55, mid: .55, treble: .55, level: .6 }, { voice: 'bpre' }, '輪郭のはっきりしたプリアンプ'],
    bass_di:    ['DIモデル', 'amp', 'amp', { gain: .1, bass: .5, mid: .5, treble: .5, level: .6 }, { voice: 'di' }, 'ライン直結の素直な音'],
    aco_pre:    ['アコースティック・プリアンプ', 'amp', 'amp', { gain: .1, bass: .45, mid: .5, treble: .6, level: .6 }, { voice: 'aco' }, 'ピエゾ臭さを抑えるプリアンプ'],
    eq:       ['3バンドEQ', 'filter', 'eq', { low: .5, mid: .5, high: .55 }, {}, '音域ごとに音量を補正'],
    wah:      ['ワウペダル', 'filter', 'wah', { pos: .5 }, {}, 'ペダルで「ワウ」と鳴るフィルター'],
    autowah:  ['オートワウ', 'filter', 'autowah', { sens: .6, reso: .6 }, {}, '弾く強さでフィルターが開く'],
    stepf:    ['ステップフィルター', 'filter', 'stepf', { rate: .5, reso: .6 }, {}, '階段状に音色が切り替わる'],
    chorus:   ['コーラス', 'mod', 'chorus', { rate: .35, depth: .5, mix: .5 }, { base: .012 }, '音が揺れて広がる'],
    ensemble: ['アンサンブル', 'mod', 'chorus', { rate: .55, depth: .35, mix: .55 }, { base: .02 }, '複数人で弾いたような厚み'],
    flanger:  ['フランジャー', 'mod', 'flanger', { rate: .25, depth: .6, fb: .6 }, {}, 'ジェット機のようなうねり'],
    phaser:   ['フェイザー', 'mod', 'phaser', { rate: .35, depth: .7 }, {}, 'シュワシュワと回る揺れ'],
    tremolo:  ['トレモロ', 'mod', 'tremolo', { rate: .5, depth: .7 }, {}, '音量が周期的に上下する'],
    vibrato:  ['ビブラート', 'mod', 'vibrato', { rate: .5, depth: .4 }, {}, '音程が周期的に揺れる'],
    ringmod:  ['リングモジュレーター', 'mod', 'ringmod', { freq: .4, mix: .6 }, {}, '金属的でベルのような響き'],
    bitcrush: ['ビットクラッシュ', 'mod', 'bitcrush', { bits: .35, mix: .7 }, {}, 'ザラついたローファイ音'],
    octdown:  ['オクターバー（−1oct）', 'pitch', 'pitch', { mix: .55 }, { semis: -12 }, '1オクターブ下が重なる'],
    octup:    ['ピッチシフト（+1oct）', 'pitch', 'pitch', { mix: .45 }, { semis: 12 }, '1オクターブ上が重なる'],
    harm5:    ['ハーモニー（+5度）', 'pitch', 'pitch', { mix: .45 }, { semis: 7 }, '5度上がハモる'],
    ddelay:   ['デジタルディレイ', 'delay', 'delay', { time: .35, fb: .35, mix: .35 }, { kind: 'digital' }, 'クリアに繰り返すやまびこ'],
    adelay:   ['アナログディレイ', 'delay', 'delay', { time: .4, fb: .4, mix: .35 }, { kind: 'analog' }, 'こもりながら消えていくやまびこ'],
    tape:     ['テープエコー', 'delay', 'delay', { time: .4, fb: .4, mix: .35 }, { kind: 'tape' }, '揺らぎのある温かいエコー'],
    pingpong: ['ピンポンディレイ', 'delay', 'delay', { time: .35, fb: .4, mix: .4 }, { kind: 'pingpong' }, '左右に跳ね返るやまびこ'],
    moddelay: ['モジュレーションディレイ', 'delay', 'delay', { time: .4, fb: .4, mix: .35 }, { kind: 'mod' }, '揺れながら繰り返すやまびこ'],
    room:     ['ルーム', 'reverb', 'reverb', { decay: .3, tone: .55, mix: .3 }, { kind: 'room' }, '部屋の響き'],
    hall:     ['ホール', 'reverb', 'reverb', { decay: .6, tone: .5, mix: .35 }, { kind: 'hall' }, 'コンサートホールの長い残響'],
    plate:    ['プレート', 'reverb', 'reverb', { decay: .5, tone: .65, mix: .35 }, { kind: 'plate' }, '明るく密度の高い残響'],
    spring:   ['スプリング', 'reverb', 'reverb', { decay: .45, tone: .6, mix: .35 }, { kind: 'spring' }, 'ビヨンとしたバネの残響'],
    shimmer:  ['シマー', 'reverb', 'reverb', { decay: .75, tone: .6, mix: .45 }, { kind: 'shimmer' }, 'キラキラと上に昇る残響'],
    body:     ['ボディ・レゾナンス', 'aco', 'body', { body: .6, top: .5 }, {}, '箱鳴りを足して生っぽく'],
    harm3:    ['ハーモニー（+3度）', 'pitch', 'pitch', { mix: .45 }, { semis: 4 }, '3度上がハモる'],
    detune:   ['デチューン', 'pitch', 'chorus', { rate: .12, depth: .18, mix: .5 }, { base: .009 }, '少しずらした音を重ねて厚くする'],
    octave:   ['オクターバー（2声）', 'pitch', 'octave', { direct: .6, oct1: .6, oct2: 0 }, {}, '1〜2オクターブ下が重なる'],
    synth:    ['ギターシンセ', 'pitch', 'synth', { tone: .5, mix: .7, direct: .3, reso: .5 }, { kind: 'lead' }, 'ギターがシンセの音になる'],
    gate:     ['ノイズサプレッサー', 'dyn', 'gate', { thresh: .4, decay: .45 }, {}, '弾いていない時のノイズと余韻をカット'],
    geq:      ['7バンドEQ', 'filter', 'geq', { b1: .5, b2: .5, b3: .5, b4: .5, b5: .5, b6: .5, b7: .5, level: .5 }, {}, '7つの帯域を細かく補正'],
    slicer:   ['スライサー', 'mod', 'slicer', { rate: .5, pattern: .2, mix: .85, direct: 0 }, {}, '音を刻んでリズムにする'],
    rotary:   ['ロータリー', 'mod', 'rotary', { speed: .25, drive: .3, level: .6 }, {}, 'スピーカーが回るような揺れと広がり'],
    acosim:   ['アコースティック・シミュレーター', 'aco', 'acosim', { top: .55, body: .6, level: .6, rev: .2 }, {}, 'エレキをアコギ風の音に'],
    tuner:    ['チューナー', 'util', 'thru', {}, {}, '音程を合わせる（音は変わらない）'],
    loop:     ['ルーパー', 'util', 'thru', {}, {}, '弾いたフレーズを録音して重ねる'],
    lvl:      ['ラインセレクター', 'util', 'clean', { level: .5, lvlb: .65 }, {}, '音量やループを切り替える']
  };
  E.FX = {};
  Object.keys(F).forEach(function (id) {
    const a = F[id];
    E.FX[id] = { id: id, name: a[0], cat: a[1], engine: a[2], def: a[3], opt: a[4], hint: a[5] };
  });

  const without = (list, rm) => list.filter(x => rm.indexOf(x) < 0);
  const L = {};
  L.gBasic = ['comp', 'boost', 'od', 'dist', 'fuzz', 'amp_clean', 'amp_crunch', 'amp_lead', 'amp_metal', 'eq', 'wah', 'autowah', 'chorus', 'flanger', 'phaser', 'tremolo', 'vibrato', 'octdown', 'ddelay', 'adelay', 'tape', 'room', 'hall', 'plate', 'spring'];
  L.gPlus = L.gBasic.concat(['optcomp', 'limiter', 'transod', 'bluesd', 'hidist', 'gefuzz', 'octfuzz', 'amp_tclean', 'stepf', 'ensemble', 'ringmod', 'bitcrush', 'octup', 'harm5', 'pingpong', 'moddelay', 'shimmer']);
  L.ms70 = ['comp', 'optcomp', 'limiter', 'eq', 'autowah', 'stepf', 'chorus', 'ensemble', 'flanger', 'phaser', 'tremolo', 'vibrato', 'ringmod', 'bitcrush', 'octdown', 'octup', 'harm5', 'ddelay', 'adelay', 'tape', 'pingpong', 'moddelay', 'room', 'hall', 'plate', 'spring', 'shimmer'];
  L.ms200 = ['boost', 'transod', 'od', 'bluesd', 'dist', 'hidist', 'fuzz', 'gefuzz', 'octfuzz', 'bassod'];
  L.ms80 = ['amp_clean', 'amp_tclean', 'amp_crunch', 'amp_lead', 'amp_metal', 'comp', 'eq', 'ddelay', 'adelay', 'room', 'hall', 'plate', 'spring'];
  L.ms90 = ['stepf', 'bitcrush', 'tape', 'ddelay', 'room', 'hall'];
  L.bass = ['comp', 'optcomp', 'limiter', 'bassod', 'fuzz', 'octfuzz', 'bass_amp', 'bass_pre', 'bass_di', 'eq', 'autowah', 'wah', 'stepf', 'chorus', 'flanger', 'phaser', 'octdown', 'ddelay', 'room', 'hall'];
  L.aco = ['aco_pre', 'body', 'comp', 'optcomp', 'limiter', 'eq', 'chorus', 'ensemble', 'flanger', 'phaser', 'tremolo', 'vibrato', 'octdown', 'octup', 'harm5', 'ddelay', 'adelay', 'tape', 'room', 'hall', 'plate', 'spring', 'shimmer'];

  // パッチ記法: [名前, フレーズ, [fx, {パラメータ}], ...]
  const P = (name, phrase, ...blocks) => ({ name: name, phrase: phrase, blocks: blocks.map(b => ({ fx: b[0], v: b[1] || {} })) });

  E.GROUPS = {
    c_drive: { name: '歪み', short: '歪み', kind: 'compact' },
    c_mod: { name: 'モジュレーション', short: '揺れ系', kind: 'compact' },
    c_time: { name: 'ディレイ・リバーブ', short: '空間系', kind: 'compact' },
    c_dyn: { name: 'コンプ・EQ・ワウ', short: 'コンプ・EQ', kind: 'compact' },
    c_pitch: { name: 'ピッチ・シンセ・アンプ', short: 'ピッチ・他', kind: 'compact' },
    c_util: { name: 'チューナー・ルーパー', short: 'チューナー等', kind: 'compact' },
    c_bass: { name: 'ベース用コンパクト', short: 'ベース用', kind: 'compact' },
    guitar: { name: 'ZOOM ギター用マルチ', short: 'ZOOMマルチ', kind: 'multi' },
    bass: { name: 'ZOOM ベース用マルチ', short: 'ZOOMベース', kind: 'multi' },
    aco: { name: 'ZOOM アコースティック用', short: 'ZOOMアコ', kind: 'multi' },
    ms: { name: 'ZOOM MultiStomp', short: 'MultiStomp', kind: 'multi' }
  };

  E.TIERS = {
    classic: { name: '従来型モデリング', note: '軽快で扱いやすい従来世代のアンプモデル' },
    mlir: { name: 'Multi-Layer IR', note: '弾く強さに応じて複数のIRを使い分ける方式（2023年〜の機種）' },
    flagship: { name: '高解像度アンプ＋IR', note: 'G11/G6/B6世代のアンプ＆IR。ユーザーIRも読み込める' },
    dna: { name: 'DNA Engine（ニューラル）', note: 'アンプのつまみ操作まで追従するニューラル・モデリング' },
    none: { name: '—', note: 'アンプモデルなし' }
  };

  E.MODELS = [
    {
      id: 'g1four', name: 'G1 FOUR', group: 'guitar', year: 2019, jpy: 11770, est: false, priceSrc: 'サウンドハウス掲載例', usd: null,
      fx: '60種類以上', fxN: 60, amps: '13', ampsN: 13, simul: 5, patches: '50（ユーザー）', looper: 30, rhythm: 68,
      exp: false, display: 'LCD', usbAudio: false, ir: false, fxloop: false, bt: false, battery: true,
      power: '単3×4（約18時間）／ACアダプター／USBバスパワー', weight: null, tier: 'classic', shape: 'g1', color: '#2a2c2f', trim: '#e5322d', fs: 2,
      lib: L.gBasic,
      tone: '入門機らしく素直で扱いやすい音。最新世代と比べるとアンプの奥行きは控えめだが、練習用・ヘッドホン用には十分。',
      features: ['最大5エフェクト同時', '30秒ルーパー', '68種類のリズム', '電池駆動OK', 'Guitar Labで追加エフェクト'],
      pros: ['とにかく安い', '電池で動き持ち運びやすい', 'ルーパー＋リズムで練習が捗る'],
      cons: ['エクスプレッションペダルなし', 'USBオーディオ非対応', 'アンプモデルが旧世代'],
      patches_: [P('クランチ・リフ', 'riff', ['comp'], ['amp_crunch', { gain: .55 }], ['room', { mix: .2 }]),
        P('クリーン・コーラス', 'clean', ['comp'], ['amp_clean'], ['chorus'], ['ddelay', { mix: .25 }]),
        P('リード', 'lead', ['od', { drive: .4 }], ['amp_lead'], ['adelay'], ['hall', { mix: .25 }])]
    },
    {
      id: 'g1xfour', name: 'G1X FOUR', group: 'guitar', year: 2019, jpy: 13660, est: false, priceSrc: 'サウンドハウス掲載例', usd: null,
      fx: '70種類以上', fxN: 70, amps: '13', ampsN: 13, simul: 5, patches: '50（ユーザー）', looper: 30, rhythm: 68,
      exp: true, display: 'LCD', usbAudio: false, ir: false, fxloop: false, bt: false, battery: true,
      power: '単3×4／ACアダプター／USBバスパワー', weight: null, tier: 'classic', shape: 'g1', color: '#2a2c2f', trim: '#e5322d', fs: 2,
      lib: L.gBasic.concat(['vol']),
      tone: 'G1 FOURと同じ音の傾向に、ペダルで操作するワウ・ボリューム・ピッチ系が加わる。',
      features: ['エクスプレッションペダル内蔵', '最大5エフェクト同時', '30秒ルーパー', '68種類のリズム'],
      pros: ['1万円台前半でワウペダルまで付く', '電池駆動OK'],
      cons: ['USBオーディオ非対応', 'ペダル分だけ大きく重い'],
      patches_: [P('ワウ・リード', 'lead', ['wah', { pos: .6 }], ['od'], ['amp_lead'], ['adelay']),
        P('クランチ・リフ', 'riff', ['comp'], ['amp_crunch', { gain: .55 }], ['room', { mix: .2 }])]
    },
    {
      id: 'g2four', name: 'G2 FOUR', group: 'guitar', year: 2023, jpy: 17000, est: true, priceSrc: 'G2X FOURの実売とメーカー表示差額からの目安', usd: 199,
      fx: '100種類以上（発売時79＋追加）', fxN: 100, amps: '22（Multi-Layer IR）', ampsN: 22, simul: 7, patches: '300（プリセット込み）', looper: 80, rhythm: 68,
      exp: false, display: 'LCD', usbAudio: true, ir: false, fxloop: false, bt: false, battery: false,
      power: 'ACアダプター／USBバスパワー', weight: 707, tier: 'mlir', shape: 'g2', color: '#1f2124', trim: '#e5322d', fs: 3,
      lib: L.gPlus,
      tone: 'Multi-Layer IRでピッキングの強弱に応じて鳴りが変わる。G1 FOURから一段リアルになったアンプ感。',
      features: ['Multi-Layer IRアンプ22種', '最大7エフェクト同時', '80秒ルーパー', 'USBオーディオ（2in/2out）', 'Handy Guitar Labアプリ'],
      pros: ['2万円以下で最新世代のアンプ', '宅録にそのまま使える'],
      cons: ['電池駆動不可', 'ペダルは外付け'],
      unsure: ['jpy'],
      patches_: [P('ハイゲイン（MLIR）', 'riff', ['boost', { drive: .2 }], ['amp_metal'], ['room', { mix: .2 }]),
        P('空間系クリーン', 'clean', ['amp_clean'], ['ensemble'], ['pingpong'], ['plate']),
        P('ファンク・カッティング', 'lead', ['comp'], ['autowah'], ['amp_clean'])]
    },
    {
      id: 'g2xfour', name: 'G2X FOUR', group: 'guitar', year: 2023, jpy: 20000, est: false, priceSrc: 'サウンドハウス掲載例', usd: 229,
      fx: '100種類以上', fxN: 100, amps: '22（Multi-Layer IR）', ampsN: 22, simul: 7, patches: '300（プリセット込み）', looper: 80, rhythm: 68,
      exp: true, display: 'LCD', usbAudio: true, ir: false, fxloop: false, bt: false, battery: false,
      power: 'ACアダプター／USBバスパワー', weight: null, tier: 'mlir', shape: 'g2', color: '#1f2124', trim: '#e5322d', fs: 3,
      lib: L.gPlus.concat(['vol']),
      tone: 'G2 FOURの音にエクスプレッションペダルを追加。ワウやボリューム奏法まで1台で完結。',
      features: ['エクスプレッションペダル内蔵', 'Multi-Layer IRアンプ22種', '最大7エフェクト同時', '80秒ルーパー', 'USBオーディオ'],
      pros: ['2万円前後で必要な機能がほぼ揃う'],
      cons: ['電池駆動不可'],
      patches_: [P('ワウ・ソロ', 'lead', ['wah', { pos: .55 }], ['bluesd'], ['amp_lead'], ['moddelay'], ['hall', { mix: .25 }]),
        P('ハイゲイン（MLIR）', 'riff', ['boost', { drive: .2 }], ['amp_metal'], ['room', { mix: .2 }])]
    },
    {
      id: 'g6', name: 'G6', group: 'guitar', year: 2021, jpy: 36300, est: true, priceSrc: '海外向け販売価格（税抜32,960円）からの目安', usd: 349.99,
      fx: '100種類以上', fxN: 100, amps: '22＋キャビIR 70', ampsN: 22, simul: 9, patches: '240', looper: 45, rhythm: 68,
      exp: true, display: '4.3インチ カラータッチスクリーン', usbAudio: true, ir: true, fxloop: true, bt: 'オプション（BTA-1）', battery: false,
      power: 'ACアダプター', weight: null, tier: 'flagship', shape: 'g6', color: '#202225', trim: '#e5322d', fs: 6,
      lib: L.gPlus.concat(['vol']),
      tone: 'フラッグシップG11と同等の処理技術。キャビネットIR 70種＋ユーザーIR 100枠で、IRを替えて音作りを詰められる。',
      features: ['4.3インチ タッチスクリーン', 'ユーザーIR 100枠', 'センド／リターン', 'USBオーディオ（2in/2out）', '45秒ルーパー', 'エクスプレッションペダル内蔵'],
      pros: ['G11譲りの音を半額程度で', 'タッチ操作で音作りが速い', 'IR読込・FXループ対応'],
      cons: ['電池駆動不可', 'ルーパーはG11より短い'],
      unsure: ['jpy', 'simul'],
      patches_: [P('モダン・リード', 'lead', ['comp'], ['od', { drive: .35 }], ['amp_lead'], ['moddelay'], ['hall']),
        P('アンビエント', 'clean', ['amp_clean'], ['shimmer'], ['tape', { mix: .3 }]),
        P('ハイゲイン', 'riff', ['boost'], ['amp_metal'], ['room', { mix: .2 }])]
    },
    {
      id: 'g11', name: 'G11', group: 'guitar', year: 2020, jpy: 74800, est: false, priceSrc: 'サウンドハウス掲載例（発売時期）', usd: 799.99,
      fx: '100種類以上', fxN: 100, amps: '22＋IR 70', ampsN: 22, simul: 10, simulNote: 'アンプ＋9', patches: '240', looper: 300, rhythm: 68,
      exp: true, display: '5インチ カラータッチスクリーン', usbAudio: true, ir: true, fxloop: '2系統', bt: 'Bluetooth対応', battery: false, midi: true,
      power: 'ACアダプター', weight: null, tier: 'flagship', shape: 'g11', color: '#18191b', trim: '#c9ccd1', fs: 5,
      lib: L.gPlus.concat(['vol']),
      tone: 'ZOOMギター用のフラッグシップ。アンプ＋9エフェクト同時、ユーザーIR、2系統FXループでライブの中核にできる。',
      features: ['5インチ タッチスクリーン', 'アンプ＋9エフェクト同時', '5分ステレオルーパー', 'センド／リターン×2', 'MIDI IN/OUT', 'ユーザーIR読込'],
      pros: ['機能は全部入り', 'ライブ・宅録どちらにも', '外部ペダルとの連携が強い'],
      cons: ['価格が高い', '大きく重い'],
      patches_: [P('フラッグシップ・クランチ', 'riff', ['comp'], ['bluesd'], ['amp_crunch'], ['tape', { mix: .25 }], ['plate', { mix: .25 }]),
        P('シマー・パッド', 'clean', ['optcomp'], ['amp_clean'], ['chorus'], ['shimmer']),
        P('メタル', 'riff', ['boost', { drive: .25 }], ['amp_metal', { gain: .9 }], ['room', { mix: .15 }])]
    },
    {
      id: 'neurig', name: 'NEURIG', group: 'guitar', year: 2026, jpy: 47800, est: false, priceSrc: 'ZOOM STORE価格（オープン価格）', usd: 299.99,
      fx: '139種類', fxN: 139, amps: '22＋DNAモデル', ampsN: 22, simul: 14, patches: null, looper: null, rhythm: null,
      exp: false, display: '2インチ デュアル・タッチスクリーン', usbAudio: null, ir: true, fxloop: null, bt: null, battery: true,
      power: '内蔵リチウムイオン電池（約4.5時間）', weight: 850, size: '236.4×120.6×54.2mm', tier: 'dna', shape: 'neurig', color: '#b8bcc2', trim: '#1f2124', fs: 3,
      lib: L.gPlus,
      tone: 'DNA Engineによるニューラル・モデリング。つまみの動きまで追従し、NAM（A2 Lite）キャプチャにも対応。キャプチャ機能は12月以降のアップデートで追加予定。',
      features: ['DNA Engine（ニューラル）', 'NAM A2 Lite対応', '最大14エフェクト同時', '内蔵バッテリー', 'ダイキャストアルミ筐体', 'AI音源分離（アプリ連携）'],
      pros: ['最新世代の音', 'コンパクトで電源いらず', '同時使用数が多い'],
      cons: ['発売直後で情報が少ない', '一部機能は後日アップデート'],
      unsure: ['patches', 'looper', 'usbAudio'],
      patches_: [P('DNAクランチ', 'riff', ['amp_crunch', { gain: .6 }], ['room', { mix: .2 }]),
        P('DNAハイゲイン', 'riff', ['boost', { drive: .2 }], ['amp_metal'], ['room', { mix: .15 }]),
        P('ドライブ×DNA', 'lead', ['transod'], ['amp_lead'], ['adelay'], ['hall', { mix: .25 }])]
    },
    {
      id: 'b1four', name: 'B1 FOUR', group: 'bass', year: 2019, jpy: 12100, est: true, priceSrc: '米国実売（$99.99）とG1 FOURの価格からの目安', usd: 99.99,
      fx: '60種類以上', fxN: 60, amps: '9', ampsN: 9, simul: 5, patches: '50', looper: 30, rhythm: 68,
      exp: false, display: 'LCD', usbAudio: false, ir: false, fxloop: false, bt: false, battery: true,
      power: '単3×4／ACアダプター／USBバスパワー', weight: null, tier: 'classic', shape: 'g1', color: '#24272b', trim: '#2f80ed', fs: 2,
      lib: L.bass,
      tone: 'ベース用の入門マルチ。コンプ・オートワウ・オクターバーなど定番ベースエフェクトが一通り入る。',
      features: ['ベースアンプ9種', '最大5エフェクト同時', 'ルーパー', 'リズム', '電池駆動OK'],
      pros: ['安い', '練習用にちょうどいい'], cons: ['USBオーディオ非対応'],
      unsure: ['jpy', 'looper', 'rhythm', 'patches'],
      patches_: [P('ベーシック', 'bass', ['comp'], ['bass_amp'], ['eq']), P('ファンク', 'bass', ['comp'], ['autowah'], ['bass_amp'])]
    },
    {
      id: 'b1xfour', name: 'B1X FOUR', group: 'bass', year: 2019, jpy: 14300, est: true, priceSrc: '米国実売（$119.99）とG1X FOURの価格からの目安', usd: 119.99,
      fx: '70種類以上', fxN: 70, amps: '9', ampsN: 9, simul: 5, patches: '50', looper: 30, rhythm: 68,
      exp: true, display: 'LCD', usbAudio: false, ir: false, fxloop: false, bt: false, battery: true,
      power: '単3×4／ACアダプター／USBバスパワー', weight: null, tier: 'classic', shape: 'g1', color: '#24272b', trim: '#2f80ed', fs: 2,
      lib: L.bass.concat(['vol']),
      tone: 'B1 FOURにエクスプレッションペダルを追加。ワウベースやボリューム奏法に。',
      features: ['エクスプレッションペダル内蔵', 'ベースアンプ9種', 'ルーパー', 'リズム'],
      pros: ['ペダル付きでも1万円台'], cons: ['USBオーディオ非対応'],
      unsure: ['jpy', 'looper', 'rhythm', 'patches'],
      patches_: [P('ワウ・ベース', 'bass', ['wah', { pos: .5 }], ['bass_amp']), P('ベーシック', 'bass', ['comp'], ['bass_amp'], ['eq'])]
    },
    {
      id: 'b2four', name: 'B2 FOUR', group: 'bass', year: 2023, jpy: 25000, est: true, priceSrc: '米国発売価格（$249）からの目安', usd: 249,
      fx: '104種類', fxN: 104, amps: 'アンプ11＋プリアンプ11＋DI 6', ampsN: 28, simul: 5, patches: '300', looper: 60, rhythm: 68,
      exp: false, display: 'LCD', usbAudio: true, ir: false, fxloop: false, bt: false, battery: false,
      power: 'ACアダプター／USBバスパワー', weight: null, tier: 'mlir', shape: 'g2', color: '#1f2124', trim: '#2f80ed', fs: 3,
      lib: L.bass,
      tone: 'Multi-Layer IR世代のベース用。真空管3種＋トランジスタ3種のDIモデルで、ライン録りの音作りが得意。',
      features: ['DIモデル6種', 'Multi-Layer IR', '60秒ルーパー', '68種類のリズム', 'USBオーディオ（2in/2out）'],
      pros: ['プリアンプとDIの選択肢が多い', '宅録に強い'], cons: ['電池駆動不可'],
      unsure: ['jpy'],
      patches_: [P('プリアンプ＋DI', 'bass', ['comp'], ['bass_pre'], ['eq']), P('オクターブ・ベース', 'bass', ['octdown'], ['bass_amp']), P('ドライブ・ベース', 'bass', ['bassod'], ['bass_amp'])]
    },
    {
      id: 'b6', name: 'B6', group: 'bass', year: 2021, jpy: 62000, est: false, priceSrc: '国内通販掲載例', usd: 549.99,
      fx: '100種類以上', fxN: 100, amps: 'アンプ13＋キャビ12＋DI 4', ampsN: 29, simul: null, patches: '240', looper: true, rhythm: null,
      exp: true, display: '4.3インチ カラータッチスクリーン', usbAudio: true, ir: true, fxloop: true, bt: null, battery: false,
      power: 'ACアダプター', weight: null, tier: 'flagship', shape: 'g6', color: '#1c1e21', trim: '#2f80ed', fs: 6,
      lib: L.bass.concat(['vol']),
      tone: 'ベース用フラッグシップ。真空管2種・ソリッドステート2種のDIモデルとIR読込で、ライブのライン出力をそのまま作り込める。',
      features: ['DIモデル4種', 'ユーザーIR読込', 'センド／リターン', 'USBオーディオ（2in/2out）', 'エクスプレッションペダル内蔵', 'ルーパー'],
      pros: ['ベース用で機能最多', 'タッチ操作'], cons: ['価格が高い', '大きい'],
      unsure: ['simul'],
      patches_: [P('DIクリーン', 'bass', ['comp'], ['bass_di']), P('グロウル', 'bass', ['bassod'], ['bass_amp'], ['eq']), P('シンセ風', 'bass', ['octdown'], ['autowah'], ['chorus'])]
    },
    {
      id: 'a1four', name: 'A1 FOUR', group: 'aco', year: 2020, jpy: 15000, est: true, priceSrc: '米国実売（$129.99）からの目安', usd: 129.99,
      fx: '80種類以上', fxN: 80, amps: 'プリアンプ＋楽器モデリング', ampsN: 3, simul: 5, patches: '50', looper: 30, rhythm: null,
      exp: false, display: 'LCD', usbAudio: false, ir: false, fxloop: false, bt: false, battery: true,
      power: '単3×4／ACアダプター／USBバスパワー', weight: null, tier: 'classic', shape: 'g1', color: '#3b2b1e', trim: '#d8a25e', fs: 2,
      lib: L.aco,
      tone: 'アコギだけでなくサックス・トランペット・バイオリン等にも対応。ピエゾ臭さを抑えて生音らしさを足す方向。',
      features: ['アコースティック楽器用', '楽器モデリング', '最大5エフェクト同時', '30秒ルーパー', '電池駆動OK'],
      pros: ['弾き語りの足元にちょうどいい', '管楽器にも使える'], cons: ['USBオーディオ非対応'],
      unsure: ['jpy'],
      patches_: [P('ナチュラル', 'strum', ['aco_pre'], ['body'], ['comp'], ['room', { mix: .25 }]),
        P('アンビエント', 'strum', ['aco_pre'], ['chorus', { mix: .35 }], ['ddelay', { mix: .25 }], ['hall'])]
    },
    {
      id: 'a1xfour', name: 'A1X FOUR', group: 'aco', year: 2020, jpy: 17500, est: true, priceSrc: '米国実売（$149.99）からの目安', usd: 149.99,
      fx: '90種類以上', fxN: 90, amps: 'プリアンプ＋楽器モデリング', ampsN: 3, simul: 5, patches: '50', looper: 30, rhythm: null,
      exp: true, display: 'LCD', usbAudio: false, ir: false, fxloop: false, bt: false, battery: true,
      power: '単3×4／ACアダプター／USBバスパワー', weight: null, tier: 'classic', shape: 'g1', color: '#3b2b1e', trim: '#d8a25e', fs: 2,
      lib: L.aco.concat(['vol']),
      tone: 'A1 FOURにエクスプレッションペダルを追加。ボリューム奏法やピッチ系をペダルで操作できる。',
      features: ['エクスプレッションペダル内蔵', 'アコースティック楽器用', '30秒ルーパー'],
      pros: ['ペダル操作の表現が増える'], cons: ['USBオーディオ非対応'],
      unsure: ['jpy'],
      patches_: [P('ナチュラル', 'strum', ['aco_pre'], ['body'], ['comp'], ['room', { mix: .25 }]),
        P('スウェル', 'strum', ['vol', { pos: .7 }], ['aco_pre'], ['hall', { mix: .45 }])]
    },
    {
      id: 'ms50gp', name: 'MS-50G+', group: 'ms', year: 2023, jpy: 15800, est: false, priceSrc: 'サウンドハウス掲載例', usd: 109.99,
      fx: '102種類', fxN: 102, amps: 'プリアンプ（Multi-Layer IR）', ampsN: 8, simul: 6, patches: '100', looper: null, rhythm: null,
      exp: false, display: 'カラーLCD（カテゴリ別に色分け）', usbAudio: false, ir: false, fxloop: false, bt: false, battery: true,
      power: '単3×2（約7時間）／ACアダプター／USB-C', weight: 353, tier: 'mlir', shape: 'ms', color: '#8e9298', trim: '#f2f2f2', fs: 1,
      lib: L.gPlus,
      tone: 'コンパクト1台に102種類。歪みから空間系まで「何でも屋」で、ボードの隙間を埋める用途に強い。',
      features: ['102種類のエフェクト', '最大6エフェクト同時', 'ステレオ出力', 'カラー表示', '電池駆動OK'],
      pros: ['コンパクトなのに何でもできる', '電池で動く'], cons: ['ルーパー・リズムなし', 'フットスイッチ1つで操作に慣れが必要'],
      patches_: [P('クランチ＋空間', 'riff', ['comp'], ['amp_crunch'], ['ddelay', { mix: .25 }], ['room', { mix: .2 }]),
        P('ファズ・トレモロ', 'lead', ['fuzz'], ['tremolo'], ['spring']),
        P('フェイザー・リード', 'lead', ['od'], ['phaser'], ['amp_lead'])]
    },
    {
      id: 'ms60bp', name: 'MS-60B+', group: 'ms', year: 2023, jpy: 17900, est: false, priceSrc: 'サウンドハウス掲載例', usd: 142,
      fx: '75種類', fxN: 75, amps: 'アンプ11・プリアンプ11', ampsN: 22, simul: 6, patches: '100', looper: null, rhythm: null,
      exp: false, display: 'カラーLCD', usbAudio: false, ir: false, fxloop: false, bt: false, battery: true,
      power: '単3×2／ACアダプター／USB-C', weight: null, tier: 'mlir', shape: 'ms', color: '#b3262d', trim: '#f2f2f2', fs: 1,
      lib: L.bass,
      tone: 'ベース用のMultiStomp。Multi-Layer IRのアンプとプリアンプで、コンパクトなのに音作りの幅が広い。',
      features: ['ベース用75種類', '最大6エフェクト同時', 'プリセット85種'],
      pros: ['ベースボードに1台で何役も'], cons: ['ルーパーなし'],
      patches_: [P('クラシック', 'bass', ['comp'], ['bass_amp']), P('エンベロープフィルター', 'bass', ['autowah'], ['bass_pre']), P('ファズベース', 'bass', ['fuzz'], ['bass_amp'])]
    },
    {
      id: 'ms70cdrp', name: 'MS-70CDR+', group: 'ms', year: 2023, jpy: 13500, est: false, priceSrc: 'サウンドハウス掲載例（2025年）', usd: 149,
      fx: '149種類', fxN: 149, amps: 'なし', ampsN: 0, simul: 6, patches: '100', looper: null, rhythm: null,
      exp: false, display: 'カラーLCD', usbAudio: false, ir: false, fxloop: false, bt: false, battery: true,
      power: '単3×2／ACアダプター／USB-C', weight: null, tier: 'none', shape: 'ms', color: '#2458a6', trim: '#f2f2f2', fs: 1,
      lib: L.ms70,
      tone: '空間系特化。コーラス43・ディレイ29・リバーブ33・ダイナミクス/フィルター44の149種類。ステレオ入出力。',
      features: ['空間系149種類', '最大6エフェクト同時', 'ステレオ入出力'],
      pros: ['空間系の量が圧倒的', '安い'], cons: ['歪み・アンプは入っていない'],
      patches_: [P('CDR定番', 'clean', ['chorus'], ['ddelay'], ['hall']),
        P('フランジャー＋プレート', 'lead', ['flanger'], ['plate']),
        P('シマー', 'clean', ['shimmer']),
        P('ピンポン', 'lead', ['pingpong'], ['room'])]
    },
    {
      id: 'ms80irp', name: 'MS-80IR+', group: 'ms', year: 2024, jpy: 16800, est: false, priceSrc: 'サウンドハウス掲載例（〜19,900円）', usd: 149.99,
      fx: 'アンプ23＋スタジオサウンド5＋エフェクト12', fxN: 40, amps: '23（Multi-Layer IR）', ampsN: 23, simul: 3, simulNote: 'アンプ＋アンビエンス＋エフェクト', patches: '80', looper: null, rhythm: null,
      exp: false, display: 'カラーLCD', usbAudio: false, ir: true, fxloop: false, bt: false, battery: true,
      power: '単3／ACアダプター／USBバスパワー', weight: null, tier: 'mlir', shape: 'ms', color: '#3a3d42', trim: '#e5322d', fs: 1,
      lib: L.ms80,
      tone: 'アンプ＆キャビ・シミュレーター。名機16種＋オリジナル7種のアンプを、コンパクトサイズでライン出力できる。',
      features: ['アンプ23種（Multi-Layer IR）', '外部IR読込', 'スタジオサウンド（空間）5種', 'ステレオ入出力', 'USB-C MIDI'],
      pros: ['アンプ無しでもライン直で鳴らせる', '歪みペダルとの組み合わせ向き'], cons: ['エフェクトは最小限'],
      unsure: ['patches'],
      patches_: [P('USクリーン', 'clean', ['amp_clean'], ['plate', { mix: .25 }]),
        P('UKクランチ', 'riff', ['amp_crunch'], ['room', { mix: .2 }]),
        P('ハイゲイン', 'riff', ['amp_metal'], ['room', { mix: .15 }])]
    },
    {
      id: 'ms90lpp', name: 'MS-90LP+', group: 'ms', year: 2024, jpy: 19900, est: false, priceSrc: '島村楽器 販売価格', usd: 149.99,
      fx: 'ループFX 8種', fxN: 8, amps: 'なし', ampsN: 0, simul: 1, patches: 'ループ100個', looper: 5400, rhythm: 68,
      exp: false, display: 'カラーLCD', usbAudio: false, ir: false, fxloop: false, bt: false, battery: true,
      power: '単3／ACアダプター／USBバスパワー', weight: null, tier: 'none', shape: 'lp', color: '#2f7d4f', trim: '#f2f2f2', fs: 5,
      lib: L.ms90,
      tone: 'ルーパー専用機。1ループ最大90分・合計約13時間、32bitフロート録音。フットスイッチ5つで操作。',
      features: ['1ループ最大90分', '合計約13時間・100ループ保存', '32bitフロート', 'ループFX 8種', 'リズム68種', 'フットスイッチ5つ'],
      pros: ['ルーパーとして容量が桁違い', 'リズムと同期できる'], cons: ['音作り用エフェクトはほぼない'],
      patches_: [P('ルーパー練習', 'clean', ['room', { mix: .2 }])]
    },
    {
      id: 'ms200dp', name: 'MS-200D+', group: 'ms', year: 2024, jpy: 13900, est: false, priceSrc: '価格比較サイト最安（2026年11月）', usd: 69.99,
      fx: '200種類の歪み', fxN: 200, amps: 'なし', ampsN: 0, simul: 2, simulNote: '直列／並列', patches: null, looper: null, rhythm: null,
      exp: false, display: 'カラーLCD', usbAudio: false, ir: false, fxloop: false, bt: false, battery: true,
      power: '単3×2／ACアダプター／USB-C', weight: null, tier: 'none', shape: 'ms', color: '#c4561f', trim: '#1f2124', fs: 1,
      lib: L.ms200,
      tone: '歪み専用。オリジナル164種＋名機系36種の計200種。2つを直列・並列で組み合わせられる。',
      features: ['歪み200種類', '2エフェクトを直列／並列', 'コンパクト'],
      pros: ['歪みの選択肢が最多', '安い'], cons: ['歪み以外は入っていない', '同時は2つまで'],
      unsure: ['patches'],
      patches_: [P('ミッドブーストOD', 'riff', ['od']), P('ハイゲイン', 'riff', ['hidist']), P('ファズ', 'lead', ['fuzz']), P('OD→ディスト', 'riff', ['transod'], ['dist'])]
    }
  ];
  E.MODELS.forEach(m => { m.presets = m.patches_; delete m.patches_; m.kind = 'multi'; m.brand = 'ZOOM'; m.fxs = m.fx; });
  E.byId = id => E.MODELS.find(m => m.id === id);

  // 機種がカバーする機能（カテゴリ＋機能）
  E.caps = function (m) {
    const c = {};
    if (m.kind === 'compact') {
      m.lib.forEach(id => { const k = E.FX[id].cat; if (k !== 'util') c[k] = true; });
      if (m.lib.some(id => E.FX[id].engine === 'comp')) c.comp = true;
      if (m.tuner) c.tuner = true;
      if (m.looper) c.looper = true;
      if (m.rhythm) c.rhythm = true;
      if (m.exp) c.exp = true;
      if (m.group === 'c_bass') c.bass = true;
      if (m.lib.indexOf('acosim') >= 0) c.aco = true;
      return c;
    }
    m.lib.forEach(id => { c[E.FX[id].cat] = true; });
    if (m.lib.indexOf('comp') >= 0) c.comp = true;
    if (m.looper) c.looper = true;
    if (m.rhythm) c.rhythm = true;
    if (m.usbAudio) c.usbAudio = true;
    if (m.exp) c.exp = true;
    if (m.ir) c.ir = true;
    c.tuner = true;
    c[m.group] = true;
    if (m.lib.indexOf('bass_amp') >= 0) c.bass = true;
    return c;
  };

  E.CAP_LABEL = {
    drive: '歪み', amp: 'アンプ', dyn: 'ダイナミクス', filter: 'フィルター／ワウ', mod: 'モジュレーション', pitch: 'ピッチ',
    delay: 'ディレイ', reverb: 'リバーブ', aco: 'アコギ向け', looper: 'ルーパー', rhythm: 'リズム', usbAudio: 'USBオーディオ',
    exp: 'エクスプレッション', ir: 'IR読込', tuner: 'チューナー', bass: 'ベース用機種', comp: 'コンプ', msOnly: 'MultiStompのみ',
    compactOnly: 'コンパクトだけ', wazaOnly: 'BOSSはWaza Craftだけ', drive2: '歪みペダル2台以上', util: 'ユーティリティ'
  };

  E.PHRASES = {
    riff: { name: 'パワーコード・リフ', instr: 'electric', bpm: 112 },
    clean: { name: 'クリーン・アルペジオ', instr: 'electric', bpm: 92 },
    lead: { name: '単音リード', instr: 'electric', bpm: 100 },
    single: { name: 'コード1発（余韻確認）', instr: 'electric', bpm: 90 },
    strum: { name: 'コード・ストローク', instr: 'acoustic', bpm: 100 },
    bass: { name: 'ベースライン', instr: 'bass', bpm: 104 }
  };

  E.MISSIONS = [
    { id: 'c1', name: 'コンパクト3点セット', budget: 40000, need: ['compactOnly', 'tuner', 'drive', 'delay'], text: 'コンパクトだけで4万円以内。チューナー・歪み・ディレイを揃えよう' },
    { id: 'c2', name: '王道ボード', budget: 110000, need: ['compactOnly', 'tuner', 'comp', 'drive2', 'mod', 'delay', 'reverb'], text: 'コンパクトだけで11万円以内。チューナー→コンプ→歪み2台→揺れ系→ディレイ→リバーブ' },
    { id: 'c3', name: '歪み2段積み', budget: 30000, need: ['compactOnly', 'drive2'], text: '3万円以内で歪みペダルを2台。ブースター＋メインの組み合わせを試そう' },
    { id: 'c4', name: '技（Waza）で固める', budget: 120000, need: ['wazaOnly', 'tuner', 'drive', 'mod', 'delay'], text: 'BOSSはWaza Craftだけで、チューナー・歪み・揺れ系・ディレイを12万円以内に' },
    { id: 'c5', name: 'ベースのコンパクト・ボード', budget: 70000, need: ['compactOnly', 'bass', 'tuner', 'comp', 'drive'], text: 'コンパクトだけで7万円以内。ベース用にチューナー・コンプ・歪みを' },
    { id: 'm1', name: 'はじめての足元', budget: 20000, need: ['drive', 'delay', 'reverb', 'tuner'], text: '2万円以内で、歪み・ディレイ・リバーブ・チューナーを揃えよう' },
    { id: 'm2', name: '練習の鬼', budget: 25000, need: ['amp', 'looper', 'rhythm'], text: '2.5万円以内で、アンプ・ルーパー・リズムを揃えて一人練習' },
    { id: 'm3', name: '宅録スターター', budget: 40000, need: ['amp', 'usbAudio', 'delay', 'reverb', 'rhythm'], text: '4万円以内で、PCに直接録音できる環境を作ろう' },
    { id: 'm4', name: 'ベーシストの相棒', budget: 30000, need: ['bass', 'comp', 'drive', 'filter'], text: '3万円以内で、ベース用にコンプ・歪み・フィルターを' },
    { id: 'm5', name: 'MultiStompだけで全部入り', budget: 80000, need: ['msOnly', 'drive', 'amp', 'mod', 'delay', 'reverb', 'looper'], text: 'MultiStompシリーズだけで、ルーパーまで含む全部入りボード' },
    { id: 'm6', name: '弾き語りライブ', budget: 25000, need: ['aco', 'comp', 'reverb', 'looper'], text: '2.5万円以内で、アコギ弾き語り用の足元を' }
  ];

  E.EXAMPLE_BOARDS = [
    { name: '王道コンパクトボード', pedals: [{ m: 'tu3' }, { m: 'cs3' }, { m: 'sd1' }, { m: 'bd2' }, { m: 'ch1' }, { m: 'dd8' }, { m: 'rv6' }] },
    { name: 'Waza Craftボード', pedals: [{ m: 'tu3w' }, { m: 'sd1w', p: 1 }, { m: 'bd2w', p: 1 }, { m: 'ce2w' }, { m: 'dm2w' }] },
    { name: '名機の歪み4台', pedals: [{ m: 'ts9' }, { m: 'rat2' }, { m: 'bigmuff' }, { m: 'ds1' }] },
    { name: 'MXR×tc electronic', pedals: [{ m: 'polytune3' }, { m: 'dynacomp' }, { m: 'distplus' }, { m: 'phase90' }, { m: 'carboncopy' }, { m: 'hof2' }] },
    { name: 'ベース・コンパクト', pedals: [{ m: 'tu3' }, { m: 'bc1x' }, { m: 'bb1x' }, { m: 'ceb3' }, { m: 'geb7' }] },
    { name: 'コンパクト＋MultiStomp', pedals: [{ m: 'tu3' }, { m: 'bd2' }, { m: 'ms70cdrp' }, { m: 'rc1' }] },
    { name: 'はじめての1台', pedals: [{ m: 'g1xfour', p: 0 }] },
    { name: 'MultiStompフルコンボ', pedals: [{ m: 'ms200dp', p: 0 }, { m: 'ms80irp', p: 1 }, { m: 'ms50gp', p: 0 }, { m: 'ms70cdrp', p: 0 }, { m: 'ms90lpp', p: 0 }] },
    { name: '歪み＋空間の2台', pedals: [{ m: 'ms200dp', p: 1 }, { m: 'ms70cdrp', p: 0 }] },
    { name: 'ベース・ボード', pedals: [{ m: 'b1four', p: 1 }, { m: 'ms60bp', p: 0 }] }
  ];

  E.SOURCES = [
    ['ZOOM 公式（マルチエフェクター製品一覧）', 'https://zoomcorp.com/ja/jp/multi-effects/'],
    ['ZOOM NEURIG 価格・発売（hashout）', 'https://hashout.jp/gadget/12358/'],
    ['島村楽器 NEURIG 実機レビュー', 'https://www.shimamura.co.jp/update/amp-effector/2026/10/85767/'],
    ['島村楽器 MS-80IR+ 紹介', 'https://www.shimamura.co.jp/update/?p=1081'],
    ['島村楽器 MS-90LP+ 発売告知', 'https://www.shimamura.co.jp/update/?p=917'],
    ['サウンドハウス G1 FOUR', 'https://www.soundhouse.co.jp/products/detail/item/260949/'],
    ['サウンドハウス G1X FOUR', 'https://www.soundhouse.co.jp/products/detail/item/260950/'],
    ['pricey MS-200D+ 価格比較', 'https://www.pricey.jp/web/products/11620286'],
    ['Guitar World — G2 FOUR / G2X FOUR', 'https://www.guitarworld.com/news/zoom-g2-four-g2x-four'],
    ['Guitar World — B2 FOUR', 'https://guitarworld.com/news/zoom-b2-four-multi-effects'],
    ['Guitar World — G11 レビュー', 'https://www.guitarworld.com/reviews/zoom-g11-review'],
    ['Sweetwater — G6', 'https://www.sweetwater.com/store/detail/G6--zoom-g6-multi-effects-processor'],
    ['MusicRadar — MS-200D+ レビュー', 'https://musicradar.com/guitars/guitar-pedals/zoom-ms200d-plus-multistomp-review'],
    ['MusicRadar — MS-90LP+', 'https://www.musicradar.com/guitars/the-first-looper-pedal-with-dual-ad-converters-and-32-bit-float-technology-create-90-minute-loops-add-effects-rhythm-patterns-and-layer-em-up-with-zooms-next-gen-ms-90lp-multistomp'],
    ['Long & McQuade — A1X FOUR', 'https://www.long-mcquade.com/170040/Guitars/Guitar-Effects/Zoom/A1X-Four-Multi-Effects-Processor-for-Acoustic-Instruments.htm']
  ];
})(window.EFL);
