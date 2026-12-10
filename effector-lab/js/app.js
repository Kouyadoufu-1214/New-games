/* エフェクター・ラボ — 画面 */
(function () {
  'use strict';
  const E = window.EFL, A = E.audio;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const yen = n => '¥' + Math.round(n).toLocaleString('ja-JP');
  const clone = o => JSON.parse(JSON.stringify(o));
  const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const loopSec = m => (m.looper === true ? 60 : (m.looper || 0));
  const fmtLoop = v => (v == null || v === false ? 'なし' : v === true ? 'あり' : v >= 120 && v % 60 === 0 ? v / 60 + '分' : v + '秒');
  const yn = v => (v === true ? 'あり' : v === false ? 'なし' : v == null ? '—' : v);
  const TIER_RANK = { none: 0, classic: 1, mlir: 2, flagship: 3, dna: 4 };
  const SHAPE_W = { ms: 96, lp: 180, g1: 150, g2: 190, g6: 318, g11: 384, neurig: 206 };
  const pedalW = m => SHAPE_W[m.shape] + (m.exp && (m.shape === 'g1' || m.shape === 'g2') ? 56 : 0);
  const instrOf = m => (m.group === 'bass' || m.id === 'ms60bp' ? 'bass' : m.group === 'aco' ? 'acoustic' : 'electric');

  /* ---------- 状態と保存 ---------- */
  const KEY = 'efl.v1';
  const S = { board: null, saved: [], cmp: ['g1four', 'g2four', 'ms50gp'], mission: null, best: { quiz: 0, hl: 0, missions: {} },
    sel: null, view: 'board', aud: null, undo: null, cat: 'all', sort: 'price', q: '', phrase: 'riff',
    quiz: null, hl: null };
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify({ board: S.board, saved: S.saved, cmp: S.cmp, mission: S.mission, best: S.best, phrase: S.phrase })); } catch (e) { /* 保存できない環境 */ }
  }
  function cleanBoard(b) {
    if (!b || !Array.isArray(b.pedals)) return null;
    b.pedals = b.pedals.filter(p => p && E.byId(p.model)).map(p => {
      p.uid = p.uid || uid(); p.on = p.on !== false; p.exp = typeof p.exp === 'number' ? p.exp : 0.5;
      p.blocks = (p.blocks || []).filter(x => x && E.FX[x.fx]).map(x => ({ fx: x.fx, on: x.on !== false, v: Object.assign({}, E.FX[x.fx].def, x.v || {}) }));
      return p;
    });
    b.name = String(b.name || 'マイボード').slice(0, 40);
    return b;
  }
  function newPedal(id, pi) {
    const m = E.byId(id), pr = m.presets[pi || 0] || m.presets[0];
    return { uid: uid(), model: id, on: true, exp: 0.5, preset: pr ? pr.name : '',
      blocks: pr ? pr.blocks.map(b => ({ fx: b.fx, on: true, v: Object.assign({}, E.FX[b.fx].def, b.v) })) : [] };
  }
  const exampleBoard = ex => ({ name: ex.name, pedals: ex.pedals.map(x => newPedal(x.m, x.p)) });
  function defaultBoard() {
    return { name: 'MultiStomp 3台（例）', pedals: [newPedal('ms200dp', 0), newPedal('ms80irp', 1), newPedal('ms70cdrp', 0)] };
  }
  function sync() { A.setBoard(S.board); store(); }

  /* ---------- ペダルの絵 ---------- */
  function pedalHTML(m, p, opt) {
    opt = opt || {};
    const blocks = p ? p.blocks.filter(b => b.on !== false) : (m.presets[0] ? m.presets[0].blocks : []);
    const max = m.shape === 'ms' ? 3 : m.shape === 'g1' ? 4 : 8;
    let scr = blocks.slice(0, max).map(b => { const c = E.CATS[E.FX[b.fx].cat]; return '<b style="--cc:' + c.color + '">' + c.short + '</b>'; }).join('');
    if (m.id === 'ms90lpp') scr = '<b style="--cc:#57d47c">LOOP</b>' + scr;
    if (!scr) scr = '<b style="--cc:#7c8">—</b>';
    const on = p ? p.on : true;
    const knobs = { ms: 4, lp: 3, g1: 4, g2: 5, g6: 6, g11: 8, neurig: 6 }[m.shape];
    const fs = Array.from({ length: m.fs }, () => (opt.static ? '<span class="fsw"></span>' : '<button class="fsw" type="button" data-act="fs" aria-label="' + esc(m.name) + ' オン／オフ"></button>')).join('');
    return '<div class="pd pd-' + m.shape + (m.exp ? ' has-exp' : '') + (on ? ' on' : '') + '" style="--c:' + m.color + ';--t:' + m.trim + (opt.zoom ? ';zoom:' + opt.zoom : '') + '">' +
      '<div class="pd-top"><div class="pd-screen' + (m.shape === 'neurig' ? ' dual' : '') + '">' + scr + '</div><span class="led"></span></div>' +
      '<div class="pd-knobs">' + '<i></i>'.repeat(knobs) + '</div>' +
      '<div class="pd-name">' + esc(m.name) + '</div><div class="pd-fs">' + fs + '</div>' +
      (m.exp ? '<div class="pd-exp"></div>' : '') + '</div>';
  }
  const CABLE = '<svg class="cable" viewBox="0 0 36 60" aria-hidden="true"><path d="M0 18 C 10 58, 26 58, 36 18"/><path d="M0 18 C 10 58, 26 58, 36 18"/></svg>';

  /* ---------- 再生バー ---------- */
  function fillPhrases() {
    const opts = Object.keys(E.PHRASES).map(k => '<option value="' + k + '">' + esc(E.PHRASES[k].name) + '</option>').join('');
    $('#phraseSel').innerHTML = opts;
    $('#cmpPhrase').innerHTML = '<option value="">各パッチのおすすめ</option>' + opts;
  }
  function setPhrase(k) {
    S.phrase = k; $('#phraseSel').value = k;
    $('#instrSel').value = E.PHRASES[k].instr;
  }
  function updateNow() {
    const playing = A.isPlaying();
    $('#playBtn').innerHTML = playing ? '<svg viewBox="0 0 14 14"><path d="M2 2h10v10H2z"/></svg><span>停止</span>' : '<svg viewBox="0 0 14 14"><path d="M2 1l11 6-11 6z"/></svg><span>再生</span>';
    let t = '';
    if (S.aud && S.aud.custom) t = '<b>' + esc(S.aud.custom) + '</b>の音を再生中 <button class="btn" type="button" data-act="back">ボードの音に戻す</button>';
    else if (S.aud) {
      const m = E.byId(S.aud.m), pr = m.presets[S.aud.p].name;
      t = '試奏中：<b>' + esc(m.name) + '</b>「' + esc(pr) + '」 <button class="btn" type="button" data-act="back">ボードの音に戻す</button>';
    } else if (playing) t = 'ボード「<b>' + esc(S.board.name) + '</b>」を鳴らしています';
    else if (A.inputOn()) t = '入力をモニター中';
    else t = 'スペースキーでも再生できます';
    $('#nowPlaying').innerHTML = t;
    $('#nowPlaying').classList.toggle('idle', !S.aud && !playing && !A.inputOn());
    $('#fab').innerHTML = playing ? '<svg viewBox="0 0 14 14"><path d="M2 2h10v10H2z"/></svg>' : '<svg viewBox="0 0 14 14"><path d="M2 1l11 6-11 6z"/></svg>';
    $('#fab').setAttribute('aria-label', playing ? '停止' : '再生');
  }
  function endAudition() { if (S.aud) { S.aud = null; A.endAudition(); } }
  function stopAll() { A.stop(); endAudition(); updateNow(); }
  function playBoard() {
    A.init(); endAudition(); A.setBoard(S.board);
    A.play($('#phraseSel').value, { instr: $('#instrSel').value, loop: true });
    updateNow();
  }
  function audition(id, pi, phrase) {
    A.init();
    const m = E.byId(id), pr = m.presets[pi];
    const ph = phrase || pr.phrase;
    const ins = instrOf(m) === 'electric' ? E.PHRASES[ph].instr : instrOf(m);
    S.aud = { m: id, p: pi };
    A.audition(pr.blocks, m.tier, ph, { instr: ins });
    $('#phraseSel').value = ph; $('#instrSel').value = ins;
    updateNow();
  }
  function bindTransport() {
    $('#playBtn').addEventListener('click', () => { if (A.isPlaying()) stopAll(); else playBoard(); });
    $('#fab').addEventListener('click', () => { if (A.isPlaying()) stopAll(); else if (S.aud && !S.aud.custom) audition(S.aud.m, S.aud.p); else playBoard(); });
    $('#phraseSel').addEventListener('change', e => { setPhrase(e.target.value); store(); if (A.isPlaying()) { if (S.aud && !S.aud.custom) audition(S.aud.m, S.aud.p, e.target.value); else playBoard(); } });
    $('#instrSel').addEventListener('change', e => { A.setInstr(e.target.value); if (A.isPlaying() && !S.aud) playBoard(); });
    $('#outSel').addEventListener('change', e => { A.init(); A.setOutMode(e.target.value); });
    $('#vol').addEventListener('input', e => { A.init(); A.setVolume(+e.target.value); });
    $('#bypassBtn').addEventListener('click', e => {
      A.init(); const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
      e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.classList.toggle('on', on);
      e.currentTarget.textContent = on ? '原音を再生中（押して戻す）' : '原音と比べる';
      A.setBypassAll(on);
    });
    $('#nowPlaying').addEventListener('click', e => { if (e.target.closest('[data-act=back]')) { const was = A.isPlaying(); endAudition(); if (was) playBoard(); else updateNow(); } });
    $('#micBtn').addEventListener('click', async () => {
      const msg = $('#inMsg');
      if (A.inputOn()) { A.stopInput(); $('#micBtn').textContent = 'ギター／マイク入力をオン'; $('#tuner').textContent = ''; msg.textContent = ''; updateNow(); return; }
      try {
        endAudition(); A.init(); A.setBoard(S.board);
        await A.startInput();
        $('#micBtn').textContent = '入力をオフ'; msg.textContent = '入力中。ボードのエフェクトがかかります。チューナーは弾いた音の音名を表示します。';
        updateNow();
      } catch (err) {
        msg.textContent = '入力を開始できませんでした（' + (err && err.name ? err.name : 'エラー') + '）。ブラウザのマイク許可を確認してください。埋め込み表示ではマイクが使えないことがあります。その場合はこのページを直接ブラウザで開くか、下の音声ファイルを使ってください。';
      }
    });
    $('#fileIn').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { endAudition(); A.init(); A.setBoard(S.board); await A.playFile(f); $('#fileStop').hidden = false; $('#inMsg').textContent = '「' + f.name + '」をボードに通してループ再生中。'; }
      catch (err) { $('#inMsg').textContent = 'このファイルは読み込めませんでした。WAVかMP3を試してください。'; }
    });
    $('#fileStop').addEventListener('click', () => { A.stopFile(); $('#fileStop').hidden = true; $('#inMsg').textContent = ''; $('#fileIn').value = ''; });
    document.addEventListener('keydown', e => {
      if (e.code !== 'Space' || e.target.closest('input,select,textarea,button,summary,dialog')) return;
      e.preventDefault(); if (A.isPlaying()) stopAll(); else playBoard();
    });
    setInterval(() => { if (A.inputOn()) { const p = A.detectPitch(); $('#tuner').textContent = p ? p.note + ' ' + (p.cents >= 0 ? '+' : '') + p.cents + '¢' : '…'; } }, 140);
    A.onstate = updateNow;
  }

  /* ---------- ボード ---------- */
  function renderBoard() {
    const b = S.board;
    let h = '<div class="jack">GUITAR</div>';
    b.pedals.forEach(p => {
      const m = E.byId(p.model);
      h += CABLE + '<div class="slot' + (S.sel === p.uid ? ' sel' : '') + '" draggable="true" data-uid="' + p.uid + '" role="button" tabindex="0" aria-label="' + esc(m.name) + 'を編集">' +
        pedalHTML(m, p) + '<div class="cap"><span>' + esc(m.name) + '</span><span class="pr">' + yen(m.jpy) + (m.est ? '*' : '') + '</span></div></div>';
    });
    h += CABLE + '<button class="add-tile" type="button" data-act="add">＋<span>ペダルを追加</span></button>' + CABLE + '<div class="jack">AMP</div>';
    $('#board').innerHTML = h;
    $('#boardTitle').value = b.name;
  }
  function selPedal() { return S.board.pedals.find(x => x.uid === S.sel); }
  function fxOptions(m, cur) {
    const groups = {};
    m.lib.forEach(id => { const c = E.FX[id].cat; (groups[c] = groups[c] || []).push(id); });
    return Object.keys(E.CATS).filter(c => groups[c]).map(c => '<optgroup label="' + E.CATS[c].name + '">' +
      groups[c].map(id => '<option value="' + id + '"' + (id === cur ? ' selected' : '') + '>' + esc(E.FX[id].name) + '</option>').join('') + '</optgroup>').join('');
  }
  function renderEditor() {
    const el = $('#editor'), p = selPedal();
    if (!p) {
      el.innerHTML = '<h3>ペダルの中身を編集</h3><p class="muted">ボード上のペダルをタップすると、中に入れるエフェクトの入れ替え・つまみの調整・プリセットの読み込みができます。フットスイッチ（丸いボタン）でオン／オフ。ドラッグで順番を入れ替えられます。</p>' +
        (S.board.pedals.length ? '' : '<p><button class="btn pri" type="button" data-act="add">＋ 最初のペダルを追加</button></p>');
      return;
    }
    const m = E.byId(p.model), max = m.simul || 6, idx = S.board.pedals.indexOf(p);
    let h = '<div class="ehead"><h3>' + esc(m.name) + ' <span class="grp">' + E.GROUPS[m.group].name + '・' + yen(m.jpy) + (m.est ? '*' : '') + '</span></h3>' +
      '<div class="row"><button class="btn" type="button" data-act="mv" data-d="-1" ' + (idx === 0 ? 'disabled' : '') + ' aria-label="左へ">←</button>' +
      '<button class="btn" type="button" data-act="mv" data-d="1" ' + (idx === S.board.pedals.length - 1 ? 'disabled' : '') + ' aria-label="右へ">→</button>' +
      '<button class="btn' + (p.on ? ' on' : '') + '" type="button" data-act="pon">' + (p.on ? 'オン' : 'バイパス中') + '</button>' +
      '<button class="btn" type="button" data-act="detail">詳細</button><button class="btn" type="button" data-act="rm">外す</button></div></div>';
    h += '<p class="tier">アンプ方式：' + E.TIERS[m.tier].name + '（' + E.TIERS[m.tier].note + '）</p>';
    h += '<div class="row" style="margin-bottom:6px"><label class="ctl">プリセット <select data-act="preset"><option value="">読み込む…</option>' +
      m.presets.map((pr, i) => '<option value="' + i + '">' + esc(pr.name) + '</option>').join('') + '</select></label>' +
      '<span class="muted" style="font-size:13px">使用中 ' + p.blocks.length + ' / 最大 ' + max + (m.simulNote ? '（' + esc(m.simulNote) + '）' : '') + '</span></div>';
    if (m.exp) h += '<div class="exp"><span>エクスプレッションペダル</span><input type="range" min="0" max="1" step="0.01" value="' + p.exp + '" data-act="exp" aria-label="エクスプレッションペダル"></div>';
    p.blocks.forEach((b, i) => {
      const d = E.FX[b.fx], c = E.CATS[d.cat];
      h += '<div class="fxrow' + (b.on === false ? ' off' : '') + '" data-i="' + i + '">' +
        '<button class="catsw" type="button" style="--cc:' + c.color + '" data-act="bon" aria-pressed="' + (b.on !== false) + '" title="オン／オフ">' + c.short + '</button>' +
        '<select data-act="bfx" aria-label="エフェクトの種類">' + fxOptions(m, b.fx) + '</select>' +
        '<button class="x" type="button" data-act="bdel" aria-label="このエフェクトを外す">×</button>' +
        '<div class="knobs">' + Object.keys(d.def).map(k => '<label><span>' + E.PARAM_LABEL[k] + '</span><input type="range" min="0" max="1" step="0.01" value="' + b.v[k] + '" data-act="bv" data-k="' + k + '"></label>').join('') + '</div>' +
        '<p class="hint">' + esc(d.hint) + '</p></div>';
    });
    h += '<div class="row" style="border-top:1px solid var(--line);padding-top:12px"><button class="btn" type="button" data-act="addfx" ' + (p.blocks.length >= max ? 'disabled' : '') + '>＋ エフェクトを追加（あと' + Math.max(0, max - p.blocks.length) + '）</button></div>';
    el.innerHTML = h;
  }
  function boardCaps() {
    const c = {};
    S.board.pedals.forEach(p => Object.assign(c, E.caps(E.byId(p.model))));
    if (S.board.pedals.length && S.board.pedals.every(p => E.byId(p.model).group === 'ms')) c.msOnly = true;
    return c;
  }
  function renderSummary() {
    const ms = S.board.pedals.map(p => E.byId(p.model));
    const total = ms.reduce((s, m) => s + m.jpy, 0), maxJ = Math.max(1, ...ms.map(m => m.jpy));
    const caps = boardCaps();
    let h = '';
    if (S.mission) h += missionBox(caps, total);
    h += '<h3>ボードの合計</h3><div class="sum-total"><span class="big">' + yen(total) + '</span><span class="muted">' + ms.length + '台' + (ms.some(m => m.est) ? '・* 推定価格を含む' : '') + '</span></div>';
    if (ms.length) h += '<div class="bars">' + ms.map(m => '<div class="bar-row"><span class="bl"><i class="sw" style="background:' + m.color + '"></i>' + esc(m.name) + '</span><span class="bt"><span class="bf" style="width:' + (m.jpy / maxJ * 100).toFixed(1) + '%"></span></span><span class="bv">' + yen(m.jpy) + (m.est ? '*' : '') + '</span></div>').join('') + '</div>';
    const keys = ['drive', 'amp', 'dyn', 'filter', 'mod', 'pitch', 'delay', 'reverb', 'looper', 'rhythm', 'usbAudio', 'exp', 'ir', 'tuner'];
    h += '<h4 style="margin:6px 0 0;font:700 18px var(--disp)">このボードでできること</h4><div class="caps">' + keys.map(k => '<span class="cap-chip' + (caps[k] ? ' y' : '') + '">' + E.CAP_LABEL[k] + '</span>').join('') + '</div>';
    const bat = ms.filter(m => m.battery).length;
    if (ms.length) h += '<p class="muted" style="font-size:14px;margin:0">電池・内蔵バッテリーで動くのは ' + bat + ' / ' + ms.length + ' 台。' + (bat < ms.length ? 'ACアダプターかパワーサプライが必要な機種があります。' : 'ケーブル類だけで持ち出せます。') + '</p>';
    h += '<div class="tool" id="looperBox"></div><div class="tool" id="rhythmBox"></div>';
    $('#summary').innerHTML = h;
    renderLooper(); renderRhythm();
  }
  function renderLooper() {
    const box = $('#looperBox'); if (!box) return;
    const ms = S.board.pedals.map(p => E.byId(p.model)).filter(m => m.looper);
    if (!ms.length) { box.innerHTML = '<h4>ルーパー</h4><p class="muted" style="margin:0;font-size:14px">ルーパー付きの機種（G1 FOUR、G2 FOUR、MS-90LP+ など）をボードに入れると、ここで録音・重ね録りができます。</p>'; return; }
    const best = ms.reduce((a, m) => (loopSec(m) > loopSec(a) ? m : a));
    const cap = Math.min(loopSec(best), 180);
    A.setLooperMax(cap);
    const info = A.ready() ? A.looperInfo() : { state: 'empty', sec: 0, rec: 0 };
    const label = { empty: '● 録音', rec: '録音終了して再生', play: '＋ 重ね録り', dub: '重ね録り終了', stopped: '▶ ループ再生' }[info.state];
    const st = { empty: '待機中', rec: '録音中 ' + info.rec.toFixed(1) + '秒', play: 'ループ再生中（' + info.sec.toFixed(1) + '秒）', dub: '重ね録り中', stopped: '停止中（' + info.sec.toFixed(1) + '秒）' }[info.state];
    box.innerHTML = '<h4>ルーパー（' + esc(best.name) + '：最大 ' + fmtLoop(best.looper) + '）</h4>' +
      '<p class="muted" style="margin:0 0 8px;font-size:14px">フレーズを鳴らしながら「録音」→もう一度押すとループ再生。別のパッチに替えて重ね録りできます。' + (loopSec(best) > 180 ? 'アプリ内では最大3分まで。' : '') + '</p>' +
      '<div class="row"><span class="lstate' + (info.state === 'rec' || info.state === 'dub' ? ' rec' : '') + '">' + st + '</span></div>' +
      '<div class="row" style="margin-top:8px"><button class="btn pri" type="button" data-lp="main">' + label + '</button><button class="btn" type="button" data-lp="stop">停止</button><button class="btn" type="button" data-lp="clear">消去</button></div>';
  }
  function renderRhythm() {
    const box = $('#rhythmBox'); if (!box) return;
    const ms = S.board.pedals.map(p => E.byId(p.model)).filter(m => m.rhythm);
    if (!ms.length) { box.innerHTML = '<h4>リズム</h4><p class="muted" style="margin:0;font-size:14px">リズム機能のある機種（G1 FOUR、G6、MS-90LP+ など）を入れると、ドラムに合わせて弾けます。</p>'; if (A.ready() && A.rhythmOn()) A.setRhythm(false); return; }
    const on = A.ready() && A.rhythmOn();
    box.innerHTML = '<h4>リズム（' + esc(ms[0].name) + '：' + ms[0].rhythm + '種類のうち4つ）</h4><div class="row">' +
      '<select id="rPat" aria-label="リズムパターン"><option value="8beat">8ビート</option><option value="16beat">16ビート</option><option value="shuffle">シャッフル</option><option value="halftime">ハーフタイム</option></select>' +
      '<label class="ctl">BPM <input type="number" id="rBpm" min="60" max="200" value="100" style="width:84px"></label>' +
      '<button class="btn' + (on ? ' on' : '') + '" type="button" id="rBtn">' + (on ? 'リズム停止' : 'リズム開始') + '</button></div>' +
      '<p class="muted" style="margin:6px 0 0;font-size:13px">フレーズ再生中はフレーズのテンポに合わせます。</p>';
  }
  function missionBox(caps, total) {
    const ms = E.MISSIONS.find(x => x.id === S.mission); if (!ms) return '';
    const okAll = ms.need.every(k => caps[k]), within = total <= ms.budget && S.board.pedals.length > 0;
    const clear = okAll && within;
    const left = ms.budget - total;
    const stars = clear ? 1 + (left >= ms.budget * 0.1 ? 1 : 0) + (left >= ms.budget * 0.3 ? 1 : 0) : 0;
    if (clear && stars > (S.best.missions[ms.id] || 0)) { S.best.missions[ms.id] = stars; store(); }
    return '<div class="mission' + (clear ? ' clear' : '') + '"><div class="row" style="justify-content:space-between"><h4 style="margin:0;font:700 19px var(--disp)">ミッション：' + esc(ms.name) + '</h4><button class="btn" type="button" data-act="mquit">やめる</button></div>' +
      '<p style="margin:4px 0;font-size:14px">' + esc(ms.text) + '</p><ul>' + ms.need.map(k => '<li class="' + (caps[k] ? 'y' : 'n') + '">' + (caps[k] ? '✓ ' : '・') + E.CAP_LABEL[k] + '</li>').join('') +
      '<li class="' + (within ? 'y' : 'n') + '">' + (within ? '✓ ' : '・') + '予算 ' + yen(ms.budget) + ' 以内（' + (left >= 0 ? 'のこり ' + yen(left) : yen(-left) + ' オーバー') + '）</li></ul>' +
      (clear ? '<div class="row"><b>クリア！</b><span class="stars" aria-label="星' + stars + 'つ">' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '</span><span class="muted" style="font-size:13px">予算が多く残るほど星が増えます</span></div>' : '') + '</div>';
  }
  function renderBoardView() { renderBoard(); renderEditor(); renderSummary(); renderSavedLists(); }
  function renderSavedLists() {
    $('#exampleSel').innerHTML = '<option value="">例のボードを読み込む</option>' + E.EXAMPLE_BOARDS.map((b, i) => '<option value="' + i + '">' + esc(b.name) + '</option>').join('');
    $('#loadSel').innerHTML = '<option value="">保存したボード（' + S.saved.length + '）</option>' + S.saved.map((b, i) => '<option value="' + i + '">' + esc(b.name) + '</option>').join('');
    const u = $('#undoBtn');
    if (S.undo && !u) { const btn = document.createElement('button'); btn.className = 'btn'; btn.id = 'undoBtn'; btn.type = 'button'; btn.textContent = '元に戻す'; $('#clearBtn').after(btn); }
    if (!S.undo && u) u.remove();
  }
  function setBoard(b, keepUndo) {
    if (!keepUndo) S.undo = null;
    S.board = cleanBoard(b) || defaultBoard(); S.sel = null; sync(); renderBoardView();
  }
  function remember() { S.undo = clone(S.board); }
  function addPedal(id, pi) {
    const p = newPedal(id, pi || 0);
    S.board.pedals.push(p); S.sel = p.uid;
    const m = E.byId(id);
    if (S.board.pedals.length === 1 && instrOf(m) !== 'electric') setPhrase(instrOf(m) === 'bass' ? 'bass' : 'strum');
    sync(); renderBoardView();
  }
  function bindBoard() {
    const bd = $('#board');
    bd.addEventListener('click', e => {
      if (e.target.closest('[data-act=add]')) { openPicker(); return; }
      const fs = e.target.closest('[data-act=fs]'), slot = e.target.closest('.slot');
      if (!slot) return;
      const p = S.board.pedals.find(x => x.uid === slot.dataset.uid); if (!p) return;
      if (fs) { A.init(); p.on = !p.on; A.setPedalOn(p.uid, p.on); store(); slot.querySelector('.pd').classList.toggle('on', p.on); if (S.sel === p.uid) renderEditor(); return; }
      S.sel = p.uid; renderBoard(); renderEditor();
    });
    bd.addEventListener('keydown', e => { const slot = e.target.closest('.slot'); if (slot && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); S.sel = slot.dataset.uid; renderBoard(); renderEditor(); } });
    let dragId = null;
    bd.addEventListener('dragstart', e => { const s = e.target.closest('.slot'); if (!s) return; dragId = s.dataset.uid; s.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch (err) { /* 古いブラウザ */ } });
    bd.addEventListener('dragend', () => { dragId = null; $$('.slot', bd).forEach(s => s.classList.remove('drag', 'over')); });
    bd.addEventListener('dragover', e => { const s = e.target.closest('.slot'); if (!s || !dragId) return; e.preventDefault(); $$('.slot', bd).forEach(x => x.classList.toggle('over', x === s)); });
    bd.addEventListener('drop', e => {
      const s = e.target.closest('.slot'); if (!s || !dragId) return; e.preventDefault();
      const arr = S.board.pedals, from = arr.findIndex(x => x.uid === dragId), to = arr.findIndex(x => x.uid === s.dataset.uid);
      if (from < 0 || to < 0 || from === to) return;
      arr.splice(to, 0, arr.splice(from, 1)[0]); sync(); renderBoardView();
    });
    document.addEventListener('click', e => { if (e.target.closest('[data-act=add]') && !e.target.closest('#board')) openPicker(); });
    $('#boardTitle').addEventListener('input', e => { S.board.name = e.target.value.slice(0, 40); store(); });
    $('#saveBtn').addEventListener('click', () => {
      const name = (S.board.name || 'マイボード').trim() || 'マイボード';
      const i = S.saved.findIndex(b => b.name === name), copy = clone(S.board); copy.name = name;
      if (i >= 0) S.saved[i] = copy; else S.saved.unshift(copy);
      S.saved = S.saved.slice(0, 30); store(); renderSavedLists();
      $('#saveBtn').textContent = '保存しました'; setTimeout(() => { $('#saveBtn').textContent = '保存'; }, 1600);
    });
    $('#loadSel').addEventListener('change', e => { const b = S.saved[+e.target.value]; if (b) { remember(); setBoard(clone(b), true); } e.target.value = ''; });
    $('#exampleSel').addEventListener('change', e => { const b = E.EXAMPLE_BOARDS[+e.target.value]; if (b) { remember(); setBoard(exampleBoard(b), true); } e.target.value = ''; });
    $('#clearBtn').addEventListener('click', () => { remember(); setBoard({ name: 'マイボード', pedals: [] }, true); });
    $('.bhead').addEventListener('click', e => { if (e.target.id === 'undoBtn' && S.undo) { const u = S.undo; S.undo = null; setBoard(u); } });

    const ed = $('#editor');
    ed.addEventListener('click', e => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const p = selPedal(); if (!p) return;
      const m = E.byId(p.model), act = t.dataset.act, row = t.closest('.fxrow'), i = row ? +row.dataset.i : -1;
      if (act === 'mv') { const arr = S.board.pedals, k = arr.indexOf(p), j = k + (+t.dataset.d); if (j < 0 || j >= arr.length) return; arr.splice(j, 0, arr.splice(k, 1)[0]); }
      else if (act === 'pon') { A.init(); p.on = !p.on; A.setPedalOn(p.uid, p.on); store(); renderBoard(); renderEditor(); return; }
      else if (act === 'detail') { openDetail(m.id); return; }
      else if (act === 'rm') { remember(); S.board.pedals.splice(S.board.pedals.indexOf(p), 1); S.sel = null; }
      else if (act === 'bon') { p.blocks[i].on = p.blocks[i].on === false; }
      else if (act === 'bdel') { p.blocks.splice(i, 1); }
      else if (act === 'addfx') {
        const used = p.blocks.map(b => E.FX[b.fx].cat);
        const id = m.lib.find(x => used.indexOf(E.FX[x].cat) < 0) || m.lib[0];
        p.blocks.push({ fx: id, on: true, v: Object.assign({}, E.FX[id].def) });
      } else return;
      sync(); renderBoardView();
    });
    ed.addEventListener('change', e => {
      const t = e.target, p = selPedal(); if (!p) return;
      if (t.dataset.act === 'bfx') { const i = +t.closest('.fxrow').dataset.i; p.blocks[i] = { fx: t.value, on: true, v: Object.assign({}, E.FX[t.value].def) }; }
      else if (t.dataset.act === 'preset' && t.value !== '') { const n = newPedal(p.model, +t.value); p.blocks = n.blocks; p.preset = n.preset; }
      else return;
      sync(); renderBoardView();
    });
    ed.addEventListener('input', e => {
      const t = e.target, p = selPedal(); if (!p) return;
      if (t.dataset.act === 'bv') { const i = +t.closest('.fxrow').dataset.i, k = t.dataset.k, v = +t.value; p.blocks[i].v[k] = v; A.setBlock(p.uid, i, { [k]: v }); store(); }
      else if (t.dataset.act === 'exp') {
        const v = +t.value; p.exp = v;
        p.blocks.forEach((b, i) => { if (b.fx === 'wah' || b.fx === 'vol') { b.v.pos = v; A.setBlock(p.uid, i, { pos: v }); } });
        $$('.fxrow', ed).forEach(r => { const b = p.blocks[+r.dataset.i]; if (b && (b.fx === 'wah' || b.fx === 'vol')) { const s = r.querySelector('[data-k=pos]'); if (s) s.value = v; } });
        store();
      }
    });
    const sm = $('#summary');
    sm.addEventListener('click', e => {
      const lp = e.target.closest('[data-lp]');
      if (lp) { A.looper(lp.dataset.lp); renderLooper(); return; }
      if (e.target.closest('[data-act=mquit]')) { S.mission = null; store(); renderSummary(); return; }
      if (e.target.id === 'rBtn') { const on = !(A.ready() && A.rhythmOn()); A.setRhythm(on, $('#rPat').value, +$('#rBpm').value || 100); renderRhythmState(); }
    });
    sm.addEventListener('change', e => { if ((e.target.id === 'rPat' || e.target.id === 'rBpm') && A.ready() && A.rhythmOn()) A.setRhythm(true, $('#rPat').value, Math.min(200, Math.max(60, +$('#rBpm').value || 100))); });
    A.onloop = () => renderLooper();
    setInterval(() => { if (A.ready() && S.view === 'board') { const i = A.looperInfo(); if (i.state === 'rec' || i.state === 'dub') renderLooper(); } }, 250);
  }
  function renderRhythmState() { const b = $('#rBtn'); if (!b) return; const on = A.rhythmOn(); b.classList.toggle('on', on); b.textContent = on ? 'リズム停止' : 'リズム開始'; }

  /* ---------- スペクトル表示 ---------- */
  const fw = new Float32Array(2048), fd = new Float32Array(2048);
  function drawScope() {
    requestAnimationFrame(drawScope);
    if (S.view !== 'board') return;
    const cv = $('#scope'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const lg = $$('.scope .legend i'), muteC = getComputedStyle(lg[0]).backgroundColor, accC = getComputedStyle(lg[1]).backgroundColor;
    const f0 = Math.log10(40), f1 = Math.log10(16000);
    const X = f => (Math.log10(f) - f0) / (f1 - f0) * W;
    g.font = '12px system-ui,sans-serif'; g.fillStyle = muteC; g.strokeStyle = muteC; g.globalAlpha = 0.35; g.lineWidth = 1;
    [100, 1000, 10000].forEach(f => { const x = X(f); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H - 18); g.stroke(); });
    g.globalAlpha = 1;
    [[100, '100Hz'], [1000, '1kHz'], [10000, '10kHz']].forEach(a => g.fillText(a[1], X(a[0]) + 4, H - 5));
    if (!A.ready()) { g.fillText('再生すると、原音とエフェクト後の音の形がここに出ます', 12, 22); return; }
    A.analyser.getFloatFrequencyData(fw); A.dryAnalyser.getFloatFrequencyData(fd);
    const bin = A.ctx.sampleRate / 4096;
    const Y = db => (H - 22) - (Math.max(-105, Math.min(-15, db)) + 105) / 90 * (H - 30);
    const path = (arr) => { g.beginPath(); for (let px = 0; px <= W; px += 2) { const f = Math.pow(10, f0 + px / W * (f1 - f0)); const i = Math.min(arr.length - 1, Math.round(f / bin)); const y = Y(arr[i]); if (px) g.lineTo(px, y); else g.moveTo(px, y); } };
    path(fw); g.lineTo(W, H - 22); g.lineTo(0, H - 22); g.closePath(); g.fillStyle = accC; g.globalAlpha = 0.16; g.fill(); g.globalAlpha = 1;
    path(fw); g.strokeStyle = accC; g.lineWidth = 2; g.stroke();
    path(fd); g.strokeStyle = muteC; g.lineWidth = 1.5; g.stroke();
  }

  /* ---------- ダイアログ（追加・詳細） ---------- */
  const dlg = $('#dlg');
  function openDlg(title, body) {
    dlg.innerHTML = '<div class="dlg-head"><h2>' + title + '</h2><button class="x" type="button" data-act="close" aria-label="閉じる">×</button></div><div class="dlg-body">' + body + '</div>';
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
  }
  function closeDlg() { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } }
  function openPicker() {
    const body = Object.keys(E.GROUPS).map(g => '<h3 style="margin-top:8px">' + E.GROUPS[g].name + '</h3><div class="pick">' +
      E.MODELS.filter(m => m.group === g).sort((a, b) => a.jpy - b.jpy).map(m => '<div class="pick-row"><div><b>' + esc(m.name) + '</b> <span class="bv">' + yen(m.jpy) + (m.est ? '*' : '') + '</span><small>' + esc(m.features.slice(0, 3).join('・')) + '</small></div>' +
        '<button class="btn" type="button" data-act="try" data-id="' + m.id + '">試奏</button><button class="btn pri" type="button" data-act="addm" data-id="' + m.id + '">追加</button></div>').join('') + '</div>').join('');
    openDlg('ボードにペダルを追加', body);
  }
  function specCell(m, row) {
    const raw = row.k ? m[row.k] : undefined;
    const uns = row.k && (m.unsure || []).indexOf(row.k) >= 0;
    let t = uns && raw == null ? '未公表' : row.f(m);
    if (t == null || t === '') t = '—';
    return esc(t) + (uns ? ' <span class="unsure">要確認</span>' : '');
  }
  const SPEC = [
    { n: '価格（税込の目安）', k: 'jpy', f: m => yen(m.jpy) + (m.est ? ' *' : ''), best: 'min', v: m => m.jpy },
    { n: '価格の根拠', f: m => m.priceSrc },
    { n: '米国価格', f: m => (m.usd ? '$' + m.usd : '—') },
    { n: '発売', f: m => m.year + '年' },
    { n: 'エフェクト数', k: 'fx', f: m => m.fx, best: 'max', v: m => m.fxN },
    { n: 'アンプ／プリアンプ', k: 'amps', f: m => m.amps },
    { n: 'アンプ方式', f: m => E.TIERS[m.tier].name, best: 'max', v: m => TIER_RANK[m.tier] },
    { n: '同時使用', k: 'simul', f: m => (m.simul ? m.simul + (m.simulNote ? '（' + m.simulNote + '）' : '') : null), best: 'max', v: m => m.simul || 0 },
    { n: 'パッチメモリー', k: 'patches', f: m => m.patches },
    { n: 'ルーパー', k: 'looper', f: m => fmtLoop(m.looper), best: 'max', v: loopSec },
    { n: 'リズム', k: 'rhythm', f: m => (m.rhythm ? m.rhythm + '種類' : 'なし') },
    { n: 'エクスプレッションペダル', k: 'exp', f: m => (m.exp ? '内蔵' : 'なし') },
    { n: 'ディスプレイ', f: m => m.display },
    { n: 'USBオーディオ', k: 'usbAudio', f: m => yn(m.usbAudio) },
    { n: 'IR読込', k: 'ir', f: m => yn(m.ir) },
    { n: 'FXループ', k: 'fxloop', f: m => yn(m.fxloop) },
    { n: 'Bluetooth', k: 'bt', f: m => yn(m.bt) },
    { n: '電源', f: m => m.power },
    { n: '重さ・サイズ', f: m => [m.weight ? m.weight + 'g' : '', m.size || ''].filter(Boolean).join('・') || '—' }
  ];
  function gains(a, b) {
    const o = [];
    if (b.exp && !a.exp) o.push('エクスプレッションペダル');
    if (/タッチ/.test(b.display) && !/タッチ/.test(a.display)) o.push('タッチスクリーン');
    if (b.usbAudio && !a.usbAudio) o.push('USBオーディオ');
    if (b.ir && !a.ir) o.push('IR読込');
    if (b.fxloop && !a.fxloop) o.push('FXループ');
    if (b.bt && !a.bt) o.push('Bluetooth');
    if (b.midi && !a.midi) o.push('MIDI');
    if (b.battery && !a.battery) o.push('電池駆動');
    if (b.rhythm && !a.rhythm) o.push('リズム');
    if (loopSec(b) > loopSec(a)) o.push(a.looper ? 'ルーパー ' + fmtLoop(a.looper) + '→' + fmtLoop(b.looper) : 'ルーパー（' + fmtLoop(b.looper) + '）');
    if ((b.simul || 0) > (a.simul || 0) && a.simul) o.push('同時使用 ' + a.simul + '→' + b.simul);
    if (b.fxN > a.fxN * 1.15) o.push('エフェクト ' + a.fxN + '→' + b.fxN + '種');
    if (TIER_RANK[b.tier] > TIER_RANK[a.tier] && b.tier !== 'none') o.push('アンプ方式が「' + E.TIERS[b.tier].name + '」に');
    return o;
  }
  function diffLine(a, b) {
    const up = gains(a, b), down = gains(b, a), d = b.jpy - a.jpy;
    return '<p><b>' + esc(a.name) + ' → ' + esc(b.name) + '</b>（' + (d >= 0 ? '+' : '−') + yen(Math.abs(d)) + (a.est || b.est ? '・推定含む' : '') + '）<br>' +
      (up.length ? '増えるもの：' + esc(up.join('、')) : '増える機能は特になし') + (down.length ? '<br><span class="muted">失うもの：' + esc(down.join('、')) + '</span>' : '') + '</p>';
  }
  function openDetail(id) {
    const m = E.byId(id);
    const same = E.MODELS.filter(x => x.group === m.group && x.jpy > m.jpy).sort((a, b) => a.jpy - b.jpy)[0];
    const z = Math.min(1, 620 / pedalW(m));
    const body = '<div class="dshow">' + pedalHTML(m, null, { static: true, zoom: z < 1 ? z.toFixed(2) : 0 }) + '</div>' +
      '<div class="two"><div><div class="price">' + yen(m.jpy) + (m.est ? ' *' : '') + '<small>' + esc(m.priceSrc) + (m.est ? '（推定）' : '') + '</small></div>' +
      '<p>' + esc(m.tone) + '</p><div class="feat">' + m.features.map(f => '<span>' + esc(f) + '</span>').join('') + '</div>' +
      '<h3>いいところ</h3><ul class="pc">' + m.pros.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      '<h3 style="margin-top:10px">気になるところ</h3><ul class="pc">' + m.cons.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' +
      '<div><h3>試奏パッチ</h3><div class="pick">' + m.presets.map((p, i) => '<div class="pick-row"><div><b style="font-size:18px">' + esc(p.name) + '</b><small>' + p.blocks.map(b => esc(E.FX[b.fx].name)).join(' → ') + '</small></div><button class="btn" type="button" data-act="try" data-id="' + m.id + '" data-p="' + i + '">試奏</button><span></span></div>').join('') + '</div>' +
      '<div class="row" style="margin:12px 0"><button class="btn pri" type="button" data-act="addm" data-id="' + m.id + '">ボードに追加</button><button class="btn" type="button" data-act="cmpm" data-id="' + m.id + '">比較に入れる</button></div>' +
      (same ? '<h3>ひとつ上の機種にすると</h3><div class="diff">' + diffLine(m, same) + '</div>' : '') + '</div></div>' +
      '<h3 style="margin-top:16px">スペック</h3><div class="scroll"><table><tbody>' + SPEC.map(r => '<tr><th>' + r.n + '</th><td>' + specCell(m, r) + '</td></tr>').join('') + '</tbody></table></div>';
    openDlg(esc(m.name) + ' <span class="grp">' + E.GROUPS[m.group].name + '・' + m.year + '年</span>', body);
  }
  function bindDialog() {
    dlg.addEventListener('click', e => {
      if (e.target === dlg) { closeDlg(); return; }
      const t = e.target.closest('[data-act]'); if (!t) return;
      const a = t.dataset.act, id = t.dataset.id;
      if (a === 'close') closeDlg();
      else if (a === 'addm') { addPedal(id, 0); closeDlg(); if (S.view !== 'board') location.hash = '#board'; }
      else if (a === 'try') audition(id, +(t.dataset.p || 0));
      else if (a === 'cmpm') { if (S.cmp.indexOf(id) < 0) { S.cmp = [S.cmp[1], S.cmp[2], id]; store(); } closeDlg(); location.hash = '#compare'; }
    });
  }

  /* ---------- 図鑑 ---------- */
  function renderCatalog() {
    const chips = [['all', 'すべて']].concat(Object.keys(E.GROUPS).map(g => [g, E.GROUPS[g].name]));
    $('#catChips').innerHTML = chips.map(c => '<button class="chip" type="button" data-g="' + c[0] + '" aria-pressed="' + (S.cat === c[0]) + '">' + c[1] + '</button>').join('');
    const q = S.q.trim().toLowerCase();
    let list = E.MODELS.filter(m => (S.cat === 'all' || m.group === S.cat) &&
      (!q || (m.name + m.features.join() + m.tone + m.fx + m.display).toLowerCase().indexOf(q) >= 0));
    const sorters = { price: (a, b) => a.jpy - b.jpy, 'price-d': (a, b) => b.jpy - a.jpy, fx: (a, b) => b.fxN - a.fxN, simul: (a, b) => (b.simul || 0) - (a.simul || 0), year: (a, b) => b.year - a.year || a.jpy - b.jpy };
    list = list.sort(sorters[S.sort]);
    $('#cards').innerHTML = list.length ? list.map(m => {
      const z = Math.min(1, 236 / pedalW(m), 150 / ({ ms: 152, lp: 152, g1: 128, g2: 140, g6: 166, g11: 186, neurig: 118 }[m.shape]));
      return '<article class="card"><div class="show" data-act="detail" data-id="' + m.id + '" role="button" tabindex="0" aria-label="' + esc(m.name) + 'の詳細">' + pedalHTML(m, null, { static: true, zoom: z < 1 ? z.toFixed(2) : 0 }) + '</div>' +
        '<div class="body"><div class="nm"><h3>' + esc(m.name) + '</h3><span class="grp">' + E.GROUPS[m.group].name + '・' + m.year + '</span></div>' +
        '<div class="price">' + yen(m.jpy) + (m.est ? '*' : '') + '<small>' + esc(m.priceSrc) + '</small></div>' +
        '<div class="stats"><div><b>' + m.fxN + (/以上|\+/.test(m.fx) ? '+' : '') + '</b><span>種類</span></div><div><b>' + (m.simul || '—') + '</b><span>同時</span></div><div><b>' + (m.ampsN || '—') + '</b><span>アンプ</span></div><div><b>' + (m.looper ? fmtLoop(m.looper) : 'なし') + '</b><span>ルーパー</span></div></div>' +
        '<p class="tone">' + esc(m.tone) + '</p>' +
        '<div class="acts"><button class="btn pri" type="button" data-act="try" data-id="' + m.id + '">試奏</button><button class="btn" type="button" data-act="addm" data-id="' + m.id + '">ボードへ</button><button class="btn" type="button" data-act="cmpm" data-id="' + m.id + '">比較へ</button></div></div></article>';
    }).join('') : '<p class="muted">当てはまる機種がありません。検索語を変えてみてください。</p>';
  }
  function bindCatalog() {
    $('#catChips').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) { S.cat = b.dataset.g; renderCatalog(); } });
    $('#catSort').addEventListener('change', e => { S.sort = e.target.value; renderCatalog(); });
    $('#catQ').addEventListener('input', e => { S.q = e.target.value; renderCatalog(); });
    $('#cards').addEventListener('click', e => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const id = t.dataset.id, a = t.dataset.act;
      if (a === 'detail') openDetail(id);
      else if (a === 'try') audition(id, 0);
      else if (a === 'addm') { addPedal(id, 0); location.hash = '#board'; }
      else if (a === 'cmpm') { if (S.cmp.indexOf(id) < 0) { S.cmp = [S.cmp[1], S.cmp[2], id]; store(); } location.hash = '#compare'; }
    });
    $('#cards').addEventListener('keydown', e => { const t = e.target.closest('[data-act=detail]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDetail(t.dataset.id); } });
  }

  /* ---------- 比較 ---------- */
  const maxBy = f => Math.max(...E.MODELS.map(f));
  const P_MIN = Math.min(...E.MODELS.map(m => m.jpy)), P_MAX = Math.max(...E.MODELS.map(m => m.jpy));
  const AXES = [
    { n: '安さ', f: m => (Math.log(P_MAX) - Math.log(m.jpy)) / (Math.log(P_MAX) - Math.log(P_MIN)), l: m => yen(m.jpy) },
    { n: 'エフェクト数', f: m => m.fxN / maxBy(x => x.fxN), l: m => m.fx },
    { n: '同時使用', f: m => (m.simul || 0) / 14, l: m => (m.simul ? m.simul + '個' : '—') },
    { n: 'アンプ／IR', f: m => Math.min(1, (m.ampsN || 0) / 29 * 0.75 + (m.ir ? 0.15 : 0) + (m.tier === 'dna' ? 0.1 : 0)), l: m => m.amps },
    { n: 'ルーパー', f: m => (loopSec(m) ? Math.log10(loopSec(m)) / Math.log10(5400) : 0), l: m => fmtLoop(m.looper) },
    { n: '拡張性', f: m => Math.min(1, [m.usbAudio, m.ir, m.fxloop, m.bt, m.exp, m.battery, m.midi].filter(Boolean).length / 5), l: m => [m.usbAudio && 'USB', m.ir && 'IR', m.fxloop && 'FXループ', m.bt && 'BT', m.exp && 'ペダル', m.battery && '電池', m.midi && 'MIDI'].filter(Boolean).join('・') || '—' }
  ];
  const cmpModels = () => S.cmp.map(E.byId).filter(Boolean);
  function renderCompare() {
    const opts = sel => Object.keys(E.GROUPS).map(g => '<optgroup label="' + E.GROUPS[g].name + '">' + E.MODELS.filter(m => m.group === g).map(m => '<option value="' + m.id + '"' + (m.id === sel ? ' selected' : '') + '>' + esc(m.name) + '</option>').join('') + '</optgroup>').join('');
    $('#cpick').innerHTML = S.cmp.map((id, i) => '<label><i class="sw s' + (i + 1) + '"></i><span class="sr">機種' + 'ABC'[i] + '</span><select data-i="' + i + '" aria-label="比較する機種' + 'ABC'[i] + '">' + opts(id) + '</select></label>').join('');
    const ms = cmpModels(), byP = ms.slice().sort((a, b) => a.jpy - b.jpy);
    const lo = byP[0], hi = byP[byP.length - 1];
    $('#cmpTitle').textContent = lo === hi ? lo.name + ' を比較' : '最安は ' + lo.name + '、' + hi.name + ' との差は ' + yen(hi.jpy - lo.jpy);
    $('#cmpSub').textContent = '3機種まで選べます。価格差の中身（増える機能・失う機能）、6項目のバランス、音の傾向を並べて見られます。';
    const maxP = Math.max(...ms.map(m => m.jpy));
    $('#cmpPrice').innerHTML = ms.map((m, i) => '<div class="bar-row"><span class="bl"><i class="sw s' + (i + 1) + '"></i>' + esc(m.name) + '</span><span class="bt"><span class="bf s' + (i + 1) + '" style="width:' + (m.jpy / maxP * 100).toFixed(1) + '%"></span></span><span class="bv">' + yen(m.jpy) + (m.est ? '*' : '') + '</span></div>').join('');
    const val = m => m.fxN / (m.jpy / 10000), maxV = Math.max(...ms.map(val));
    $('#cmpValue').innerHTML = ms.map((m, i) => '<div class="bar-row"><span class="bl"><i class="sw s' + (i + 1) + '"></i>' + esc(m.name) + '</span><span class="bt"><span class="bf s' + (i + 1) + '" style="width:' + (val(m) / maxV * 100).toFixed(1) + '%"></span></span><span class="bv">' + val(m).toFixed(1) + '種</span></div>').join('');
    $('#radarLegend').innerHTML = ms.map((m, i) => '<span><i class="sw s' + (i + 1) + '"></i>' + esc(m.name) + '</span>').join('');
    drawRadar();
    let d = '';
    for (let i = 0; i < byP.length - 1; i++) d += diffLine(byP[i], byP[i + 1]);
    if (byP.length > 2) d += diffLine(byP[0], byP[byP.length - 1]);
    d += '<p class="muted" style="font-size:14px">音の傾向：' + ms.map(m => '<b style="font-size:16px">' + esc(m.name) + '</b>…' + esc(E.TIERS[m.tier].name)).join('　') + '</p>';
    $('#cmpDiff').innerHTML = d;
    $('#cmpListen').innerHTML = ms.map((m, i) => '<div class="lr"><span class="bl"><i class="sw s' + (i + 1) + '"></i>' + esc(m.name) + '</span><div class="row">' +
      m.presets.map((p, j) => '<button class="btn" type="button" data-act="try" data-id="' + m.id + '" data-p="' + j + '">' + esc(p.name) + '</button>').join('') + '</div></div>').join('');
    const best = {};
    SPEC.forEach((r, ri) => { if (!r.best) return; const vals = ms.map(r.v), b = r.best === 'min' ? Math.min(...vals) : Math.max(...vals); if (vals.filter(v => v === b).length < vals.length) best[ri] = b; });
    $('#cmpTable').innerHTML = '<thead><tr><th>項目</th>' + ms.map((m, i) => '<th><span class="bl"><i class="sw s' + (i + 1) + '"></i>' + esc(m.name) + '</span></th>').join('') + '</tr></thead><tbody>' +
      SPEC.map((r, ri) => '<tr><th>' + r.n + '</th>' + ms.map(m => '<td' + (best[ri] != null && r.v(m) === best[ri] ? ' class="best"' : '') + '>' + specCell(m, r) + '</td>').join('') + '</tr>').join('') + '</tbody>';
  }
  function drawRadar() {
    const svg = $('#radar'); if (!svg) return;
    const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H || S.view !== 'compare') return;
    const ms = cmpModels(), n = AXES.length, narrow = W < 420;
    const cx = W / 2, cy = H / 2 + 4, R = Math.max(50, Math.min(W / 2 - (narrow ? 58 : 76), H / 2 - 34));
    const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
    let h = '';
    for (let k = 1; k <= 4; k++) h += '<polygon class="grid" points="' + AXES.map((_, i) => pt(i, R * k / 4).map(v => v.toFixed(1)).join(',')).join(' ') + '"/>';
    AXES.forEach((ax, i) => {
      const e = pt(i, R), l = pt(i, R + 16);
      h += '<line class="axis" x1="' + cx + '" y1="' + cy + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '"/>';
      const anc = Math.abs(l[0] - cx) < 6 ? 'middle' : l[0] > cx ? 'start' : 'end';
      h += '<text x="' + l[0].toFixed(1) + '" y="' + (l[1] + (l[1] > cy ? 12 : l[1] < cy - R * 0.9 ? -2 : 5)).toFixed(1) + '" text-anchor="' + anc + '">' + ax.n + '</text>';
    });
    ms.forEach((m, si) => {
      const pts = AXES.map((ax, i) => pt(i, R * Math.max(0.03, Math.min(1, ax.f(m)))));
      h += '<polygon class="s s' + (si + 1) + '" points="' + pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ') + '"/>';
    });
    ms.forEach((m, si) => {
      AXES.forEach((ax, i) => { const p = pt(i, R * Math.max(0.03, Math.min(1, ax.f(m)))); h += '<circle class="d s' + (si + 1) + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5" data-tip="' + esc(m.name + '｜' + ax.n + '：' + ax.l(m)) + '"/>'; });
    });
    svg.innerHTML = h;
  }
  function bindCompare() {
    $('#cpick').addEventListener('change', e => { const s = e.target.closest('select'); if (!s) return; S.cmp[+s.dataset.i] = s.value; store(); renderCompare(); });
    $('#cmpListen').addEventListener('click', e => { const t = e.target.closest('[data-act=try]'); if (t) audition(t.dataset.id, +t.dataset.p, $('#cmpPhrase').value || null); });
    const tip = $('#tip');
    $('#radar').addEventListener('mousemove', e => {
      const c = e.target.closest('[data-tip]');
      if (!c) { tip.style.display = 'none'; return; }
      tip.textContent = c.getAttribute('data-tip'); tip.style.display = 'block';
      tip.style.left = Math.min(window.innerWidth - tip.offsetWidth - 8, e.clientX + 12) + 'px'; tip.style.top = (e.clientY - 34) + 'px';
    });
    $('#radar').addEventListener('mouseleave', () => { tip.style.display = 'none'; });
    const ro = new ResizeObserver(() => drawRadar()); ro.observe($('#radar'));
  }

  /* ---------- ゲーム ---------- */
  const EASY = ['od', 'fuzz', 'chorus', 'flanger', 'phaser', 'tremolo', 'ddelay', 'hall', 'autowah', 'octdown', 'ringmod', 'bitcrush'];
  const HARD = [['chorus', 'flanger', 'phaser', 'vibrato'], ['od', 'dist', 'fuzz', 'hidist'], ['room', 'hall', 'plate', 'spring'], ['ddelay', 'adelay', 'tape', 'pingpong'], ['octdown', 'octup', 'harm5', 'ringmod'], ['wah', 'autowah', 'stepf', 'tremolo']];
  const PHRASE_FOR = { drive: 'riff', mod: 'clean', delay: 'lead', reverb: 'single', pitch: 'lead', filter: 'lead', dyn: 'clean', amp: 'riff', aco: 'strum' };
  function newQuiz(level) { S.quiz = { level: level || (S.quiz && S.quiz.level) || 'easy', n: 0, score: 0, q: null, done: false }; nextQ(); }
  function nextQ() {
    const z = S.quiz; z.n++;
    let fx, choices;
    if (z.level === 'easy') { fx = pick(EASY); choices = shuffle([fx].concat(shuffle(EASY.filter(x => x !== fx)).slice(0, 3))); }
    else { const g = pick(HARD); fx = pick(g); choices = shuffle(g); }
    z.q = { fx, choices, answered: null };
    renderQuiz();
  }
  function playQ() {
    const fx = S.quiz.q.fx;
    S.aud = { m: 'g6', p: 0, custom: '音当てクイズ' };
    A.audition([{ fx: fx, v: {} }], 'mlir', PHRASE_FOR[E.FX[fx].cat], { loop: false, instr: 'electric' });
    updateNow();
  }
  function renderQuiz() {
    const z = S.quiz, el = $('#quiz');
    if (!z) {
      el.innerHTML = '<h3>エフェクト音当てクイズ</h3><p class="muted">合成ギターに1つだけエフェクトをかけて鳴らします。何のエフェクトか当ててください。10問。</p>' +
        '<div class="qbig"><span class="qnum">ベスト ' + S.best.quiz + ' / 10</span><div class="row" style="justify-content:center"><button class="play" type="button" data-q="easy">初級で始める</button><button class="btn" type="button" data-q="hard" style="background:transparent;color:#fff;border-color:#888">上級（似た音どうし）</button></div></div>';
      return;
    }
    if (z.done) {
      el.innerHTML = '<h3>エフェクト音当てクイズ</h3><div class="qbig"><span class="qnum">結果</span><span class="score">' + z.score + ' / 10</span><span>' + (z.score >= 9 ? 'エフェクター博士。' : z.score >= 6 ? 'かなりの耳。' : 'ボード画面で1つずつ鳴らすと覚えやすいです。') + '</span>' +
        '<div class="row" style="justify-content:center"><button class="play" type="button" data-q="' + z.level + '">もう一度</button><button class="btn" type="button" data-q="menu" style="background:transparent;color:#fff;border-color:#888">難易度を選ぶ</button></div></div>';
      return;
    }
    const q = z.q;
    el.innerHTML = '<h3>エフェクト音当てクイズ <span class="grp">' + (z.level === 'easy' ? '初級' : '上級') + '</span></h3>' +
      '<div class="qbig"><span class="qnum">第' + z.n + '問 / 10　正解 ' + z.score + '</span><button class="play" type="button" data-q="play"><svg viewBox="0 0 14 14"><path d="M2 1l11 6-11 6z"/></svg><span>音を聴く</span></button><span>このエフェクトは？</span></div>' +
      '<div class="choices">' + q.choices.map(c => '<button class="choice' + (q.answered ? (c === q.fx ? ' ok' : c === q.answered ? ' ng' : '') : '') + '" type="button" data-c="' + c + '"' + (q.answered ? ' disabled' : '') + '>' + esc(E.FX[c].name) + '</button>').join('') + '</div>' +
      (q.answered ? '<p style="margin:10px 0 6px">' + (q.answered === q.fx ? '<b style="color:var(--ok)">正解！</b> ' : '<b style="color:var(--accent)">ざんねん。</b>正解は「' + esc(E.FX[q.fx].name) + '」。') + '聴きどころ：' + esc(E.FX[q.fx].hint) + '</p><div class="row"><button class="btn pri" type="button" data-q="next">' + (z.n >= 10 ? '結果を見る' : '次の問題') + '</button><button class="btn" type="button" data-q="play">もう一度聴く</button></div>' : '');
  }
  function newHL() {
    const pool = E.MODELS.filter(m => !m.est);
    let a = pick(pool), b = pick(pool), guard = 0;
    while ((b === a || b.jpy === a.jpy) && guard++ < 50) b = pick(pool);
    S.hl = Object.assign(S.hl || { streak: 0 }, { a: a.id, b: b.id, picked: null });
    renderHL();
  }
  function renderHL() {
    const el = $('#hilo'), z = S.hl;
    if (!z) { newHL(); return; }
    const a = E.byId(z.a), b = E.byId(z.b), hi = a.jpy > b.jpy ? a : b;
    const card = (m, side) => {
      const zf = Math.min(0.72, 170 / pedalW(m));
      const cls = z.picked ? (m === hi ? ' win' : z.picked === m.id ? ' lose' : '') : '';
      return '<button class="hlc' + cls + '" type="button" data-h="' + m.id + '"' + (z.picked ? ' disabled' : '') + ' aria-label="' + esc(m.name) + 'の方が高い">' + pedalHTML(m, null, { static: true, zoom: zf.toFixed(2) }) +
        '<span class="nm">' + esc(m.name) + '</span><span class="grp" style="color:#c9cbce">' + esc(m.features.slice(0, 2).join('・')) + '</span><span class="pv">' + (z.picked ? yen(m.jpy) : '¥ ?') + '</span></button>';
    };
    const ok = z.picked && z.picked === hi.id;
    const lo = hi === a ? b : a;
    el.innerHTML = '<h3>どっちが高い？</h3><p class="muted" style="margin:0">国内価格が確認できた機種どうしで、高い方をタップ。連続正解 <b>' + z.streak + '</b>（ベスト ' + S.best.hl + '）</p>' +
      '<div class="hl">' + card(a) + card(b) + '</div>' +
      (z.picked ? '<p style="margin:0 0 8px">' + (ok ? '<b style="color:var(--ok)">正解！</b>' : '<b style="color:var(--accent)">ハズレ。</b>') + ' 差は ' + yen(hi.jpy - lo.jpy) + '。</p><div class="diff">' + diffLine(lo, hi) + '</div><div class="row" style="margin-top:10px"><button class="btn pri" type="button" data-h="next">次の勝負</button></div>' : '');
  }
  function renderMissions() {
    $('#missions').innerHTML = '<h3>予算ミッション</h3><p class="muted" style="margin:0 0 6px">条件を満たすボードを予算内で組むとクリア。予算が多く残るほど星が増えます。挑戦するとボード画面の右側に進み具合が出ます。</p><div class="mlist">' +
      E.MISSIONS.map(ms => { const st = S.best.missions[ms.id] || 0; return '<div class="mi"><div><b style="font:700 20px var(--disp)">' + esc(ms.name) + '</b> <span class="bv">' + yen(ms.budget) + '</span> <span class="stars" style="font-size:16px" aria-label="ベスト星' + st + 'つ">' + '★'.repeat(st) + '☆'.repeat(3 - st) + '</span><p>' + esc(ms.text) + '</p></div><button class="btn' + (S.mission === ms.id ? ' on' : ' pri') + '" type="button" data-m="' + ms.id + '">' + (S.mission === ms.id ? '挑戦中' : 'ボードで挑戦') + '</button></div>'; }).join('') + '</div>';
  }
  function renderGame() { renderQuiz(); renderHL(); renderMissions(); }
  function bindGame() {
    $('#quiz').addEventListener('click', e => {
      const t = e.target.closest('[data-q],[data-c]'); if (!t) return;
      const z = S.quiz;
      if (t.dataset.c) { if (!z.q.answered) { z.q.answered = t.dataset.c; if (t.dataset.c === z.q.fx) z.score++; renderQuiz(); } return; }
      const a = t.dataset.q;
      if (a === 'easy' || a === 'hard') { newQuiz(a); playQ(); }
      else if (a === 'menu') { S.quiz = null; renderQuiz(); }
      else if (a === 'play') playQ();
      else if (a === 'next') {
        if (z.n >= 10) { z.done = true; if (z.score > S.best.quiz) { S.best.quiz = z.score; store(); } stopAll(); renderQuiz(); }
        else { nextQ(); playQ(); }
      }
    });
    $('#hilo').addEventListener('click', e => {
      const t = e.target.closest('[data-h]'); if (!t) return;
      const z = S.hl;
      if (t.dataset.h === 'next') { newHL(); return; }
      if (z.picked) return;
      z.picked = t.dataset.h;
      const a = E.byId(z.a), b = E.byId(z.b), hi = a.jpy > b.jpy ? a : b;
      if (z.picked === hi.id) { z.streak++; if (z.streak > S.best.hl) { S.best.hl = z.streak; store(); } } else z.streak = 0;
      renderHL();
    });
    $('#missions').addEventListener('click', e => { const t = e.target.closest('[data-m]'); if (!t) return; S.mission = t.dataset.m; store(); location.hash = '#board'; });
  }

  /* ---------- 画面切り替え ---------- */
  const VIEWS = ['board', 'catalog', 'compare', 'game'];
  function route() {
    const h = location.hash.replace('#', '');
    S.view = VIEWS.indexOf(h) >= 0 ? h : 'board';
    VIEWS.forEach(v => $('#view-' + v).classList.toggle('show', v === S.view));
    $$('.tabs a').forEach(a => { if (a.dataset.v === S.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (S.view === 'board') renderBoardView();
    if (S.view === 'catalog') renderCatalog();
    if (S.view === 'compare') renderCompare();
    if (S.view === 'game') renderGame();
  }

  function start(data) {
    const saved = Object.assign({}, (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })(), data || {});
    S.board = cleanBoard(saved.board) || defaultBoard();
    S.saved = Array.isArray(saved.saved) ? saved.saved.map(cleanBoard).filter(Boolean) : [];
    if (Array.isArray(saved.cmp) && saved.cmp.length === 3 && saved.cmp.every(E.byId)) S.cmp = saved.cmp;
    S.mission = E.MISSIONS.some(m => m.id === saved.mission) ? saved.mission : null;
    if (saved.best) S.best = { quiz: saved.best.quiz || 0, hl: saved.best.hl || 0, missions: saved.best.missions || {} };
    fillPhrases();
    setPhrase(E.PHRASES[saved.phrase] ? saved.phrase : 'riff');
    $('#sources').innerHTML = E.SOURCES.map(s => '<li><a href="' + esc(s[1]) + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a></li>').join('');
    bindTransport(); bindBoard(); bindDialog(); bindCatalog(); bindCompare(); bindGame();
    A.setBoard(S.board);
    window.addEventListener('hashchange', route);
    route(); updateNow();
    requestAnimationFrame(drawScope);
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ board: S.board, saved: S.saved, cmp: S.cmp, mission: S.mission, best: S.best, phrase: S.phrase }));
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
