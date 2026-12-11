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
  const fmtLoop = v => (v == null || v === false ? 'なし' : v === true ? 'あり' : v >= 7200 ? +(v / 3600).toFixed(1) + '時間' : v >= 120 && v % 60 === 0 ? v / 60 + '分' : v + '秒');
  const yn = v => (v === true ? 'あり' : v === false ? 'なし' : v == null ? '—' : v);
  const isC = m => m.kind === 'compact';
  const kindOf = m => (isC(m) ? 'compact' : 'multi');
  const isDig = m => !isC(m) || /デジタル/.test(m.circuit || '');
  const shortFull = m => String(m.full || '').replace(/（.*?）/g, '').trim();
  const TIER_RANK = { none: 0, classic: 1, mlir: 2, flagship: 3, dna: 4 };
  const SHAPE_W = { ms: 96, lp: 180, g1: 150, g2: 190, g6: 318, g11: 384, neurig: 206, boss: 92, ts: 96, box: 80, mxr: 72, muff: 120, mini: 56, wah: 110 };
  const SHAPE_H = { ms: 152, lp: 152, g1: 128, g2: 140, g6: 166, g11: 186, neurig: 118, boss: 160, ts: 150, box: 140, mxr: 124, muff: 150, mini: 104, wah: 190 };
  const pedalW = m => SHAPE_W[m.shape] + (m.exp && (m.shape === 'g1' || m.shape === 'g2') ? 56 : 0);
  const zoomFit = (m, w, h, cap) => Math.min(cap || 1, w / pedalW(m), h / SHAPE_H[m.shape]);
  const instrOf = m => (m.group === 'bass' || m.group === 'c_bass' || m.id === 'ms60bp' ? 'bass' : m.group === 'aco' ? 'acoustic' : 'electric');
  // 試奏で鳴らす楽器。アコシミュ（AC-3）はエレキを入れて使うペダル
  function instrFor(m, ph, explicit) {
    if (m.lib && m.lib.indexOf('acosim') >= 0) return 'electric';
    if (isC(m)) return explicit ? E.PHRASES[ph].instr : instrOf(m);
    return instrOf(m) === 'electric' ? E.PHRASES[ph].instr : instrOf(m);
  }
  function textOn(hex) {
    const n = parseInt(String(hex).slice(1), 16); if (isNaN(n)) return '#f5f5f5';
    const ch = s => { s /= 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
    const L = 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
    return L > 0.25 ? '#151515' : '#f5f5f5';
  }

  /* ---------- 状態と保存 ---------- */
  const KEY = 'efl.v2', OLD_KEY = 'efl.v1';
  const S = { board: null, saved: [], cmp: ['bd2', 'sd1', 'ts9'], mission: null, best: { quiz: 0, hl: 0, missions: {} },
    sel: null, view: 'board', aud: null, undo: null, cat: 'compact', brand: 'all', sort: 'price', q: '', phrase: 'riff',
    quiz: null, hl: null, shape: null };
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify({ board: S.board, saved: S.saved, cmp: S.cmp, mission: S.mission, best: S.best, phrase: S.phrase })); } catch (e) { /* 保存できない環境 */ }
  }
  function loadSaved() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return s; } catch (e) { /* 壊れたデータ */ }
    // 旧版（ZOOMだけの版）からは、保存したボードと記録だけ引き継ぐ
    try { const o = JSON.parse(localStorage.getItem(OLD_KEY)); if (o) return { saved: o.saved, best: o.best, phrase: o.phrase }; } catch (e) { /* 壊れたデータ */ }
    return {};
  }
  function cleanBoard(b) {
    if (!b || !Array.isArray(b.pedals)) return null;
    b.pedals = b.pedals.filter(p => p && E.byId(p.model)).map(p => {
      const m = E.byId(p.model);
      p.uid = p.uid || uid(); p.on = p.on !== false; p.exp = typeof p.exp === 'number' ? p.exp : 0.5;
      if (isC(m)) {
        const mi = m.modes && p.mode >= 0 && p.mode < m.modes.length ? p.mode | 0 : 0;
        const prev = (p.blocks || [])[0], vals = {};
        if (prev && prev.v) m.knobs.forEach(k => { if (typeof prev.v[k.k] === 'number') vals[k.k] = prev.v[k.k]; });
        if (prev && prev.v && typeof prev.v.pos === 'number') vals.pos = prev.v.pos;
        p.mode = mi; p.blocks = [E.blockFor(m, mi, vals)];
      } else {
        p.blocks = (p.blocks || []).filter(x => x && E.FX[x.fx]).map(x => ({ fx: x.fx, on: x.on !== false, v: Object.assign({}, E.FX[x.fx].def, x.v || {}) }));
      }
      return p;
    });
    b.name = String(b.name || 'マイボード').slice(0, 40);
    return b;
  }
  function newPedal(id, pi) {
    const m = E.byId(id), pr = m.presets[pi || 0] || m.presets[0];
    const p = { uid: uid(), model: id, on: true, exp: 0.5, preset: pr ? pr.name : '',
      blocks: pr ? pr.blocks.map(b => ({ fx: b.fx, on: true, o: b.o, v: Object.assign({}, E.FX[b.fx].def, b.v) })) : [] };
    if (isC(m)) { p.mode = pr && pr.mode ? pr.mode : 0; p.blocks = [E.blockFor(m, p.mode)]; }
    return p;
  }
  const exampleBoard = ex => ({ name: ex.name, pedals: ex.pedals.map(x => newPedal(x.m, x.p)) });
  function defaultBoard() { const b = exampleBoard(E.EXAMPLE_BOARDS[0]); b.name += '（例）'; return b; }
  function sync() { A.setBoard(S.board); store(); }

  /* ---------- ペダルの絵 ---------- */
  const PAIRS = [['LOW', 'HIGH', 'LO/HI'], ['BASS', 'TREBLE', 'B/T'], ['MIDDLE', 'MID FREQ', 'MID'], ['LOW FILTER', 'HIGH FILTER', 'FILTER']];
  function knobGroups(m) {
    const ks = m.knobs, out = [];
    for (let i = 0; i < ks.length; i++) {
      const nx = ks[i + 1];
      const pr = ks.length > 4 && nx && PAIRS.find(q => q[0] === ks[i].n && q[1] === nx.n);
      if (pr) { const g = [ks[i], nx]; g.label = pr[2]; out.push(g); i++; } else out.push([ks[i]]);
    }
    return out;
  }
  const kpos = (k, v) => { const x = typeof v === 'number' ? v : 0.5; return Math.max(0, Math.min(1, k.inv ? 1 - x : x)); };
  const rot = pos => (-135 + 270 * pos).toFixed(0) + 'deg';
  function compactHTML(m, p, opt) {
    const on = p ? p.on : true;
    const v = (p && p.blocks[0] ? p.blocks[0].v : m.presets[0].blocks[0].v) || {};
    const t = m.label || textOn(m.color), st = opt.static;
    const sw = (cls, inner) => (st ? '<span class="' + cls + '">' + (inner || '') + '</span>' :
      '<button class="' + cls + '" type="button" data-act="fs" aria-label="' + esc(m.name) + ' オン／オフ">' + (inner || '') + '</button>');
    const mode = m.modes ? m.modes[(p && p.mode) || 0] : null;
    let ctl;
    if (m.sliders) ctl = '<div class="cp-sl">' + m.knobs.map(k => '<span data-k="' + k.k + '" style="--p:' + kpos(k, v[k.k]).toFixed(2) + '"><i></i></span>').join('') + '</div>';
    else if (m.knobs.length) {
      const gs = knobGroups(m);
      const cw = (SHAPE_W[m.shape] - 16) / Math.max(1, gs.length);
      const sx = t => Math.max(0.55, Math.min(1, cw / (t.length * 3.5))).toFixed(2);
      ctl = '<div class="cp-kn n' + Math.min(gs.length, 4) + '">' + gs.map(g => { const lb = g.label || g[0].n; return '<span class="kn' + (g.length > 1 ? ' dual' : '') + '"><em style="--sx:' + sx(lb) + '">' + esc(lb) + '</em><span class="kb">' +
        g.map(k => '<i data-k="' + k.k + '" style="--r:' + rot(kpos(k, v[k.k])) + '"></i>').join('') + '</span></span>'; }).join('') + '</div>';
    } else if (m.tuner) ctl = '<div class="cp-tune">' + '<i></i>'.repeat(9) + '</div>';
    else if (m.looper) ctl = '<div class="cp-ring"></div>';
    else ctl = '<div class="cp-btns">' + (m.modes || []).map(x => '<i' + (x === mode ? ' class="a"' : '') + '></i>').join('') + '</div>';
    const boss = m.shape === 'boss';
    const name = '<div class="cp-name"><b>' + esc(boss ? shortFull(m) : m.name) + '</b><small>' + esc(boss ? m.name + (m.series === 'Waza Craft' ? ' 技' : '') : m.brand) + '</small>' +
      (mode ? '<span class="cp-mode">' + esc(mode.n.replace(/（.*?）/g, '')) + '</span>' : '') + '</div>';
    const style = '--c:' + m.color + ';--t:' + t + (m.shape === 'wah' ? ';--pos:' + (typeof v.pos === 'number' ? v.pos : 0.5) : '') + (opt.zoom ? ';zoom:' + opt.zoom : '');
    let inner;
    if (boss) inner = '<span class="led"></span>' + ctl + name + sw('cp-pedal', '<span class="pad"></span><span class="br">' + esc(m.brand) + '</span>');
    else if (m.shape === 'wah') inner = sw('cp-treadle', '<span class="pad"></span><b>' + esc(m.name) + '</b>') + '<span class="led"></span>';
    else if (m.shape === 'ts') inner = ctl + name + '<span class="led"></span>' + sw('cp-rect');
    else inner = ctl + name + '<span class="led"></span>' + sw('fsw');
    return '<div class="pd cp pd-' + m.shape + (on ? ' on' : '') + '" style="' + style + '">' + inner + '</div>';
  }
  function pedalHTML(m, p, opt) {
    opt = opt || {};
    if (isC(m)) return compactHTML(m, p, opt);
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
    $('#cmpPhrase').innerHTML = '<option value="">各機種のおすすめ</option>' + opts;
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
    const m = E.byId(id), pr = m.presets[pi] || m.presets[0];
    const ph = phrase || pr.phrase;
    const ins = instrFor(m, ph, !!phrase);
    S.aud = { m: id, p: m.presets.indexOf(pr) };
    A.audition(pr.blocks, m.tier, ph, { instr: ins });
    $('#phraseSel').value = ph; $('#instrSel').value = ins;
    updateNow();
  }
  function auditionBlocks(label, blocks, tier, ph, ins) {
    A.init();
    S.aud = { custom: label };
    A.audition(blocks, tier, ph, { instr: ins });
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
    setInterval(() => {
      const inOn = A.inputOn(), et = $('#edTune');
      if (!inOn && !et) return;
      const live = A.ready() && (inOn || A.isPlaying());
      const pz = live ? A.detectPitch() : null;
      const txt = pz ? pz.note + ' ' + (pz.cents >= 0 ? '+' : '') + pz.cents + '¢' : '…';
      if (inOn) $('#tuner').textContent = txt;
      if (et) et.textContent = live ? txt : '—';
    }, 140);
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
  function knobText(m, k, v) {
    if (m.sliders) { const db = (v - 0.5) * 30; return (db > 0.05 ? '+' : db < -0.05 ? '−' : '') + Math.abs(db).toFixed(1) + 'dB'; }
    return (kpos(k, v) * 10).toFixed(1);
  }
  function edHead(m, p, idx, extra) {
    return '<div class="row"><button class="btn" type="button" data-act="mv" data-d="-1" ' + (idx === 0 ? 'disabled' : '') + ' aria-label="左へ">←</button>' +
      '<button class="btn" type="button" data-act="mv" data-d="1" ' + (idx === S.board.pedals.length - 1 ? 'disabled' : '') + ' aria-label="右へ">→</button>' +
      '<button class="btn' + (p.on ? ' on' : '') + '" type="button" data-act="pon">' + (p.on ? 'オン' : 'バイパス中') + '</button>' + (extra || '') +
      '<button class="btn" type="button" data-act="detail">詳細</button><button class="btn" type="button" data-act="rm">外す</button></div>';
  }
  function renderCompactEditor(p, m, idx) {
    const b = p.blocks[0], v = b.v;
    let h = '<div class="ehead"><h3>' + esc(m.name) + ' <span class="grp">' + esc(m.brand) + '・' + E.GROUPS[m.group].short + '・' + yen(m.jpy) + (m.est ? '*' : '') + '</span></h3>' +
      edHead(m, p, idx, '<button class="btn" type="button" data-act="solo">単体で鳴らす</button>') + '</div>';
    h += '<p class="tier">' + esc([shortFull(m), m.circuit, m.series, m.bypass, m.power].filter(Boolean).join('｜')) + '</p>';
    if (m.modes) h += '<div class="modes" role="group" aria-label="モード">' + m.modes.map((x, i) => '<button class="btn" type="button" data-act="mode" data-i="' + i + '" aria-pressed="' + ((p.mode || 0) === i) + '">' + esc(x.n) + '</button>').join('') + '</div>';
    if (m.knobs.length) h += '<div class="ck-grid">' + m.knobs.map(k => '<label class="ck"><span class="ckn">' + esc(k.n) + '</span><input type="range" min="0" max="1" step="0.01" value="' + kpos(k, v[k.k]).toFixed(2) + '" data-act="ck" data-k="' + k.k + '" aria-label="' + esc(k.n) + '"><output>' + knobText(m, k, v[k.k]) + '</output></label>').join('') + '</div>';
    else if (!m.modes) h += '<p class="muted" style="font-size:14px;margin:4px 0 10px">つまみはありません（フットスイッチだけで操作）。</p>';
    if (m.exp) h += '<div class="exp"><span>ペダルの踏み込み（かかと → つま先）</span><input type="range" min="0" max="1" step="0.01" value="' + (typeof v.pos === 'number' ? v.pos : p.exp) + '" data-act="exp" aria-label="ペダルの踏み込み"></div>';
    if (m.tuner) h += '<div class="tunebox"><span class="tuner" id="edTune">—</span><span class="muted" style="font-size:13px">「単音リード」を再生するか、自分のギター入力をオンにすると音名が出ます。</span></div>';
    if (m.looper) h += '<p class="muted" style="font-size:14px;margin:6px 0">ルーパーは右の「ルーパー」で録音・重ね録りできます（最大 ' + fmtLoop(m.looper) + '）。</p>';
    h += '<p class="hint" style="margin:6px 0 4px">' + esc(m.tone) + '</p>';
    const rv = m.rivals.map(E.byId).filter(Boolean);
    if (rv.length) {
      h += '<div class="rvhead"><h4>ライバルと比べる</h4><button class="btn" type="button" data-act="cmp3">3台を比較画面で</button></div><div class="rivals">' + rv.map(r => {
        const d = r.jpy - m.jpy;
        return '<div class="rv"><div class="rv-h"><b>' + esc(r.name) + '</b><span class="grp">' + esc(r.brand + ' ' + (isC(r) ? shortFull(r) : E.GROUPS[r.group].name)) + '</span><span class="bv">' + yen(r.jpy) + (r.est ? '*' : '') + '（' + (d >= 0 ? '+' : '−') + yen(Math.abs(d)) + '）</span></div>' +
          '<div class="diff">' + diffBody(m, r) + '</div>' +
          '<div class="row"><button class="btn" type="button" data-act="tryr" data-id="' + r.id + '">試奏</button><button class="btn" type="button" data-act="swap" data-id="' + r.id + '">このペダルと入れ替える</button></div></div>';
      }).join('') + '</div>';
    }
    return h;
  }
  function renderEditor() {
    const el = $('#editor'), p = selPedal();
    if (!p) {
      el.innerHTML = '<h3>ペダルを調整</h3><p class="muted">ボード上のペダルをタップすると、つまみ（実機と同じ名前）やモードを調整できます。ライバル機との違いもここに出ます。ペダルを踏む（下のスイッチ部分をタップ）とオン／オフ。ドラッグで順番を入れ替えられます。</p>' +
        (S.board.pedals.length ? '' : '<p><button class="btn pri" type="button" data-act="add">＋ 最初のペダルを追加</button></p>');
      return;
    }
    const m = E.byId(p.model), idx = S.board.pedals.indexOf(p);
    if (isC(m)) { el.innerHTML = renderCompactEditor(p, m, idx); return; }
    const max = m.simul || 6;
    let h = '<div class="ehead"><h3>' + esc(m.name) + ' <span class="grp">' + E.GROUPS[m.group].name + '・' + yen(m.jpy) + (m.est ? '*' : '') + '</span></h3>' + edHead(m, p, idx) + '</div>';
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
    const c = {}, ms = S.board.pedals.map(p => E.byId(p.model));
    ms.forEach(m => Object.assign(c, E.caps(m)));
    if (ms.length && ms.every(m => m.group === 'ms')) c.msOnly = true;
    if (ms.length && ms.every(isC)) c.compactOnly = true;
    const boss = ms.filter(m => m.brand === 'BOSS');
    if (boss.length && boss.every(m => m.series === 'Waza Craft')) c.wazaOnly = true;
    if (ms.filter(m => E.caps(m).drive).length >= 2) c.drive2 = true;
    return c;
  }
  function powerBox(ms) {
    if (!ms.length) return '';
    const n = ms.length, bat = ms.filter(m => m.battery).length, dig = ms.filter(isDig).length;
    return '<div class="tool"><h4>電源とケーブル</h4><ul class="plist">' +
      '<li>ACアダプター／パワーサプライの出力：<b>' + n + '口</b>（多くは9V。必要な電流は機種ごとに確認）</li>' +
      '<li>電池でも動く：<b>' + bat + ' / ' + n + '台</b>' + (dig && bat ? '。デジタル回路の機種は電池の減りが早め' : '') + '</li>' +
      '<li>パッチケーブル <b>' + Math.max(0, n - 1) + '本</b>＋シールド 2本（ギター→ボード、ボード→アンプ）</li></ul></div>';
  }
  function multiAlt(ms) {
    const cs = ms.filter(isC); if (cs.length < 2) return '';
    const cc = {}; cs.forEach(m => Object.assign(cc, E.caps(m)));
    const keys = ['drive', 'amp', 'dyn', 'filter', 'mod', 'pitch', 'delay', 'reverb', 'looper'].filter(k => cc[k]);
    if (!keys.length) return '';
    const alt = E.MODELS.filter(m => !isC(m) && m.group !== 'aco').filter(m => { const c = E.caps(m); return keys.every(k => c[k]) && (!cc.bass || c.bass); }).sort((a, b) => a.jpy - b.jpy)[0];
    if (!alt) return '';
    const sum = cs.reduce((s, m) => s + m.jpy, 0), d = sum - alt.jpy;
    return '<div class="tool"><h4>マルチ1台で置き換えると？</h4><p class="muted" style="margin:0;font-size:14px">このボードのコンパクト' + cs.length + '台（' + yen(sum) + '）と同じ種類のエフェクトは、ZOOM <b>' + esc(alt.name) + '</b>（' + yen(alt.jpy) + (alt.est ? '*' : '') + '）1台でもそろいます。' +
      (d > 0 ? yen(d) + '安くなる代わりに、' : d < 0 ? yen(-d) + '高くなり、' : '') + (alt.simul ? '同時に使えるのは' + alt.simul + '個まで、' : '') + '操作は画面とつまみの切り替えになります。コンパクトは1台ずつの音の個性と、つまみを直接回せる手軽さが強みです。</p>' +
      '<div class="row" style="margin-top:8px"><button class="btn" type="button" data-act="try" data-id="' + alt.id + '">' + esc(alt.name) + 'を試奏</button><button class="btn" type="button" data-act="detail" data-id="' + alt.id + '">詳細</button></div></div>';
  }
  function renderSummary() {
    const ms = S.board.pedals.map(p => E.byId(p.model));
    const total = ms.reduce((s, m) => s + m.jpy, 0), maxJ = Math.max(1, ...ms.map(m => m.jpy));
    const caps = boardCaps();
    let h = '';
    if (S.mission) h += missionBox(caps, total);
    h += '<h3>ボードの合計</h3><div class="sum-total"><span class="big">' + yen(total) + '</span><span class="muted">' + ms.length + '台' + (ms.some(m => m.est) ? '・* 推定価格を含む' : '') + '</span></div>';
    if (ms.length) h += '<div class="bars">' + ms.map(m => '<div class="bar-row"><span class="bl"><i class="sw" style="background:' + m.color + '"></i>' + esc(m.name) + '</span><span class="bt"><span class="bf" style="width:' + (m.jpy / maxJ * 100).toFixed(1) + '%"></span></span><span class="bv">' + yen(m.jpy) + (m.est ? '*' : '') + '</span></div>').join('') + '</div>';
    const keys = ['tuner', 'dyn', 'drive', 'amp', 'filter', 'mod', 'pitch', 'delay', 'reverb', 'looper', 'rhythm', 'exp', 'usbAudio', 'ir'];
    h += '<h4 style="margin:6px 0 0;font:700 18px var(--disp)">このボードでできること</h4><div class="caps">' + keys.map(k => '<span class="cap-chip' + (caps[k] ? ' y' : '') + '">' + E.CAP_LABEL[k] + '</span>').join('') + '</div>';
    h += powerBox(ms) + multiAlt(ms);
    h += '<div class="tool" id="looperBox"></div><div class="tool" id="rhythmBox"></div>';
    $('#summary').innerHTML = h;
    renderLooper(); renderRhythm();
  }
  function renderLooper() {
    const box = $('#looperBox'); if (!box) return;
    const ms = S.board.pedals.map(p => E.byId(p.model)).filter(m => m.looper);
    if (!ms.length) { box.innerHTML = '<h4>ルーパー</h4><p class="muted" style="margin:0;font-size:14px">ルーパー付きの機種（RC-1、RC-5、Ditto Looper、DD-8、G1 FOUR など）をボードに入れると、ここで録音・重ね録りができます。</p>'; return; }
    const best = ms.reduce((a, m) => (loopSec(m) > loopSec(a) ? m : a));
    const cap = Math.min(loopSec(best), 180);
    A.setLooperMax(cap);
    const info = A.ready() ? A.looperInfo() : { state: 'empty', sec: 0, rec: 0 };
    const label = { empty: '● 録音', rec: '録音終了して再生', play: '＋ 重ね録り', dub: '重ね録り終了', stopped: '▶ ループ再生' }[info.state];
    const st = { empty: '待機中', rec: '録音中 ' + info.rec.toFixed(1) + '秒', play: 'ループ再生中（' + info.sec.toFixed(1) + '秒）', dub: '重ね録り中', stopped: '停止中（' + info.sec.toFixed(1) + '秒）' }[info.state];
    box.innerHTML = '<h4>ルーパー（' + esc(best.name) + '：最大 ' + fmtLoop(best.looper) + '）</h4>' +
      '<p class="muted" style="margin:0 0 8px;font-size:14px">フレーズを鳴らしながら「録音」→もう一度押すとループ再生。別の音に替えて重ね録りできます。' + (loopSec(best) > 180 ? 'アプリ内では最大3分まで。' : '') + '</p>' +
      '<div class="row"><span class="lstate' + (info.state === 'rec' || info.state === 'dub' ? ' rec' : '') + '">' + st + '</span></div>' +
      '<div class="row" style="margin-top:8px"><button class="btn pri" type="button" data-lp="main">' + label + '</button><button class="btn" type="button" data-lp="stop">停止</button><button class="btn" type="button" data-lp="clear">消去</button></div>';
  }
  function renderRhythm() {
    const box = $('#rhythmBox'); if (!box) return;
    const ms = S.board.pedals.map(p => E.byId(p.model)).filter(m => m.rhythm);
    if (!ms.length) { box.innerHTML = '<h4>リズム</h4><p class="muted" style="margin:0;font-size:14px">リズム機能のある機種（RC-5、G1 FOUR、G6 など）を入れると、ドラムに合わせて弾けます。</p>'; if (A.ready() && A.rhythmOn()) A.setRhythm(false); return; }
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
  function setArt(p, m, k, pos) {
    $$('#board .slot[data-uid="' + p.uid + '"] [data-k="' + k + '"]').forEach(el => {
      if (m.sliders) el.style.setProperty('--p', pos.toFixed(2)); else el.style.setProperty('--r', rot(pos));
    });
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
    bd.addEventListener('keydown', e => { const slot = e.target.closest('.slot'); if (slot && e.target === slot && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); S.sel = slot.dataset.uid; renderBoard(); renderEditor(); } });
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
      else if (act === 'mode') {
        const mi = +t.dataset.i, vals = {};
        m.knobs.forEach(k => { vals[k.k] = p.blocks[0].v[k.k]; });
        if (typeof p.blocks[0].v.pos === 'number') vals.pos = p.blocks[0].v.pos;
        p.mode = mi; p.preset = m.modes[mi].n; p.blocks = [E.blockFor(m, mi, vals)];
        if (S.aud && S.aud.custom) { sync(); renderBoardView(); auditionBlocks(m.name + '（今の設定）', p.blocks, m.tier, m.phrase, instrFor(m, m.phrase)); return; }
      }
      else if (act === 'solo') { auditionBlocks(m.name + '（今の設定）', p.blocks, m.tier, m.phrase, instrFor(m, m.phrase)); return; }
      else if (act === 'tryr') { audition(t.dataset.id, 0); return; }
      else if (act === 'swap') {
        remember();
        const n = newPedal(t.dataset.id, 0); n.on = p.on;
        S.board.pedals.splice(S.board.pedals.indexOf(p), 1, n); S.sel = n.uid;
      }
      else if (act === 'cmp3') {
        const ids = [m.id].concat(m.rivals.filter(E.byId)).slice(0, 3);
        S.cmp.forEach(x => { if (ids.length < 3 && ids.indexOf(x) < 0) ids.push(x); });
        S.cmp = ids; store(); location.hash = '#compare'; return;
      }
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
      const m = E.byId(p.model);
      if (t.dataset.act === 'ck') {
        const k = m.knobs.find(x => x.k === t.dataset.k); if (!k) return;
        const pos = +t.value, v = k.inv ? 1 - pos : pos;
        p.blocks[0].v[k.k] = v;
        if (A.ready()) { if (S.aud && S.aud.custom && A.inAudition()) A.setBlock('_aud', 0, { [k.k]: v }); A.setBlock(p.uid, 0, { [k.k]: v }); }
        const o = t.parentNode.querySelector('output'); if (o) o.textContent = knobText(m, k, v);
        setArt(p, m, k.k, pos); store();
      } else if (t.dataset.act === 'bv') { const i = +t.closest('.fxrow').dataset.i, k = t.dataset.k, v = +t.value; p.blocks[i].v[k] = v; A.setBlock(p.uid, i, { [k]: v }); store(); }
      else if (t.dataset.act === 'exp') {
        const v = +t.value; p.exp = v;
        p.blocks.forEach((b, i) => { if (b.fx === 'wah' || b.fx === 'vol') { b.v.pos = v; A.setBlock(p.uid, i, { pos: v }); if (S.aud && S.aud.custom && A.inAudition()) A.setBlock('_aud', i, { pos: v }); } });
        $$('.fxrow', ed).forEach(r => { const b = p.blocks[+r.dataset.i]; if (b && (b.fx === 'wah' || b.fx === 'vol')) { const s = r.querySelector('[data-k=pos]'); if (s) s.value = v; } });
        const pd = $('#board .slot[data-uid="' + p.uid + '"] .pd'); if (pd && isC(m)) pd.style.setProperty('--pos', v);
        store();
      }
    });
    const sm = $('#summary');
    sm.addEventListener('click', e => {
      const lp = e.target.closest('[data-lp]');
      if (lp) { A.looper(lp.dataset.lp); renderLooper(); return; }
      if (e.target.closest('[data-act=mquit]')) { S.mission = null; store(); renderSummary(); return; }
      const t = e.target.closest('[data-act=try],[data-act=detail]');
      if (t) { if (t.dataset.act === 'try') audition(t.dataset.id, 0); else openDetail(t.dataset.id); return; }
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
    dlg.scrollTop = 0;
  }
  function closeDlg() { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } }
  const searchText = m => [m.name, m.full, m.brand, E.GROUPS[m.group].name, m.series, m.circuit, m.fxs, m.display, m.tone, (m.features || []).join(' ')].filter(Boolean).join(' ').toLowerCase();
  function openPicker() {
    const groups = Object.keys(E.GROUPS).map(g => {
      const list = E.MODELS.filter(m => m.group === g).sort((a, b) => a.jpy - b.jpy);
      return '<section class="pk-g"><h3>' + E.GROUPS[g].name + '</h3><div class="pick">' + list.map(m => '<div class="pick-row" data-s="' + esc(searchText(m)) + '"><div><b>' + esc(m.name) + '</b> <span class="bv">' + yen(m.jpy) + (m.est ? '*' : '') + '</span>' +
        '<small>' + esc((isC(m) ? m.brand + ' ' + shortFull(m) + '・' : '') + m.features.slice(0, isC(m) ? 2 : 3).join('・')) + '</small></div>' +
        '<button class="btn" type="button" data-act="try" data-id="' + m.id + '">試奏</button><button class="btn pri" type="button" data-act="addm" data-id="' + m.id + '">追加</button></div>').join('') + '</div></section>';
    }).join('');
    openDlg('ボードにペダルを追加', '<input type="search" id="pickQ" class="pk-q" placeholder="機種名・メーカー・種類で検索（例：BOSS、ディレイ、Waza）" aria-label="ペダルを検索"><p class="muted pk-none" hidden>当てはまる機種がありません。</p>' + groups);
  }
  function filterPicker(q) {
    q = q.trim().toLowerCase();
    let any = false;
    $$('.pk-g', dlg).forEach(sec => {
      let n = 0;
      $$('.pick-row', sec).forEach(r => { const ok = !q || r.dataset.s.indexOf(q) >= 0; r.hidden = !ok; if (ok) n++; });
      sec.hidden = !n; if (n) any = true;
    });
    const none = $('.pk-none', dlg); if (none) none.hidden = any;
  }
  function specCell(m, row) {
    if (row.only && row.only !== kindOf(m)) return '—';
    const raw = row.k ? m[row.k] : undefined;
    const uns = row.k && (m.unsure || []).indexOf(row.k) >= 0;
    let t = uns && raw == null ? '未公表' : row.f(m);
    if (t == null || t === '') t = '—';
    return esc(t) + (uns ? ' <span class="unsure">要確認</span>' : '');
  }
  const SPEC = [
    { n: '価格（税込の目安）', k: 'jpy', f: m => yen(m.jpy) + (m.est ? ' *' : ''), best: 'min', v: m => m.jpy },
    { n: '価格の根拠', f: m => m.priceSrc },
    { n: 'メーカー', f: m => m.brand },
    { n: '種類', f: m => E.GROUPS[m.group].name + (isC(m) ? '（コンパクト）' : '') },
    { n: '正式名', only: 'compact', f: m => m.full },
    { n: '米国価格', only: 'multi', f: m => (m.usd ? '$' + m.usd : '—') },
    { n: '発売', f: m => m.year + '年' },
    { n: 'つまみ', only: 'compact', k: 'knobs', f: m => (m.knobs.length ? m.knobs.map(k => k.n).join('・') : 'なし（スイッチで操作）'), best: 'max', v: m => (m.knobs ? m.knobs.length : 0) },
    { n: 'モード', only: 'compact', k: 'modes', f: m => (m.modes ? m.modes.map(x => x.n).join('／') : 'なし'), best: 'max', v: m => (m.modes ? m.modes.length : 0) },
    { n: '回路', only: 'compact', f: m => m.circuit },
    { n: 'シリーズ', only: 'compact', f: m => m.series || '—' },
    { n: 'バイパス', only: 'compact', k: 'bypass', f: m => m.bypass },
    { n: 'ステレオ出力', only: 'compact', k: 'stereo', f: m => yn(!!m.stereo) },
    { n: 'タップテンポ', only: 'compact', f: m => m.tap || 'なし' },
    { n: 'エフェクト数', only: 'multi', k: 'fx', f: m => m.fx, best: 'max', v: m => m.fxN },
    { n: 'アンプ／プリアンプ', only: 'multi', k: 'amps', f: m => m.amps },
    { n: 'アンプ方式', only: 'multi', f: m => E.TIERS[m.tier].name, best: 'max', v: m => TIER_RANK[m.tier] },
    { n: '同時使用', only: 'multi', k: 'simul', f: m => (m.simul ? m.simul + (m.simulNote ? '（' + m.simulNote + '）' : '') : null), best: 'max', v: m => m.simul || 0 },
    { n: 'パッチメモリー', only: 'multi', k: 'patches', f: m => m.patches },
    { n: 'ルーパー', k: 'looper', f: m => fmtLoop(m.looper), best: 'max', v: loopSec },
    { n: 'リズム', k: 'rhythm', f: m => (m.rhythm ? m.rhythm + '種類' : 'なし') },
    { n: 'エクスプレッションペダル', k: 'exp', f: m => (isC(m) ? (m.exp ? 'ペダル型（踏んで操作）' : 'なし') : m.exp ? '内蔵' : 'なし') },
    { n: 'ディスプレイ', only: 'multi', f: m => m.display },
    { n: 'USBオーディオ', only: 'multi', k: 'usbAudio', f: m => yn(m.usbAudio) },
    { n: 'IR読込', only: 'multi', k: 'ir', f: m => yn(m.ir) },
    { n: 'FXループ', only: 'multi', k: 'fxloop', f: m => yn(m.fxloop) },
    { n: 'Bluetooth', only: 'multi', k: 'bt', f: m => yn(m.bt) },
    { n: '電源', k: 'battery', f: m => m.power },
    { n: '重さ・サイズ', only: 'multi', f: m => [m.weight ? m.weight + 'g' : '', m.size || ''].filter(Boolean).join('・') || '—' }
  ];
  function gains(a, b) {
    const o = [];
    const nm = m => (m.modes ? m.modes.length : 0);
    if (isC(b)) {
      if (isC(a) && nm(b) > nm(a)) o.push(nm(a) ? 'モード ' + nm(a) + '→' + nm(b) + '種' : 'モード切替（' + nm(b) + '種）');
      if (isC(a) && b.knobs.length > a.knobs.length) o.push('つまみ ' + a.knobs.length + '→' + b.knobs.length + '個');
      if (/^アナログ/.test(b.circuit || '') && isDig(a)) o.push('アナログ回路');
      if (b.series === 'Waza Craft' && a.series !== 'Waza Craft') o.push('技 Waza Craft仕様');
      if (b.tap && !a.tap) o.push('タップテンポ');
      if (isC(a) && b.tuner && !a.tuner) o.push('チューナー');
    }
    if ((isC(a) || isC(b)) && b.stereo && !a.stereo) o.push('ステレオ出力');
    if (b.exp && !a.exp) o.push(isC(b) ? 'ペダル操作（ワウ）' : 'エクスプレッションペダル');
    if (/タッチ/.test(b.display || '') && !/タッチ/.test(a.display || '')) o.push('タッチスクリーン');
    if (b.usbAudio && !a.usbAudio) o.push('USBオーディオ');
    if (b.ir && !a.ir) o.push('IR読込');
    if (b.fxloop && !a.fxloop) o.push('FXループ');
    if (b.bt && !a.bt) o.push('Bluetooth');
    if (b.midi && !a.midi) o.push('MIDI');
    if (b.battery && !a.battery) o.push('電池駆動');
    if (b.rhythm && !a.rhythm) o.push('リズム');
    if (loopSec(b) > loopSec(a)) o.push(a.looper ? 'ルーパー ' + fmtLoop(a.looper) + '→' + fmtLoop(b.looper) : 'ルーパー（' + fmtLoop(b.looper) + '）');
    if ((b.simul || 0) > (a.simul || 0) && a.simul) o.push('同時使用 ' + a.simul + '→' + b.simul + '個');
    if (!isC(b) && b.fxN > a.fxN * 1.15) o.push('エフェクト ' + (isC(a) ? '1台分' : a.fxN + '種') + '→' + b.fxN + '種');
    if (!isC(b) && TIER_RANK[b.tier] > TIER_RANK[a.tier] && b.tier !== 'none') o.push('アンプ方式が「' + E.TIERS[b.tier].name + '」に');
    return o;
  }
  function diffBody(a, b) {
    const up = gains(a, b), down = gains(b, a);
    const note = a.vs && a.vs[b.id], rev = !note && b.vs && b.vs[a.id];
    return '<p>' + (note ? '<span class="vs">' + esc(note) + '</span><br>' : '') +
      (up.length ? '増えるもの：' + esc(up.join('、')) : '増える機能は特になし') + (down.length ? '<br><span class="muted">失うもの：' + esc(down.join('、')) + '</span>' : '') +
      (rev ? '<br><span class="muted">逆に ' + esc(b.name) + ' → ' + esc(a.name) + ' だと：' + esc(rev) + '</span>' : '') + '</p>';
  }
  function diffLine(a, b) {
    const d = b.jpy - a.jpy;
    return '<div class="dl"><p><b>' + esc(a.name) + ' → ' + esc(b.name) + '</b>（' + (d >= 0 ? '+' : '−') + yen(Math.abs(d)) + (a.est || b.est ? '・推定含む' : '') + '）</p>' + diffBody(a, b) + '</div>';
  }
  function openDetail(id) {
    const m = E.byId(id);
    if (isC(m)) { openDetailC(m); return; }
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
      '<h3 style="margin-top:16px">スペック</h3><div class="scroll"><table><tbody>' + SPEC.filter(r => !r.only || r.only === 'multi').map(r => '<tr><th>' + r.n + '</th><td>' + specCell(m, r) + '</td></tr>').join('') + '</tbody></table></div>';
    openDlg(esc(m.name) + ' <span class="grp">' + E.GROUPS[m.group].name + '・' + m.year + '年</span>', body);
  }
  function openDetailC(m) {
    const rv = m.rivals.map(E.byId).filter(Boolean);
    const knobs = m.knobs.length ? m.knobs.map(k => k.n).join('・') : 'なし';
    const body = '<div class="dshow">' + pedalHTML(m, null, { static: true, zoom: zoomFit(m, 560, 270, 1.7).toFixed(2) }) + '</div>' +
      '<div class="two"><div><div class="price">' + yen(m.jpy) + (m.est ? ' *' : '') + '<small>' + esc(m.priceSrc) + (m.src ? '　<a href="' + esc(m.src) + '" target="_blank" rel="noopener">価格.comで見る</a>' : '') + '</small></div>' +
      '<p class="muted" style="margin:8px 0 0">' + esc(m.brand + '　' + m.full) + '</p><p style="margin-top:4px">' + esc(m.tone) + '</p><div class="feat">' + m.features.map(f => '<span>' + esc(f) + '</span>').join('') + '</div>' +
      '<h3>いいところ</h3><ul class="pc">' + m.pros.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      '<h3 style="margin-top:10px">気になるところ</h3><ul class="pc">' + m.cons.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' +
      '<div><h3>' + (m.modes ? 'モードごとに試奏' : '試奏') + '</h3><div class="pick">' + m.presets.map((p, i) => '<div class="pick-row"><div><b style="font-size:18px">' + esc(p.name) + '</b><small>つまみ：' + esc(knobs) + '</small></div><button class="btn" type="button" data-act="try" data-id="' + m.id + '" data-p="' + i + '">試奏</button><span></span></div>').join('') + '</div>' +
      '<div class="row" style="margin:12px 0"><button class="btn pri" type="button" data-act="addm" data-id="' + m.id + '">ボードに追加</button><button class="btn" type="button" data-act="cmpm" data-id="' + m.id + '">比較に入れる</button></div>' +
      (rv.length ? '<h3>ライバルと比べると</h3><div class="diff">' + rv.map(r => diffLine(m, r) + '<div class="row"><button class="btn" type="button" data-act="try" data-id="' + r.id + '">' + esc(r.name) + 'を試奏</button><button class="btn" type="button" data-act="detail" data-id="' + r.id + '">' + esc(r.name) + 'の詳細</button></div>').join('') + '</div>' : '') + '</div></div>' +
      '<h3 style="margin-top:16px">スペック</h3><div class="scroll"><table><tbody>' + SPEC.filter(r => !r.only || r.only === 'compact').map(r => '<tr><th>' + r.n + '</th><td>' + specCell(m, r) + '</td></tr>').join('') + '</tbody></table></div>';
    openDlg(esc(m.name) + ' <span class="grp">' + esc(m.brand) + '・' + E.GROUPS[m.group].name + '・' + m.year + '年</span>', body);
  }
  function bindDialog() {
    dlg.addEventListener('click', e => {
      if (e.target === dlg) { closeDlg(); return; }
      const t = e.target.closest('[data-act]'); if (!t) return;
      const a = t.dataset.act, id = t.dataset.id;
      if (a === 'close') closeDlg();
      else if (a === 'addm') { addPedal(id, 0); closeDlg(); if (S.view !== 'board') location.hash = '#board'; }
      else if (a === 'try') audition(id, +(t.dataset.p || 0));
      else if (a === 'detail') openDetail(id);
      else if (a === 'cmpm') { if (S.cmp.indexOf(id) < 0) { S.cmp = [S.cmp[1], S.cmp[2], id]; store(); } closeDlg(); location.hash = '#compare'; }
    });
    dlg.addEventListener('input', e => { if (e.target.id === 'pickQ') filterPicker(e.target.value); });
  }

  /* ---------- 図鑑 ---------- */
  const BRANDS = Array.from(new Set(E.MODELS.map(m => m.brand)));
  function catIntro() {
    const cs = E.MODELS.filter(isC), by = {};
    cs.forEach(m => { by[m.brand] = (by[m.brand] || 0) + 1; });
    const br = Object.keys(by).sort((a, b) => by[b] - by[a]).map(b => b + ' ' + by[b]).join('・');
    return 'コンパクト' + cs.length + '台（' + br + '）と、ZOOMのマルチ' + (E.MODELS.length - cs.length) + '機種。カードの絵をタップすると詳しいスペックとライバル機との違い、「試奏」でその機種の音を鳴らします。';
  }
  function renderCatalog() {
    const chips = [['compact', 'コンパクト全部']].concat(E.COMPACT_GROUPS.map(g => [g, E.GROUPS[g].short]), [['multi', 'ZOOMマルチ全部']],
      Object.keys(E.GROUPS).filter(g => E.GROUPS[g].kind === 'multi').map(g => [g, E.GROUPS[g].short]), [['all', 'すべて']]);
    $('#catChips').innerHTML = chips.map(c => '<button class="chip" type="button" data-g="' + c[0] + '" aria-pressed="' + (S.cat === c[0]) + '">' + esc(c[1]) + '</button>').join('');
    const q = S.q.trim().toLowerCase();
    let list = E.MODELS.filter(m => (S.cat === 'all' || S.cat === kindOf(m) || m.group === S.cat) && (S.brand === 'all' || m.brand === S.brand) &&
      (!q || searchText(m).indexOf(q) >= 0));
    const sorters = { price: (a, b) => a.jpy - b.jpy, 'price-d': (a, b) => b.jpy - a.jpy, fx: (a, b) => b.fxN - a.fxN || a.jpy - b.jpy, simul: (a, b) => (b.simul || 0) - (a.simul || 0) || a.jpy - b.jpy, year: (a, b) => b.year - a.year || a.jpy - b.jpy, name: (a, b) => a.name.localeCompare(b.name) };
    list = list.sort(sorters[S.sort] || sorters.price);
    $('#catCount').textContent = list.length + '台';
    $('#cards').innerHTML = list.length ? list.map(m => {
      const z = zoomFit(m, 236, 150, isC(m) ? 1.25 : 1);
      const stats = isC(m) ?
        '<div><b>' + (m.knobs.length || '—') + '</b><span>つまみ</span></div><div><b>' + (m.modes ? m.modes.length : '—') + '</b><span>モード</span></div><div><b class="sm">' + esc(/^アナログ/.test(m.circuit) ? 'アナログ' : /MDP/.test(m.circuit) ? 'MDP' : 'デジタル') + '</b><span>回路</span></div><div><b>' + (m.battery === false ? '×' : (m.unsure || []).indexOf('battery') >= 0 ? '○?' : '○') + '</b><span>電池</span></div>' :
        '<div><b>' + m.fxN + (/以上|\+/.test(m.fx) ? '+' : '') + '</b><span>種類</span></div><div><b>' + (m.simul || '—') + '</b><span>同時</span></div><div><b>' + (m.ampsN || '—') + '</b><span>アンプ</span></div><div><b>' + (m.looper ? fmtLoop(m.looper) : 'なし') + '</b><span>ルーパー</span></div>';
      return '<article class="card"><div class="show" data-act="detail" data-id="' + m.id + '" role="button" tabindex="0" aria-label="' + esc(m.name) + 'の詳細">' + pedalHTML(m, null, { static: true, zoom: Math.abs(z - 1) > 0.01 ? z.toFixed(2) : 0 }) + '</div>' +
        '<div class="body"><div class="nm"><h3>' + esc(m.name) + '</h3><span class="grp">' + esc(m.brand) + '・' + E.GROUPS[m.group].short + '・' + m.year + '</span></div>' +
        (isC(m) ? '<p class="full">' + esc(m.full) + '</p>' : '') +
        '<div class="price">' + yen(m.jpy) + (m.est ? '*' : '') + '<small>' + esc(m.priceSrc) + '</small></div>' +
        '<div class="stats">' + stats + '</div>' +
        '<p class="tone">' + esc(m.tone) + '</p>' +
        '<div class="acts"><button class="btn pri" type="button" data-act="try" data-id="' + m.id + '">試奏</button><button class="btn" type="button" data-act="addm" data-id="' + m.id + '">ボードへ</button><button class="btn" type="button" data-act="cmpm" data-id="' + m.id + '">比較へ</button></div></div></article>';
    }).join('') : '<p class="muted">当てはまる機種がありません。検索語やメーカーを変えてみてください。</p>';
  }
  function bindCatalog() {
    $('#catIntro').textContent = catIntro();
    $('#catBrand').innerHTML = '<option value="all">すべてのメーカー</option>' + BRANDS.map(b => '<option value="' + esc(b) + '">' + esc(b) + '（' + E.MODELS.filter(m => m.brand === b).length + '）</option>').join('');
    $('#catChips').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) { S.cat = b.dataset.g; renderCatalog(); } });
    $('#catSort').addEventListener('change', e => { S.sort = e.target.value; renderCatalog(); });
    $('#catBrand').addEventListener('change', e => { S.brand = e.target.value; renderCatalog(); });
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
  const MULTI = E.MODELS.filter(m => !isC(m));
  const maxBy = f => Math.max(...MULTI.map(f));
  const P_MIN = Math.min(...MULTI.map(m => m.jpy)), P_MAX = Math.max(...MULTI.map(m => m.jpy));
  const AXES = [
    { n: '安さ', f: m => (Math.log(P_MAX) - Math.log(m.jpy)) / (Math.log(P_MAX) - Math.log(P_MIN)), l: m => yen(m.jpy) },
    { n: 'エフェクト数', f: m => m.fxN / maxBy(x => x.fxN), l: m => m.fx },
    { n: '同時使用', f: m => (m.simul || 0) / 14, l: m => (m.simul ? m.simul + '個' : '—') },
    { n: 'アンプ／IR', f: m => Math.min(1, (m.ampsN || 0) / 29 * 0.75 + (m.ir ? 0.15 : 0) + (m.tier === 'dna' ? 0.1 : 0)), l: m => m.amps },
    { n: 'ルーパー', f: m => (loopSec(m) ? Math.log10(loopSec(m)) / Math.log10(5400) : 0), l: m => fmtLoop(m.looper) },
    { n: '拡張性', f: m => Math.min(1, [m.usbAudio, m.ir, m.fxloop, m.bt, m.exp, m.battery, m.midi].filter(Boolean).length / 5), l: m => [m.usbAudio && 'USB', m.ir && 'IR', m.fxloop && 'FXループ', m.bt && 'BT', m.exp && 'ペダル', m.battery && '電池', m.midi && 'MIDI'].filter(Boolean).join('・') || '—' }
  ];
  const cmpModels = () => S.cmp.map(E.byId).filter(Boolean);
  const optName = m => (isC(m) ? m.name + '（' + m.brand + '）' : m.name);
  function renderCompare() {
    const opts = sel => Object.keys(E.GROUPS).map(g => '<optgroup label="' + E.GROUPS[g].name + '">' + E.MODELS.filter(m => m.group === g).map(m => '<option value="' + m.id + '"' + (m.id === sel ? ' selected' : '') + '>' + esc(optName(m)) + '</option>').join('') + '</optgroup>').join('');
    $('#cpick').innerHTML = S.cmp.map((id, i) => '<label><i class="sw s' + (i + 1) + '"></i><span class="sr">機種' + 'ABC'[i] + '</span><select data-i="' + i + '" aria-label="比較する機種' + 'ABC'[i] + '">' + opts(id) + '</select></label>').join('');
    const ms = cmpModels(), byP = ms.slice().sort((a, b) => a.jpy - b.jpy);
    const anyC = ms.some(isC);
    const lo = byP[0], hi = byP[byP.length - 1];
    $('#cmpTitle').textContent = lo === hi ? lo.name + ' を比較' : '最安は ' + lo.name + '、' + hi.name + ' との差は ' + yen(hi.jpy - lo.jpy);
    $('#cmpSub').textContent = anyC ? '3機種まで選べます。価格差の中身（増える機能・失う機能）、同じフレーズを通したときの音の形、スペックを並べて見られます。' :
      '3機種まで選べます。価格差の中身（増える機能・失う機能）、6項目のバランス、音の傾向を並べて見られます。';
    const maxP = Math.max(...ms.map(m => m.jpy));
    $('#cmpPrice').innerHTML = ms.map((m, i) => '<div class="bar-row"><span class="bl"><i class="sw s' + (i + 1) + '"></i>' + esc(m.name) + '</span><span class="bt"><span class="bf s' + (i + 1) + '" style="width:' + (m.jpy / maxP * 100).toFixed(1) + '%"></span></span><span class="bv">' + yen(m.jpy) + (m.est ? '*' : '') + '</span></div>').join('');
    $('#valueBox').hidden = anyC;
    $('#cmpQuick').hidden = !anyC;
    if (anyC) {
      const cell = (m, f) => (isC(m) ? f(m) : '—');
      $('#cmpQuickT').innerHTML = '<thead><tr><th>機種</th><th>回路</th><th>つまみ</th><th>モード</th><th>電池</th><th>ステレオ</th></tr></thead><tbody>' + ms.map((m, i) => '<tr><th><span class="bl"><i class="sw s' + (i + 1) + '"></i>' + esc(m.name) + '</span></th>' +
        '<td>' + esc(isC(m) ? m.circuit.replace('デジタル（MDP）', 'MDP') : 'デジタル') + '</td><td>' + esc(cell(m, x => x.knobs.length || '—')) + '</td><td>' + esc(isC(m) ? (m.modes ? m.modes.length : '—') : m.fxN + '種') + '</td>' +
        '<td>' + (m.battery ? '○' : '×') + '</td><td>' + esc(cell(m, x => (x.stereo ? '○' : '×'))) + '</td></tr>').join('') + '</tbody>';
    }
    $('#cmpNote').textContent = anyC ? '* は推定価格。価格は価格.comなどの掲載例で、販売店・時期で変わります。' : '* は推定価格。コスパは「エフェクト数 ÷ 価格」で、音の良さは含みません。';
    if (!anyC) {
      const val = m => m.fxN / (m.jpy / 10000), maxV = Math.max(...ms.map(val));
      $('#cmpValue').innerHTML = ms.map((m, i) => '<div class="bar-row"><span class="bl"><i class="sw s' + (i + 1) + '"></i>' + esc(m.name) + '</span><span class="bt"><span class="bf s' + (i + 1) + '" style="width:' + (val(m) / maxV * 100).toFixed(1) + '%"></span></span><span class="bv">' + val(m).toFixed(1) + '種</span></div>').join('');
    }
    $('#radarPanel').hidden = anyC; $('#shapePanel').hidden = !anyC;
    const legend = ms.map((m, i) => '<span><i class="sw s' + (i + 1) + '"></i>' + esc(m.name) + '</span>').join('');
    if (anyC) { $('#shapeLegend').innerHTML = legend + '<span><i class="sw dash"></i>原音（ペダルなし）</span>'; measureShape(); }
    else { $('#radarLegend').innerHTML = legend; drawRadar(); }
    let d = '';
    for (let i = 0; i < byP.length - 1; i++) d += diffLine(byP[i], byP[i + 1]);
    if (byP.length > 2) d += diffLine(byP[0], byP[byP.length - 1]);
    d += '<p class="muted" style="font-size:14px">音の傾向：' + ms.map(m => '<b style="font-size:16px">' + esc(m.name) + '</b>…' + esc(isC(m) ? m.tone : E.TIERS[m.tier].name)).join('　') + '</p>';
    $('#cmpDiff').innerHTML = d;
    $('#cmpListen').innerHTML = ms.map((m, i) => '<div class="lr"><span class="bl"><i class="sw s' + (i + 1) + '"></i>' + esc(m.name) + '</span><div class="row">' +
      m.presets.map((p, j) => '<button class="btn" type="button" data-act="try" data-id="' + m.id + '" data-p="' + j + '">' + esc(p.name) + '</button>').join('') + '</div></div>').join('');
    const rows = SPEC.filter(r => !r.only || ms.some(m => kindOf(m) === r.only));
    const best = {};
    rows.forEach((r, ri) => {
      if (!r.best) return;
      const rel = ms.filter(m => !r.only || kindOf(m) === r.only); if (rel.length < 2) return;
      const vals = rel.map(r.v), b = r.best === 'min' ? Math.min(...vals) : Math.max(...vals);
      if (vals.filter(v => v === b).length < vals.length) best[ri] = b;
    });
    $('#cmpTable').innerHTML = '<thead><tr><th>項目</th>' + ms.map((m, i) => '<th><span class="bl"><i class="sw s' + (i + 1) + '"></i>' + esc(m.name) + '</span></th>').join('') + '</tr></thead><tbody>' +
      rows.map((r, ri) => '<tr><th>' + r.n + '</th>' + ms.map(m => '<td' + (best[ri] != null && (!r.only || kindOf(m) === r.only) && r.v(m) === best[ri] ? ' class="best"' : '') + '>' + specCell(m, r) + '</td>').join('') + '</tr>').join('') + '</tbody>';
  }
  function drawRadar() {
    const svg = $('#radar'); if (!svg) return;
    const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H || S.view !== 'compare' || $('#radarPanel').hidden) return;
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

  /* 音の形：同じフレーズを各ペダルの「基本の音」に通して、周波数ごとの大きさを測る */
  const shapeCache = new Map();
  let shapeTok = 0, shapeGeo = null;
  const SHAPE_NOTE = '合成ギターで同じフレーズを各機種の「基本の音」に通して、このアプリ内で測ったイメージです（実機の測定値ではありません）。各機種のいちばん大きい帯域を0dBにそろえ、音色のバランスだけを比べています。';
  const fmtHz = f => (f < 1000 ? Math.round(f) + 'Hz' : (f / 1000).toFixed(f < 10000 ? 1 : 0) + 'kHz');
  const fmtDb = v => (v < -0.5 ? '−' + Math.abs(v).toFixed(0) : '0') + 'dB';
  function shapeKind(ms) { const k = instrFor(ms[0], ms[0].phrase || 'riff'); return ms.every(m => instrFor(m, m.phrase || 'riff') === k) ? k : 'electric'; }
  function measureShape() {
    const ms = cmpModels(), kind = shapeKind(ms), tok = ++shapeTok;
    const get = (key, blocks, tier) => {
      const kk = key + '|' + kind;
      if (!shapeCache.has(kk)) shapeCache.set(kk, A.measure(blocks, tier, kind).catch(err => { shapeCache.delete(kk); throw err; }));
      return shapeCache.get(kk);
    };
    $('#shapeNote').textContent = '測定中…';
    let all;
    try { all = Promise.all([get('_dry', [], 'none')].concat(ms.map(m => get(m.id, m.presets[0].blocks, m.tier)))); }
    catch (err) { all = Promise.reject(err); }
    all.then(r => {
      if (tok !== shapeTok) return;
      const norm = arr => { const mx = Math.max(...arr); return Array.from(arr, v => v - mx); };
      S.shape = { ids: ms.map(m => m.id), kind: kind, dry: norm(r[0]), ser: r.slice(1).map(norm) };
      $('#shapeNote').textContent = SHAPE_NOTE + (kind !== 'electric' ? '（音源：' + (kind === 'bass' ? 'ベース' : 'アコギ') + '）' : '');
      paintShape(); shapeTable();
    }).catch(() => { if (tok === shapeTok) $('#shapeNote').textContent = 'この環境では音の形を測れませんでした（ブラウザのオフライン音声処理が使えません）。'; });
  }
  function paintShape() {
    const svg = $('#shape'); if (!svg || !S.shape || S.view !== 'compare' || $('#shapePanel').hidden) return;
    const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
    const B = A.BANDS, n = B.length, sh = S.shape, ms = sh.ids.map(E.byId);
    const narrow = W < 480;
    const L = 40, R = narrow ? 12 : 104, T = 12, Bm = 28, pw = W - L - R, ph = H - T - Bm;
    const X = i => L + i / (n - 1) * pw;
    const lf0 = Math.log10(B[0]), lf1 = Math.log10(B[n - 1]);
    const XF = f => L + (Math.log10(f) - lf0) / (lf1 - lf0) * pw;
    const YMIN = -48, Y = db => T + Math.min(1, Math.max(0, db / YMIN)) * ph;
    let h = '';
    [0, -12, -24, -36, -48].forEach(d => { const y = Y(d).toFixed(1); h += '<line class="gl" x1="' + L + '" x2="' + (L + pw) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (L - 6) + '" y="' + (+y + 4) + '" text-anchor="end">' + (d ? '−' + (-d) : '0') + '</text>'; });
    [[100, '100Hz'], [1000, '1kHz'], [10000, '10kHz']].forEach(a => { const x = XF(a[0]).toFixed(1); h += '<line class="gl v" x1="' + x + '" x2="' + x + '" y1="' + T + '" y2="' + (T + ph) + '"/><text x="' + x + '" y="' + (H - 8) + '" text-anchor="middle">' + a[1] + '</text>'; });
    h += '<text x="' + (L - 6) + '" y="' + (H - 8) + '" text-anchor="end">dB</text>';
    const path = arr => Array.from(arr, (v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('');
    h += '<path class="dry" d="' + path(sh.dry) + '"/>';
    sh.ser.forEach((s, i) => { h += '<path class="ln s' + (i + 1) + '" d="' + path(s) + '"/>'; });
    if (!narrow) {
      const ends = sh.ser.map((s, i) => ({ y: Y(s[n - 1]), t: ms[i].name })).concat([{ y: Y(sh.dry[n - 1]), t: '原音' }]).sort((a, b) => a.y - b.y);
      for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 15) ends[k].y = ends[k - 1].y + 15;
      const over = ends.length ? ends[ends.length - 1].y - (T + ph) : 0;
      if (over > 0) ends.forEach(e => { e.y -= over; });
      ends.forEach(e => { h += '<text class="lab" x="' + (L + pw + 6) + '" y="' + (e.y + 4).toFixed(1) + '">' + esc(e.t) + '</text>'; });
    }
    h += '<line class="xh" x1="0" x2="0" y1="' + T + '" y2="' + (T + ph) + '" visibility="hidden"/>' + sh.ser.map((s, i) => '<circle class="dot s' + (i + 1) + '" r="5" visibility="hidden"/>').join('');
    h += '<rect class="hit" x="' + L + '" y="' + T + '" width="' + pw + '" height="' + ph + '"/>';
    svg.innerHTML = h;
    shapeGeo = { L: L, pw: pw, X: X, Y: Y, n: n };
  }
  function shapeHover(e) {
    const svg = $('#shape'), tip = $('#tip'), sh = S.shape, g = shapeGeo;
    if (!sh || !g) return;
    const r = svg.getBoundingClientRect(), x = e.clientX - r.left;
    if (x < g.L - 4 || x > g.L + g.pw + 4) { shapeLeave(); return; }
    const i = Math.max(0, Math.min(g.n - 1, Math.round((x - g.L) / g.pw * (g.n - 1))));
    const xh = $('.xh', svg); xh.setAttribute('x1', g.X(i)); xh.setAttribute('x2', g.X(i)); xh.setAttribute('visibility', 'visible');
    $$('.dot', svg).forEach((c, k) => { c.setAttribute('cx', g.X(i)); c.setAttribute('cy', g.Y(sh.ser[k][i])); c.setAttribute('visibility', 'visible'); });
    const ms = sh.ids.map(E.byId);
    tip.innerHTML = '<b>' + fmtHz(A.BANDS[i]) + '</b><br>' + ms.map((m, k) => '<i class="sw s' + (k + 1) + '"></i> ' + esc(m.name) + '　' + fmtDb(sh.ser[k][i])).join('<br>') + '<br><i class="sw dash"></i> 原音　' + fmtDb(sh.dry[i]);
    tip.style.display = 'block';
    tip.style.left = Math.max(8, Math.min(window.innerWidth - tip.offsetWidth - 8, e.clientX + 14)) + 'px';
    tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + 'px';
  }
  function shapeLeave() {
    $('#tip').style.display = 'none';
    const svg = $('#shape'); $$('.xh,.dot', svg).forEach(el => el.setAttribute('visibility', 'hidden'));
  }
  function shapeTable() {
    const sh = S.shape, ms = sh.ids.map(E.byId), F = [100, 250, 500, 1000, 2000, 4000, 8000];
    const idx = F.map(f => { let bi = 0; A.BANDS.forEach((b, i) => { if (Math.abs(Math.log(b / f)) < Math.abs(Math.log(A.BANDS[bi] / f))) bi = i; }); return bi; });
    $('#shapeTable').innerHTML = '<thead><tr><th>機種</th>' + idx.map(i => '<th>' + fmtHz(A.BANDS[i]) + '</th>').join('') + '</tr></thead><tbody>' +
      ms.map((m, k) => '<tr><th><span class="bl"><i class="sw s' + (k + 1) + '"></i>' + esc(m.name) + '</span></th>' + idx.map(i => '<td>' + fmtDb(sh.ser[k][i]) + '</td>').join('') + '</tr>').join('') +
      '<tr><th>原音</th>' + idx.map(i => '<td>' + fmtDb(sh.dry[i]) + '</td>').join('') + '</tr></tbody>';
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
    $('#shape').addEventListener('pointermove', shapeHover);
    $('#shape').addEventListener('pointerdown', shapeHover);
    $('#shape').addEventListener('pointerleave', shapeLeave);
    const ro = new ResizeObserver(() => { drawRadar(); paintShape(); });
    ro.observe($('#radar')); ro.observe($('#shape'));
  }

  /* ---------- ゲーム ---------- */
  const EASY = ['od', 'fuzz', 'chorus', 'flanger', 'phaser', 'tremolo', 'ddelay', 'hall', 'autowah', 'octdown', 'ringmod', 'bitcrush'];
  const HARD = [['chorus', 'flanger', 'phaser', 'vibrato'], ['od', 'dist', 'fuzz', 'hidist'], ['room', 'hall', 'plate', 'spring'], ['ddelay', 'adelay', 'tape', 'pingpong'], ['octdown', 'octup', 'harm5', 'ringmod'], ['wah', 'autowah', 'stepf', 'tremolo']];
  const MODELQ = [['bd2', 'sd1', 'ds1', 'mt2', 'rat2', 'bigmuff', 'ts9', 'fz1w', 'hm2w', 'ds2', 'od3', 'distplus'], ['ch1', 'ce2w', 'bf3', 'ph3', 'tr2', 'phase90', 'vb2w', 'rt2'], ['dd8', 'dm2w', 're2', 'rv6', 'hof2', 'carboncopy']].map(a => a.filter(E.byId));
  const PHRASE_FOR = { drive: 'riff', mod: 'clean', delay: 'lead', reverb: 'single', pitch: 'lead', filter: 'lead', dyn: 'clean', amp: 'riff', aco: 'strum' };
  const LEVEL_NAME = { easy: '初級', hard: '上級', model: '機種当て' };
  function newQuiz(level) { S.quiz = { level: level || (S.quiz && S.quiz.level) || 'easy', n: 0, score: 0, q: null, done: false }; nextQ(); }
  function nextQ() {
    const z = S.quiz; z.n++;
    let ans, choices;
    if (z.level === 'easy') { ans = pick(EASY); choices = shuffle([ans].concat(shuffle(EASY.filter(x => x !== ans)).slice(0, 3))); }
    else if (z.level === 'model') { const pool = pick(MODELQ); ans = pick(pool); choices = shuffle([ans].concat(shuffle(pool.filter(x => x !== ans)).slice(0, 3))); }
    else { const g = pick(HARD); ans = pick(g); choices = shuffle(g); }
    z.q = { ans: ans, choices: choices, answered: null, kind: z.level === 'model' ? 'model' : 'fx' };
    renderQuiz();
  }
  function playQ() {
    const q = S.quiz.q;
    S.aud = { custom: q.kind === 'model' ? '機種当てクイズ' : '音当てクイズ' };
    if (q.kind === 'model') { const m = E.byId(q.ans); A.audition(m.presets[0].blocks, m.tier, m.phrase, { loop: false, instr: 'electric' }); }
    else A.audition([{ fx: q.ans, v: {} }], 'mlir', PHRASE_FOR[E.FX[q.ans].cat], { loop: false, instr: 'electric' });
    updateNow();
  }
  const qLabel = (q, c) => (q.kind === 'model' ? esc(E.byId(c).name) + '<small>' + esc(E.byId(c).brand + ' ' + shortFull(E.byId(c))) + '</small>' : esc(E.FX[c].name));
  const qName = (q, c) => (q.kind === 'model' ? E.byId(c).name : E.FX[c].name);
  function renderQuiz() {
    const z = S.quiz, el = $('#quiz');
    if (!z) {
      el.innerHTML = '<h3>音当てクイズ</h3><p class="muted">合成ギターにエフェクトをかけて鳴らします。初級・上級は「何のエフェクトか」、機種当ては同じジャンルのコンパクト4台から「どの機種か」を当てます。10問。</p>' +
        '<div class="qbig"><span class="qnum">ベスト ' + S.best.quiz + ' / 10</span><div class="row" style="justify-content:center"><button class="play" type="button" data-q="easy">初級で始める</button><button class="btn ghost" type="button" data-q="hard">上級（似た音どうし）</button><button class="btn ghost" type="button" data-q="model">機種当て（コンパクト）</button></div></div>';
      return;
    }
    if (z.done) {
      el.innerHTML = '<h3>音当てクイズ</h3><div class="qbig"><span class="qnum">結果（' + LEVEL_NAME[z.level] + '）</span><span class="score">' + z.score + ' / 10</span><span>' + (z.score >= 9 ? 'エフェクター博士。' : z.score >= 6 ? 'かなりの耳。' : 'ボード画面で1台ずつ鳴らすと覚えやすいです。') + '</span>' +
        '<div class="row" style="justify-content:center"><button class="play" type="button" data-q="' + z.level + '">もう一度</button><button class="btn ghost" type="button" data-q="menu">難易度を選ぶ</button></div></div>';
      return;
    }
    const q = z.q;
    const hint = q.kind === 'model' ? E.byId(q.ans).tone : E.FX[q.ans].hint;
    el.innerHTML = '<h3>音当てクイズ <span class="grp">' + LEVEL_NAME[z.level] + '</span></h3>' +
      '<div class="qbig"><span class="qnum">第' + z.n + '問 / 10　正解 ' + z.score + '</span><button class="play" type="button" data-q="play"><svg viewBox="0 0 14 14"><path d="M2 1l11 6-11 6z"/></svg><span>音を聴く</span></button><span>' + (q.kind === 'model' ? 'このペダルはどれ？' : 'このエフェクトは？') + '</span></div>' +
      '<div class="choices">' + q.choices.map(c => '<button class="choice' + (q.answered ? (c === q.ans ? ' ok' : c === q.answered ? ' ng' : '') : '') + '" type="button" data-c="' + c + '"' + (q.answered ? ' disabled' : '') + '>' + qLabel(q, c) + '</button>').join('') + '</div>' +
      (q.answered ? '<p style="margin:10px 0 6px">' + (q.answered === q.ans ? '<b style="color:var(--ok)">正解！</b> ' : '<b style="color:var(--accent)">ざんねん。</b>正解は「' + esc(qName(q, q.ans)) + '」。') + '聴きどころ：' + esc(hint) + '</p><div class="row"><button class="btn pri" type="button" data-q="next">' + (z.n >= 10 ? '結果を見る' : '次の問題') + '</button><button class="btn" type="button" data-q="play">もう一度聴く</button>' +
        (q.kind === 'model' && q.answered !== q.ans ? '<button class="btn" type="button" data-q="hear" data-id="' + q.answered + '">' + esc(qName(q, q.answered)) + 'の音も聴く</button>' : '') + '</div>' : '');
  }
  function newHL() {
    const pool = E.MODELS.filter(m => !m.est);
    const a = pick(pool), same = Math.random() < 0.7, pool2 = same ? pool.filter(m => kindOf(m) === kindOf(a)) : pool;
    let b = pick(pool2), guard = 0;
    while ((b === a || b.jpy === a.jpy) && guard++ < 50) b = pick(pool2);
    S.hl = Object.assign(S.hl || { streak: 0 }, { a: a.id, b: b.id, picked: null });
    renderHL();
  }
  function renderHL() {
    const el = $('#hilo'), z = S.hl;
    if (!z) { newHL(); return; }
    const a = E.byId(z.a), b = E.byId(z.b), hi = a.jpy > b.jpy ? a : b;
    const card = m => {
      const zf = isC(m) ? zoomFit(m, 170, 150, 1.15) : Math.min(0.72, 170 / pedalW(m));
      const cls = z.picked ? (m === hi ? ' win' : z.picked === m.id ? ' lose' : '') : '';
      return '<button class="hlc' + cls + '" type="button" data-h="' + m.id + '"' + (z.picked ? ' disabled' : '') + ' aria-label="' + esc(m.name) + 'の方が高い">' + pedalHTML(m, null, { static: true, zoom: zf.toFixed(2) }) +
        '<span class="nm">' + esc(m.name) + '</span><span class="grp">' + esc(isC(m) ? m.brand + ' ' + shortFull(m) : m.features.slice(0, 2).join('・')) + '</span><span class="pv">' + (z.picked ? yen(m.jpy) : '¥ ?') + '</span></button>';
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
      if (t.dataset.c) { if (!z.q.answered) { z.q.answered = t.dataset.c; if (t.dataset.c === z.q.ans) z.score++; renderQuiz(); } return; }
      const a = t.dataset.q;
      if (a === 'easy' || a === 'hard' || a === 'model') { newQuiz(a); playQ(); }
      else if (a === 'menu') { S.quiz = null; renderQuiz(); }
      else if (a === 'play') playQ();
      else if (a === 'hear') { const m = E.byId(t.dataset.id); S.aud = { custom: m.name }; A.audition(m.presets[0].blocks, m.tier, m.phrase, { loop: false, instr: 'electric' }); updateNow(); }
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
    $('#tip').style.display = 'none';
    if (S.view === 'board') renderBoardView();
    if (S.view === 'catalog') renderCatalog();
    if (S.view === 'compare') renderCompare();
    if (S.view === 'game') renderGame();
  }

  function start(data) {
    const hotOk = data && data.v === 2;
    const saved = Object.assign({}, loadSaved(), hotOk ? data : {});
    S.board = cleanBoard(saved.board) || defaultBoard();
    S.saved = Array.isArray(saved.saved) ? saved.saved.map(cleanBoard).filter(Boolean) : [];
    if (Array.isArray(saved.cmp) && saved.cmp.length === 3 && saved.cmp.every(E.byId)) S.cmp = saved.cmp;
    S.mission = E.MISSIONS.some(m => m.id === saved.mission) ? saved.mission : null;
    if (saved.best) S.best = { quiz: saved.best.quiz || 0, hl: saved.best.hl || 0, missions: saved.best.missions || {} };
    fillPhrases();
    setPhrase(E.PHRASES[saved.phrase] ? saved.phrase : 'riff');
    $('#sources').innerHTML = (E.COMPACT_SOURCES || []).concat(E.SOURCES).map(s => '<li><a href="' + esc(s[1]) + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a></li>').join('');
    bindTransport(); bindBoard(); bindDialog(); bindCatalog(); bindCompare(); bindGame();
    A.setBoard(S.board);
    window.addEventListener('hashchange', route);
    route(); updateNow();
    requestAnimationFrame(drawScope);
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ v: 2, board: S.board, saved: S.saved, cmp: S.cmp, mission: S.mission, best: S.best, phrase: S.phrase }));
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
