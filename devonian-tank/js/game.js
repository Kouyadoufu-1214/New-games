/* デボン紀すいそう — ゲーム本体（状態・シミュレーション・描画・UI・セーブ） */
'use strict';
(() => {
  const SAVE_KEY = 'devonian-tank-v1';
  const SURFACE = 86;
  let H = 600; // 小さい画面では世界の高さを縮めて、生き物を大きく見せる
  const $ = s => document.querySelector(s);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const fmt = n => {
    n = Math.floor(n);
    if (n >= 1e8) return (n / 1e8).toFixed(1).replace(/\.0$/, '') + '億';
    if (n >= 1e4) return (n / 1e4).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + '万';
    return n.toLocaleString('ja-JP');
  };
  const fmtDur = s => {
    s = Math.floor(s);
    if (s >= 3600) return `${Math.floor(s / 3600)}時間${Math.floor(s % 3600 / 60)}分`;
    if (s >= 60) return `${Math.floor(s / 60)}分`;
    return `${s}秒`;
  };
  const COIN = '<svg class="ci" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#f0c75e" stroke="#9a6d12" stroke-width="1.6"/><path d="M10 10m-1 0a1 1 0 1 1 2 0a3 3 0 1 1-6 0a5 5 0 1 1 10 0" fill="none" stroke="#9a6d12" stroke-width="1.5" stroke-linecap="round"/></svg>';

  /* ================= 状態 ================= */
  let S = null;
  const G = {
    W: 900, k: 1, ox: 0, oy: 0, dpr: 1, t: 0, food: [], dirt: [], bubbles: [], parts: [], sparkle: null, sparkleT: 35,
    mode: 'look', sel: null, tab: 'shop', breedT: 6, saveT: 0, cloudT: 25, down: false, lastDrop: 0, bgDirty: true,
    uiDirty: true, liveT: 0, rate: 0, last: performance.now(), cloud: null, sellArm: 0, resetArm: 0,
  };

  function newState() {
    return {
      v: 1, coins: 100, earned: 0, tankLv: 0, filterLv: 0, feederLv: 0, lightLv: 0, shore: false, decor: [],
      creatures: [], eggs: [], water: 100, found: {}, adult: {}, seen: [], nextId: 1, feederT: 0, waterCd: 0,
      sound: true, tags: false, lastSave: Date.now(), started: Date.now(), stats: { born: 0, sold: 0, fed: 0 },
    };
  }
  function sanitize(o) {
    const d = newState();
    if (!o || typeof o !== 'object') return d;
    const s = { ...d };
    for (const k of ['coins', 'earned', 'water', 'feederT', 'waterCd', 'lastSave', 'started']) if (Number.isFinite(+o[k])) s[k] = +o[k];
    s.coins = Math.max(0, s.coins); s.water = clamp(s.water, 0, 100);
    s.tankLv = clamp(Math.floor(+o.tankLv || 0), 0, UPGRADES.tank.levels.length - 1);
    s.filterLv = clamp(Math.floor(+o.filterLv || 0), 0, UPGRADES.filter.levels.length - 1);
    s.feederLv = clamp(Math.floor(+o.feederLv || 0), 0, UPGRADES.feeder.levels.length - 1);
    s.lightLv = clamp(Math.floor(+o.lightLv || 0), 0, UPGRADES.light.levels.length - 1);
    s.shore = !!o.shore; s.sound = o.sound !== false; s.tags = !!o.tags;
    s.decor = Array.isArray(o.decor) ? o.decor.filter(id => DECOR.some(x => x.id === id)) : [];
    s.seen = Array.isArray(o.seen) ? o.seen.filter(id => SP[id]) : [];
    s.found = {};
    if (o.found && typeof o.found === 'object') for (const id in o.found) if (SP[id]) {
      s.found[id] = { morphs: {} };
      const m = o.found[id] && o.found[id].morphs;
      if (m) for (const k in m) if (MORPHS[k]) s.found[id].morphs[k] = true;
    }
    s.adult = {}; if (o.adult) for (const id in o.adult) if (SP[id]) s.adult[id] = true;
    s.stats = { born: +(o.stats && o.stats.born) || 0, sold: +(o.stats && o.stats.sold) || 0, fed: +(o.stats && o.stats.fed) || 0 };
    let maxId = 0;
    s.creatures = (Array.isArray(o.creatures) ? o.creatures : []).filter(c => c && SP[c.sp]).map(c => {
      const id = Math.floor(+c.id) || 0; maxId = Math.max(maxId, id);
      return {
        id, sp: c.sp, name: String(c.name || 'なまえ').slice(0, 12), morph: MORPHS[c.morph] ? c.morph : 'normal',
        growth: clamp(+c.growth || 0, 0, 1), hunger: clamp(+c.hunger || 0, 0, 100),
        x: Number.isFinite(+c.x) ? +c.x : 300, y: Number.isFinite(+c.y) ? +c.y : 300, born: +c.born || Date.now(),
      };
    });
    s.eggs = (Array.isArray(o.eggs) ? o.eggs : []).filter(e => e && SP[e.sp]).map(e => {
      const id = Math.floor(+e.id) || 0; maxId = Math.max(maxId, id);
      return { id, sp: e.sp, morph: MORPHS[e.morph] ? e.morph : 'normal', x: +e.x || 200, t: clamp(+e.t || 0, 0, 120) };
    });
    s.nextId = Math.max(maxId + 1, Math.floor(+o.nextId) || 1);
    return s;
  }
  function serialize() {
    return {
      ...S, lastSave: Date.now(),
      creatures: S.creatures.map(c => ({ id: c.id, sp: c.sp, name: c.name, morph: c.morph, growth: c.growth, hunger: c.hunger, x: Math.round(c.x), y: Math.round(c.y), born: c.born })),
      eggs: S.eggs.map(e => ({ id: e.id, sp: e.sp, morph: e.morph, x: Math.round(e.x), t: e.t })),
    };
  }

  /* ================= 地形 ================= */
  const floorY = x => H - 58 + Math.sin(x * 0.013) * 5 + Math.sin(x * 0.031 + 1) * 3;
  const shelf = () => ({ x0: G.W * 0.73, x1: G.W * 0.81, top: SURFACE - 20 });
  const landY = x => shelf().top + Math.sin(x * 0.07) * 1.5;
  // その深さで泳げる右端
  function waterRight(y) {
    if (!S.shore) return G.W - 8;
    const s = shelf(), fy = H - 58;
    return s.x0 + (s.x1 - s.x0) * clamp((fy - y) / (fy - s.top), 0, 1);
  }
  const bottomRight = () => S.shore ? shelf().x0 - 6 : G.W - 8;

  /* ================= 生き物 ================= */
  const cap = () => UPGRADES.tank.levels[S.tankLv];
  const count = () => S.creatures.length + S.eggs.length;
  const scaleOf = c => 0.45 + 0.55 * Math.min(1, c.growth);
  const stageOf = c => c.growth >= 1 ? 'おとな' : c.growth < 0.35 ? 'ベビー' : 'ヤング';
  const stageMult = c => c.growth >= 1 ? 1 : c.growth < 0.35 ? 0.15 : 0.45;
  const globalMult = () => (1 + UPGRADES.light.levels[S.lightLv]) * (1 + 0.03 * S.decor.length);
  function happy(c) {
    const hf = clamp((c.hunger - 10) / 45, 0, 1), wf = clamp((S.water - 15) / 55, 0, 1);
    return hf * 0.55 + wf * 0.45;
  }
  const incomeOf = c => SP[c.sp].income * stageMult(c) * MORPHS[c.morph].mult * (0.2 + 0.8 * happy(c)) * globalMult();
  const priceOf = c => Math.round(SP[c.sp].price * (c.growth >= 1 ? 1.5 : c.growth < 0.35 ? 0.35 : 0.7) * MORPHS[c.morph].mult);
  function moodLabel(c) {
    const h = happy(c);
    if (c.hunger < 15) return 'おなかぺこぺこ';
    if (S.water < 25) return '水がにごってつらい';
    return h > 0.85 ? 'ごきげん' : h > 0.6 ? 'まあまあ' : h > 0.35 ? 'ちょっと不満' : 'しょんぼり';
  }
  function hungerLabel(h) { return h > 80 ? 'まんぷく' : h > 45 ? 'ふつう' : h > 15 ? 'はらぺこ' : 'ぺこぺこ'; }

  function randomName() {
    const used = new Set(S.creatures.map(c => c.name));
    const free = PET_NAMES.filter(n => !used.has(n));
    return free.length ? pick(free) : pick(PET_NAMES) + (S.creatures.length + 1);
  }
  function spawnPoint(sp) {
    const Sp = SP[sp];
    const x = rand(60, (S.shore ? shelf().x0 : G.W) - 60);
    if (Sp.habitat === 'bottom') return { x, y: floorY(x) - Sp.len * 0.4 * Sp.foot };
    return { x, y: rand(SURFACE + 60, floorY(x) - 50) };
  }
  function initRuntime(c) {
    Object.assign(c, {
      vx: 0, vy: 0, face: Math.random() < 0.5 ? -1 : 1, ph: Math.random() * 10, tx: c.x, ty: c.y, retarget: 0,
      blinkT: rand(1, 5), blink: 0, roll: 0, rollT: 0, mouth: 0, onLand: false, landT: rand(15, 40), goLand: false,
      poopDebt: 0, poopT: rand(8, 20), walkPh: 0, push: 0, flee: 0, starT: rand(1, 4), seek: null, col: null,
    });
    c.col = c.morph === 'rainbow' ? null : morphColors(SP[c.sp].colors, c.morph);
  }
  function addCreature(sp, morph, growth = 0, pos = null) {
    const p = pos || spawnPoint(sp);
    const c = { id: S.nextId++, sp, name: randomName(), morph, growth, hunger: 75, x: p.x, y: p.y, born: Date.now() };
    initRuntime(c); S.creatures.push(c); discover(sp, morph);
    return c;
  }
  function discover(sp, morph) {
    const isNewSp = !S.found[sp];
    if (isNewSp) S.found[sp] = { morphs: {} };
    const isNewMorph = !S.found[sp].morphs[morph];
    S.found[sp].morphs[morph] = true;
    if (isNewSp) toast(`図鑑に「${SP[sp].name}」が登録された！`, 'good');
    else if (isNewMorph && morph !== 'normal') toast(`図鑑に${SP[sp].name}の「${MORPHS[morph].name}」が登録された！`, 'good');
    if (isNewSp || isNewMorph) G.uiDirty = true;
    checkUnlocks();
  }
  function rollMutation() {
    const total = MUTATION_TABLE.reduce((a, b) => a + b[1], 0);
    let r = Math.random() * total;
    for (const [m, w] of MUTATION_TABLE) { if ((r -= w) < 0) return m; }
    return 'albino';
  }
  function inheritMorph(a, b) {
    if (Math.random() < 0.07) return rollMutation();
    return Math.random() < 0.5 ? a : b;
  }

  /* ================= 解放 ================= */
  function isUnlocked(id) {
    const u = SP[id].unlock; if (!u) return true;
    if (u.found && Object.keys(S.found).length < u.found) return false;
    if (u.tank && S.tankLv < u.tank) return false;
    if (u.adult && !S.adult[u.adult]) return false;
    if (u.shore && !S.shore) return false;
    return true;
  }
  function unlockHint(id) {
    const u = SP[id].unlock || {}, out = [];
    if (u.found) out.push(`図鑑に${u.found}種登録（いま${Object.keys(S.found).length}種）`);
    if (u.tank) out.push(`水槽をLv${u.tank + 1}に広げる`);
    if (u.adult) out.push(`${S.found[u.adult] ? SP[u.adult].name : '？？？'}をおとなに育てる`);
    if (u.shore) out.push('岸辺エリアをつくる');
    return out.join('・');
  }
  function checkUnlocks(silent = false) {
    for (const s of SPECIES) {
      if (isUnlocked(s.id) && !S.seen.includes(s.id)) {
        S.seen.push(s.id); G.uiDirty = true;
        if (!silent) { toast(`ショップに「${s.name}」が入荷！`, 'new'); sfx('fanfare'); }
      }
    }
  }

  /* ================= シミュレーション（オンライン・オフライン共通） ================= */
  function simCore(dt, offline, report) {
    const filt = UPGRADES.filter.levels[S.filterLv];
    let bio = 0;
    for (const c of S.creatures) {
      const Sp = SP[c.sp];
      c.hunger = Math.max(0, c.hunger - Sp.appetite * dt);
      bio += Sp.len / 100 * scaleOf(c);
      if (c.hunger > 12 && c.growth < 1) {
        c.growth = Math.min(1, c.growth + dt / Sp.grow * (0.25 + 0.75 * happy(c)));
        if (c.growth >= 1) onAdult(c, offline, report);
      }
      const inc = incomeOf(c) * dt;
      S.coins += inc; S.earned += inc;
      if (report) report.coins += inc;
    }
    const floorFood = offline ? 0 : G.food.filter(f => f.floor).length;
    const dirt = offline ? Math.min(G.dirt.length, 30) : G.dirt.length;
    S.water = clamp(S.water - dt * (bio * 0.0035 + dirt * 0.006 + floorFood * 0.004) * (1 - filt), 0, 100);
    S.waterCd = Math.max(0, S.waterCd - dt);
    // 卵
    for (let i = S.eggs.length - 1; i >= 0; i--) {
      const e = S.eggs[i]; e.t -= dt;
      if (e.t <= 0) {
        S.eggs.splice(i, 1);
        const pos = SP[e.sp].habitat === 'bottom' ? { x: e.x, y: floorY(e.x) - SP[e.sp].len * 0.4 * SP[e.sp].foot } : { x: e.x, y: floorY(e.x) - 30 };
        const c = addCreature(e.sp, e.morph, 0, pos);
        S.stats.born++;
        if (report) { report.hatched++; if (e.morph !== 'normal') report.rare.push(`${SP[e.sp].name}（${MORPHS[e.morph].name}）`); }
        if (!offline) {
          toast(e.morph !== 'normal' ? `${SP[e.sp].name}の赤ちゃん誕生！ しかも「${MORPHS[e.morph].name}」！` : `${SP[e.sp].name}の赤ちゃんが生まれた！（${c.name}）`, e.morph !== 'normal' ? 'rare' : 'good');
          sfx(e.morph !== 'normal' ? 'fanfare' : 'hatch');
          for (let k = 0; k < 10; k++) G.parts.push({ type: 'star', x: e.x, y: floorY(e.x) - 10, vx: rand(-40, 40), vy: rand(-70, -20), life: 1.2, max: 1.2 });
        }
        G.uiDirty = true;
      }
    }
    // 繁殖
    G.breedT -= dt;
    if (G.breedT <= 0) { G.breedT = 12; breedTick(offline, report); }
    // 自動えさやり
    const iv = UPGRADES.feeder.levels[S.feederLv];
    if (iv) {
      S.feederT += dt;
      if (S.feederT >= iv) { S.feederT = 0; autoFeed(offline); }
    }
  }
  function onAdult(c, offline, report) {
    const first = !S.adult[c.sp];
    S.adult[c.sp] = true;
    if (report) report.adults.push(SP[c.sp].name);
    if (!offline) { toast(`${c.name}（${SP[c.sp].name}）がおとなになった！`, 'good'); sfx('hatch'); }
    if (first) checkUnlocks(offline);
    G.uiDirty = true;
  }
  function breedTick(offline, report) {
    const bySp = {};
    for (const c of S.creatures) if (c.growth >= 1 && happy(c) >= 0.6 && !c.onLand) (bySp[c.sp] = bySp[c.sp] || []).push(c);
    for (const sp in bySp) {
      const ad = bySp[sp];
      if (ad.length < 2 || S.eggs.some(e => e.sp === sp) || count() >= cap() || Math.random() > 0.12) continue;
      const a = pick(ad); let b = pick(ad); while (b === a) b = pick(ad);
      const n = Math.random() < 0.35 && count() + 2 <= cap() ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const x = clamp((a.x + b.x) / 2 + rand(-60, 60), 40, bottomRight() - 30);
        S.eggs.push({ id: S.nextId++, sp, morph: inheritMorph(a.morph, b.morph), x, t: 50 });
      }
      if (report) report.eggs += n;
      if (!offline) { toast(`${SP[sp].name}が卵をうんだ！（${n}こ）`, 'good'); sfx('pop'); }
      G.uiDirty = true;
    }
  }
  function autoFeed(offline) {
    const meat = S.creatures.filter(c => SP[c.sp].diet === 'meat').length;
    const veg = S.creatures.length - meat;
    if (offline) {
      for (const c of S.creatures) {
        if (SP[c.sp].diet === 'meat') { if (S.feederLv >= 2) c.hunger = Math.min(100, c.hunger + FOODS.shrimp.nutr); }
        else c.hunger = Math.min(100, c.hunger + FOODS.plankton.nutr);
      }
      return;
    }
    const n = Math.min(6, Math.ceil((veg + 2) / FOODS.plankton.count));
    for (let i = 0; i < n; i++) dropFood('plankton', rand(40, waterRight(SURFACE + 10) - 30), SURFACE + 4, true);
    if (S.feederLv >= 2) for (let i = 0; i < Math.min(5, meat); i++) dropFood('shrimp', rand(40, waterRight(SURFACE + 10) - 30), SURFACE + 4, true);
  }
  function simulateAway(sec) {
    sec = Math.min(sec, 12 * 3600);
    const report = { sec, coins: 0, adults: [], hatched: 0, eggs: 0, rare: [] };
    const step = 5;
    for (let t = 0; t < sec; t += step) simCore(Math.min(step, sec - t), true, report);
    for (const c of S.creatures) { c.x = clamp(c.x, 30, G.W - 30); }
    return report;
  }

  /* ================= えさ・よごれ ================= */
  function dropFood(type, x, y, free = false) {
    const F = FOODS[type];
    if (!free && F.cost) {
      if (S.coins < F.cost) { toast('コインが足りない…', 'warn'); return false; }
      S.coins -= F.cost;
    }
    if (G.food.length > 70) G.food.shift();
    const n = F.count;
    for (let i = 0; i < n; i++) {
      G.food.push({ type, x: x + (n > 1 ? rand(-14, 14) : 0), y: y + rand(-4, 4), vy: F.sink * rand(0.8, 1.2), floor: false, age: 0, sway: Math.random() * 6 });
    }
    if (!free) { S.stats.fed++; sfx('plop'); }
    return true;
  }
  function updateFood(dt) {
    for (let i = G.food.length - 1; i >= 0; i--) {
      const f = G.food[i];
      if (!f.floor) {
        f.y += f.vy * dt; f.x += Math.sin(G.t * 2 + f.sway) * 6 * dt;
        f.x = clamp(f.x, 6, waterRight(f.y) - 4);
        const gy = floorY(f.x) - 3;
        if (f.y >= gy) { f.y = gy; f.floor = true; }
      } else {
        f.age += dt;
        if (f.age > 45) { G.food.splice(i, 1); G.dirt.push({ x: f.x, y: f.y, kind: 'rot', floor: true, vy: 0, r: rand(2.5, 4) }); }
      }
    }
    for (const d of G.dirt) {
      if (!d.floor) { d.y += d.vy * dt; const gy = floorY(d.x) - 2; if (d.y >= gy) { d.y = gy; d.floor = true; } }
    }
    if (G.dirt.length > 90) G.dirt.splice(0, G.dirt.length - 90);
  }
  function siphon(x, y) {
    let n = 0;
    for (let i = G.dirt.length - 1; i >= 0; i--) { const d = G.dirt[i]; if (Math.hypot(d.x - x, d.y - y) < 50) { G.dirt.splice(i, 1); n++; } }
    for (let i = G.food.length - 1; i >= 0; i--) { const f = G.food[i]; if (f.floor && Math.hypot(f.x - x, f.y - y) < 50) { G.food.splice(i, 1); n++; } }
    if (n) { S.water = Math.min(100, S.water + n * 0.4); sfx('suck'); for (let k = 0; k < Math.min(6, n * 2); k++) G.bubbles.push({ x: x + rand(-10, 10), y: y - rand(0, 10), r: rand(2, 4), vy: rand(50, 80), w: Math.random() * 6 }); }
    G.parts.push({ type: 'ring', x, y, life: 0.35, max: 0.35 });
  }

  /* ================= 行動 ================= */
  function canEat(c, f) {
    const Sp = SP[c.sp];
    if (Sp.diet === 'meat' && f.type !== 'shrimp') return false;
    const hab = c.onLand ? 'land' : Sp.habitat;
    if (hab === 'land') return false;
    if (hab === 'bottom') return f.floor || f.y > floorY(f.x) - 40;
    if (hab === 'low' || hab === 'amphib') return f.y > SURFACE + (floorY(f.x) - SURFACE) * 0.3 || f.floor;
    return true;
  }
  function pickTarget(c) {
    const Sp = SP[c.sp], L = Sp.len * scaleOf(c);
    const xr = (S.shore ? shelf().x0 : G.W) - L * 0.5 - 10;
    const x = rand(L * 0.5 + 10, Math.max(L * 0.5 + 20, xr));
    let y;
    const fy = floorY(x);
    switch (Sp.habitat) {
      case 'bottom': y = fy - L * Sp.foot; break;
      case 'low': case 'amphib': y = rand(SURFACE + (fy - SURFACE) * 0.45, fy - L * 0.18); break;
      case 'drift': y = rand(SURFACE + 40, fy - 90); break;
      default: y = rand(SURFACE + 30 + L * 0.1, fy - L * 0.2);
    }
    c.tx = x; c.ty = y; c.retarget = rand(4, 10);
  }
  function updateCreature(c, dt) {
    const Sp = SP[c.sp], sc = scaleOf(c), L = Sp.len * sc;
    // まばたき・口・丸まり
    c.blinkT -= dt; if (c.blinkT < 0) { c.blink = 1; c.blinkT = rand(2.5, 6); }
    c.blink = Math.max(0, c.blink - dt * 7);
    c.mouth = Math.max(0, c.mouth - dt * 2.5);
    if (c.rollT > 0) { c.rollT -= dt; c.roll = Math.min(1, c.roll + dt * 6); } else c.roll = Math.max(0, c.roll - dt * 3);
    c.flee = Math.max(0, c.flee - dt);
    if ((c.morph === 'gold' || c.morph === 'rainbow') && (c.starT -= dt) < 0) {
      c.starT = rand(1.5, 4); G.parts.push({ type: 'star', x: c.x + rand(-L / 2, L / 2), y: c.y + rand(-L * 0.15, L * 0.1), vx: 0, vy: -12, life: 0.9, max: 0.9 });
    }
    // フン
    if (c.poopDebt > 0 && (c.poopT -= dt) < 0) {
      c.poopDebt--; c.poopT = rand(14, 30);
      G.dirt.push({ x: c.x - c.face * L * 0.42, y: c.y + L * 0.05, kind: 'poop', floor: false, vy: rand(12, 20), r: rand(2.2, 3.4) * (0.7 + sc * 0.5) });
    }
    if (c.roll > 0.3) { c.vx *= 0.8; return; }

    const amphib = Sp.habitat === 'amphib' && S.shore;
    const sh = shelf();
    // 陸に上がる・戻る
    if (amphib) {
      c.landT -= dt;
      if (!c.onLand && !c.goLand && c.landT <= 0 && c.hunger > 35) { c.goLand = true; c.landT = rand(14, 28) * (Sp.landLover ? 1.6 : 1); }
      if (c.onLand && (c.landT <= 0 || c.hunger < 25)) { c.goLand = false; c.leaving = true; c.landT = rand(25, 60) / (Sp.landLover ? 1.6 : 1); }
    } else if (c.onLand) { c.onLand = false; c.goLand = false; }

    if (c.onLand) {
      // 陸の上を歩く
      if (c.leaving) { c.tx = sh.x1 - 4; }
      else if (Math.abs(c.tx - c.x) < 6 || c.tx < sh.x1) { c.tx = rand(Math.min(sh.x1 + L * 0.35, G.W - L * 0.45), G.W - L * 0.45); }
      const dx = c.tx - c.x, spd = Sp.speed * 0.35;
      c.vx += (Math.sign(dx) * Math.min(spd, Math.abs(dx) * 2) - c.vx) * Math.min(1, dt * 3);
      c.x += c.vx * dt; c.vy = 0;
      c.y = landY(c.x) - L * Sp.foot;
      c.walkPh += dt * Math.abs(c.vx) / Math.max(4, L * 0.05);
      c.push = Math.abs(c.vx) < 2 ? 0.5 + 0.5 * Math.sin(G.t * 1.6 + c.id) : 0;
      if (Math.abs(c.vx) > 1.5) c.faceT = Math.sign(c.vx);
      c.face += ((c.faceT || c.face) - c.face) * Math.min(1, dt * 5);
      if (c.leaving && c.x <= sh.x1) {
        c.onLand = false; c.leaving = false; c.y = SURFACE + 18; c.vx = -Sp.speed * 0.6; c.vy = 30; pickTarget(c);
        splash(c.x, SURFACE);
      }
      return;
    }

    // えさを探す
    c.seek = null;
    if (c.hunger < 88 && !c.goLand) {
      let best = null, bd = 1e9;
      for (const f of G.food) {
        if (!canEat(c, f)) continue;
        const d = Math.hypot(f.x - c.x, f.y - c.y);
        if (d < bd) { bd = d; best = f; }
      }
      if (best) {
        c.seek = best; c.tx = best.x + (Sp.habitat === 'bottom' ? 0 : 0); c.ty = Sp.habitat === 'bottom' ? floorY(best.x) - L * Sp.foot : best.y;
        const mouthX = c.x + c.face * L * 0.42;
        if (Math.hypot(best.x - mouthX, best.y - c.y) < L * 0.22 + 7 || bd < L * 0.2 + 5) {
          const F = FOODS[best.type];
          c.hunger = Math.min(100, c.hunger + F.nutr); c.mouth = 1; c.poopDebt += best.type === 'shrimp' ? 1 : 0.4;
          if (c.poopDebt > 4) c.poopDebt = 4;
          G.food.splice(G.food.indexOf(best), 1); c.seek = null;
          G.parts.push({ type: 'crumb', x: best.x, y: best.y, vx: rand(-15, 15), vy: rand(-20, 0), life: 0.5, max: 0.5 });
          if (Math.random() < 0.35) sfx('chomp');
        }
      }
    }
    if (c.goLand) { c.tx = sh.x1 - 6; c.ty = SURFACE + 16; }
    else if (!c.seek) { c.retarget -= dt; if (c.retarget <= 0 || Math.hypot(c.tx - c.x, c.ty - c.y) < 12) pickTarget(c); }

    // 移動
    let dx = c.tx - c.x, dy = c.ty - c.y;
    if (Sp.habitat === 'bottom') dy = 0;
    const d = Math.hypot(dx, dy) || 1;
    let spd = Sp.speed * (0.55 + 0.45 * sc) * (c.seek ? 1.7 : 1) * (c.flee > 0 ? 2.2 : 1);
    if (Sp.habitat === 'drift') spd *= 0.4 + 1.2 * Math.max(0, Math.sin(G.t * 1.8 + c.id));
    if (d < 25) spd *= d / 25;
    const ag = Sp.agility * (c.flee > 0 ? 2 : 1);
    c.vx += (dx / d * spd - c.vx) * Math.min(1, dt * ag);
    c.vy += (dy / d * spd - c.vy) * Math.min(1, dt * ag);
    c.x += c.vx * dt; c.y += c.vy * dt;

    // 境界
    const half = L * 0.5;
    if (Sp.habitat === 'bottom') {
      c.x = clamp(c.x, half * 0.8, bottomRight() - half * 0.8);
      c.y = floorY(c.x) - L * Sp.foot;
    } else {
      const top = SURFACE + Math.max(10, L * 0.12);
      c.y = clamp(c.y, top, floorY(c.x) - L * Math.max(Sp.foot, 0.12));
      const xr = waterRight(c.y + L * 0.1) - half * (c.goLand ? 0.1 : 0.7);
      c.x = clamp(c.x, half * 0.7, Math.max(half, xr));
    }
    // 陸へ上がる
    if (c.goLand && c.x > sh.x1 - 26 && c.y < SURFACE + 40) {
      c.onLand = true; c.goLand = false; c.x = sh.x1 + 2; c.tx = c.x + 40; c.vx = Sp.speed * 0.3; splash(sh.x1 - 10, SURFACE);
    }
    // 向き
    if (Math.abs(c.vx) > 3) c.faceT = Math.sign(c.vx);
    c.face += ((c.faceT || c.face) - c.face) * Math.min(1, dt * 5);
    const v = Math.hypot(c.vx, c.vy);
    c.ph += dt * (1.4 + 6 * v / Sp.speed);
    c.walkPh += dt * v / Math.max(4, L * 0.05);
  }
  function splash(x, y) {
    sfx('splash');
    for (let i = 0; i < 8; i++) G.parts.push({ type: 'drop', x: x + rand(-10, 10), y, vx: rand(-50, 50), vy: rand(-110, -50), life: 0.7, max: 0.7 });
  }

  /* ================= メインの更新 ================= */
  function update(dt) {
    G.t += dt;
    simCore(dt, false, null);
    updateFood(dt);
    for (const c of S.creatures) updateCreature(c, dt);
    // 泡
    G.bubbleAcc = (G.bubbleAcc || 0) + dt * (1.5 + S.filterLv * 2.5);
    while (G.bubbleAcc > 1) { G.bubbleAcc--; G.bubbles.push({ x: 26 + rand(-4, 4), y: floorY(26) - 14, r: rand(1.5, 4.2), vy: rand(50, 95), w: Math.random() * 6 }); }
    for (let i = G.bubbles.length - 1; i >= 0; i--) {
      const b = G.bubbles[i]; b.y -= b.vy * dt; b.x += Math.sin(G.t * 3 + b.w) * 10 * dt;
      if (b.y < SURFACE) G.bubbles.splice(i, 1);
    }
    for (let i = G.parts.length - 1; i >= 0; i--) {
      const p = G.parts[i]; p.life -= dt;
      if (p.life <= 0) { G.parts.splice(i, 1); continue; }
      if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; }
      if (p.type === 'drop') p.vy += 300 * dt;
      if (p.type === 'heart' || p.type === 'text') p.vy *= 0.98;
    }
    // 化石のかけら
    if (!G.sparkle) {
      G.sparkleT -= dt;
      if (G.sparkleT <= 0) { const x = rand(50, bottomRight() - 50); G.sparkle = { x, y: floorY(x) - 6, life: 30, name: pick(FOSSIL_FINDS) }; }
    } else if ((G.sparkle.life -= dt) <= 0) { G.sparkle = null; G.sparkleT = rand(40, 90); }
    // セーブ
    G.saveT += dt; if (G.saveT > 5) { G.saveT = 0; saveLocal(); }
    G.cloudT -= dt; if (G.cloudT <= 0) { G.cloudT = 30; saveCloud(); }
    G.sellArm = Math.max(0, G.sellArm - dt);
  }

  /* ================= 描画 ================= */
  const cv = $('#cv'), ctx = cv.getContext('2d');
  const bg = document.createElement('canvas'), bctx = bg.getContext('2d');

  function resize() {
    const box = cv.parentElement.getBoundingClientRect();
    const cw = Math.max(200, box.width), ch = Math.max(200, box.height);
    G.dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(cw * G.dpr); cv.height = Math.round(ch * G.dpr);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    H = ch < 480 ? 500 : 600;
    let k = ch / H, W = cw / k;
    if (W < 420) { W = 420; } if (W > 1200) { W = 1200; }
    k = Math.min(cw / W, ch / H);
    G.W = W; G.k = k; G.ox = (cw - W * k) / 2; G.oy = (ch - H * k) / 2;
    G.bgDirty = true;
    if (S) {
      for (const c of S.creatures) { c.x = clamp(c.x, 20, G.W - 20); c.y = Math.min(c.y, H - 70); if (!c.onLand) c.retarget = 0; }
      for (const f of G.food) if (f.y > floorY(f.x)) { f.y = floorY(f.x) - 3; }
      for (const d of G.dirt) d.y = Math.min(d.y, floorY(d.x) - 2);
      if (G.sparkle) G.sparkle.y = floorY(G.sparkle.x) - 6;
    }
  }
  function worldTransform(c2) { c2.setTransform(G.dpr * G.k, 0, 0, G.dpr * G.k, G.dpr * G.ox, G.dpr * G.oy); }

  function renderBg() {
    bg.width = cv.width; bg.height = cv.height;
    const b = bctx; worldTransform(b);
    const W = G.W;
    // 空気の部分
    let g = b.createLinearGradient(0, 0, 0, SURFACE);
    g.addColorStop(0, '#0d2730'); g.addColorStop(1, '#1b4350');
    b.fillStyle = g; b.fillRect(-2, -2, W + 4, SURFACE + 4);
    // 水
    g = b.createLinearGradient(0, SURFACE, 0, H);
    g.addColorStop(0, '#3aa6b8'); g.addColorStop(0.45, '#1f7f97'); g.addColorStop(1, '#0f4a63');
    b.fillStyle = g; b.fillRect(-2, SURFACE, W + 4, H - SURFACE + 2);
    // 奥の岩
    const rnd = seeded(13);
    b.fillStyle = 'rgba(14,70,92,.55)';
    b.beginPath(); b.moveTo(-2, H);
    for (let x = -2; x <= W + 40; x += 40) b.lineTo(x, H - 150 - Math.sin(x * 0.008) * 50 - rnd() * 30);
    b.lineTo(W + 4, H); b.closePath(); b.fill();
    b.fillStyle = 'rgba(16,82,104,.6)';
    b.beginPath(); b.moveTo(-2, H);
    for (let x = -2; x <= W + 30; x += 30) b.lineTo(x, H - 95 - Math.sin(x * 0.012 + 2) * 30 - rnd() * 18);
    b.lineTo(W + 4, H); b.closePath(); b.fill();
    // 砂
    b.beginPath(); b.moveTo(-2, H + 2);
    for (let x = -2; x <= W + 6; x += 6) b.lineTo(x, floorY(x));
    b.lineTo(W + 4, H + 2); b.closePath();
    g = b.createLinearGradient(0, H - 70, 0, H); g.addColorStop(0, '#d8bf8c'); g.addColorStop(1, '#9e7e52');
    b.fillStyle = g; b.fill();
    b.strokeStyle = 'rgba(255,240,200,.45)'; b.lineWidth = 2;
    b.beginPath(); for (let x = -2; x <= W + 6; x += 6) x < 0 ? b.moveTo(x, floorY(x)) : b.lineTo(x, floorY(x)); b.stroke();
    // 小石
    const r2 = seeded(99);
    for (let i = 0; i < W / 9; i++) {
      const x = r2() * W, y = floorY(x) + 6 + r2() * 46, r = 1.2 + r2() * 3.2;
      b.fillStyle = ['#b89d6e', '#8c7350', '#c7b38b', '#a2593e', '#7d6a55'][Math.floor(r2() * 5)];
      b.beginPath(); b.ellipse(x, y, r * 1.3, r, 0, 0, TAU); b.fill();
    }
    // 岸辺（オールドレッドサンドストーンの岩だな）
    if (S.shore) {
      const s = shelf(), fy = floorY(s.x0);
      const path = () => {
        b.beginPath(); b.moveTo(s.x0 - 30, H + 2); b.lineTo(s.x0 - 18, fy + 4);
        b.bezierCurveTo(s.x0 + 10, fy - 120, s.x0 + (s.x1 - s.x0) * 0.2, s.top + 160, s.x0 + (s.x1 - s.x0) * 0.55, s.top + 60);
        b.quadraticCurveTo(s.x1 - 6, s.top + 6, s.x1, s.top);
        for (let x = s.x1; x <= W + 6; x += 8) b.lineTo(x, landY(x));
        b.lineTo(W + 4, H + 2); b.closePath();
      };
      path();
      g = b.createLinearGradient(s.x0, 0, W, 0); g.addColorStop(0, '#8e4630'); g.addColorStop(1, '#b45f3f');
      b.fillStyle = g; b.fill();
      b.save(); path(); b.clip();
      b.strokeStyle = 'rgba(60,20,12,.35)'; b.lineWidth = 2;
      for (let y = s.top + 14; y < H; y += 16) { b.beginPath(); b.moveTo(s.x0 - 40, y); for (let x = s.x0 - 40; x <= W + 10; x += 20) b.lineTo(x, y + Math.sin(x * 0.04 + y) * 3); b.stroke(); }
      b.fillStyle = 'rgba(255,200,170,.18)';
      for (let y = s.top + 6; y < H; y += 32) b.fillRect(s.x0 - 40, y, W, 5);
      b.restore();
      // 苔と泥
      b.beginPath(); b.moveTo(s.x1 - 4, s.top + 2); for (let x = s.x1 - 4; x <= W + 6; x += 8) b.lineTo(x, landY(x) - 3); b.lineTo(W + 4, s.top + 9); b.lineTo(s.x1, s.top + 9); b.closePath();
      b.fillStyle = '#5c7a35'; b.fill();
    }
  }

  function drawFrame() {
    if (G.bgDirty) { renderBg(); G.bgDirty = false; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1d24'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(bg, 0, 0);
    worldTransform(ctx);
    const W = G.W, t = G.t;
    // 光のすじ
    ctx.save(); ctx.beginPath(); ctx.rect(0, SURFACE, W, H - SURFACE); ctx.clip();
    for (let i = 0; i < 5; i++) {
      const x = (W * (i + 0.5) / 5) + Math.sin(t * 0.15 + i * 1.7) * 60, w = 40 + 20 * Math.sin(t * 0.3 + i);
      ctx.beginPath(); ctx.moveTo(x - w, SURFACE); ctx.lineTo(x + w, SURFACE); ctx.lineTo(x + w * 2.5 + 90, H); ctx.lineTo(x - w * 0.5 + 90, H); ctx.closePath();
      ctx.fillStyle = `rgba(255,250,215,${0.045 + 0.025 * Math.sin(t * 0.5 + i * 2)})`; ctx.fill();
    }
    ctx.restore();
    // かざり
    for (const d of DECOR) if (S.decor.includes(d.id)) {
      const x = d.x * (S.shore ? shelf().x0 : W);
      DECOR_ART[d.id](ctx, x, floorY(x), t);
    }
    if (S.shore) { const s = shelf(); drawShorePlants(ctx, s.x1 + 6, W - 8, landY, t); }
    // エアストーン
    ctx.fillStyle = '#4b5d63'; ctx.beginPath(); ctx.ellipse(26, floorY(26) - 8, 12, 7, 0, 0, TAU); ctx.fill();
    // 卵
    for (const e of S.eggs) drawEgg(e);
    // よごれ・えさ
    for (const d of G.dirt) {
      ctx.fillStyle = d.kind === 'poop' ? '#5a4632' : '#6d7040';
      ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r * 1.5, d.r, 0.3, 0, TAU); ctx.fill();
    }
    for (const f of G.food) {
      if (f.type === 'plankton') {
        ctx.fillStyle = f.floor ? '#a9b86a' : '#d9f07f';
        ctx.beginPath(); ctx.arc(f.x, f.y, FOODS.plankton.r, 0, TAU); ctx.fill();
      } else {
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.floor ? 0.3 : Math.sin(t * 3 + f.sway) * 0.4);
        ctx.strokeStyle = '#e8734e'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 5, Math.PI * 0.1, Math.PI * 1.3); ctx.stroke();
        ctx.fillStyle = '#f39a77'; ctx.beginPath(); ctx.arc(4.6, 1.8, 2, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
    // 化石のかけら
    if (G.sparkle) {
      const sp = G.sparkle, a = 0.6 + 0.4 * Math.sin(t * 6);
      ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 8, 5, 0.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8b7652'; ctx.lineWidth = 1; ctx.stroke();
      star(sp.x + 6, sp.y - 8, 7 * a, `rgba(255,248,200,${a})`);
    }
    // 生き物（大きい子を奥に）
    const list = S.creatures.slice().sort((a, b) => SP[b.sp].len * scaleOf(b) - SP[a.sp].len * scaleOf(a));
    for (const c of list) drawCreature(c);
    // 泡
    ctx.strokeStyle = 'rgba(230,250,255,.7)'; ctx.lineWidth = 1.2;
    for (const b of G.bubbles) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.stroke(); }
    // パーティクル
    for (const p of G.parts) drawPart(p);
    // にごり
    const murk = clamp((80 - S.water) / 80, 0, 1);
    if (murk > 0) {
      ctx.fillStyle = `rgba(92,110,52,${murk * 0.45})`; ctx.fillRect(0, SURFACE, W, H - SURFACE);
      ctx.fillStyle = `rgba(70,60,30,${murk * 0.2})`; ctx.fillRect(0, SURFACE, W, H - SURFACE);
    }
    // 水面
    ctx.beginPath();
    for (let x = 0; x <= W; x += 10) { const y = SURFACE + Math.sin(x * 0.03 + t * 1.6) * 1.6 + Math.sin(x * 0.011 - t) * 1.2; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = 'rgba(220,250,255,.75)'; ctx.lineWidth = 2; ctx.stroke();
    // 選択・名札・おなかアイコン
    for (const c of S.creatures) {
      const L = SP[c.sp].len * scaleOf(c);
      if (G.sel === c.id) {
        ctx.save(); ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 20;
        ctx.strokeStyle = 'rgba(255,240,180,.9)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(c.x, c.y, L * 0.58 + 8, L * 0.22 + 12, 0, 0, TAU); ctx.stroke(); ctx.restore();
      }
      if (S.tags || G.sel === c.id) nameTag(c.name, c.x, c.y - L * 0.24 - 14);
      if (c.hunger < 18 && !(S.tags || G.sel === c.id)) {
        const y = c.y - L * 0.22 - 12 + Math.sin(t * 4 + c.id) * 2;
        ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(c.x, y, 8, 0, TAU); ctx.fill();
        ctx.fillStyle = '#d4512f'; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', c.x, y + 1);
      }
    }
    // ガラスの反射
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    ctx.beginPath(); ctx.moveTo(W * 0.08, 0); ctx.lineTo(W * 0.16, 0); ctx.lineTo(W * 0.04, H); ctx.lineTo(-W * 0.04, H); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W * 0.2, 0); ctx.lineTo(W * 0.23, 0); ctx.lineTo(W * 0.11, H); ctx.lineTo(W * 0.08, H); ctx.closePath(); ctx.fill();
  }
  const FONT = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", system-ui, sans-serif';
  function nameTag(text, x, y) {
    ctx.font = `700 ${13}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = 'rgba(10,30,38,.78)';
    roundRect(ctx, x - w / 2, y - 10, w, 20, 10); ctx.fill();
    ctx.fillStyle = '#fff7e0'; ctx.fillText(text, x, y + 1);
  }
  function roundRect(c2, x, y, w, h, r) {
    c2.beginPath(); c2.moveTo(x + r, y); c2.arcTo(x + w, y, x + w, y + h, r); c2.arcTo(x + w, y + h, x, y + h, r); c2.arcTo(x, y + h, x, y, r); c2.arcTo(x, y, x + w, y, r); c2.closePath();
  }
  function star(x, y, r, col) {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.3 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }
  function heart(x, y, s, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.4, y - s, x, y - s * 0.4);
    ctx.bezierCurveTo(x + s * 0.4, y - s, x + s, y - s * 0.4, x, y + s * 0.35); ctx.fill();
  }
  function drawPart(p) {
    const a = clamp(p.life / p.max, 0, 1);
    switch (p.type) {
      case 'heart': heart(p.x, p.y, 7, `rgba(255,110,140,${a})`); break;
      case 'star': star(p.x, p.y, 5, `rgba(255,240,170,${a})`); break;
      case 'crumb': ctx.fillStyle = `rgba(230,240,150,${a})`; ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, TAU); ctx.fill(); break;
      case 'drop': ctx.fillStyle = `rgba(200,240,255,${a})`; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, TAU); ctx.fill(); break;
      case 'ring': ctx.strokeStyle = `rgba(255,255,255,${a * 0.8})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 50 * (1 - a * 0.6), 0, TAU); ctx.stroke(); break;
      case 'ripple': ctx.strokeStyle = `rgba(255,255,255,${a * 0.6})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 70 * (1 - a), 0, TAU); ctx.stroke(); break;
      case 'text':
        ctx.font = `800 16px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4; ctx.strokeStyle = `rgba(40,25,0,${a * 0.8})`; ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = `rgba(255,224,120,${a})`; ctx.fillText(p.text, p.x, p.y); break;
    }
  }
  function drawEgg(e) {
    const Sp = SP[e.sp], x = e.x, y = floorY(x) - 4, wob = Math.sin(G.t * (e.t < 10 ? 12 : 2) + e.id) * (e.t < 10 ? 0.15 : 0.04);
    const col = morphColors(Sp.colors, e.morph, G.t);
    const r = 4 + Math.min(4, Sp.len / 40);
    ctx.save(); ctx.translate(x, y); ctx.rotate(wob);
    for (const [dx, dy] of [[-r, 0], [r, 0], [0, -r * 1.1], [-r * 1.9, -r * 0.6], [r * 1.9, -r * 0.5]]) {
      ctx.beginPath(); ctx.arc(dx, dy - r * 0.6, r, 0, TAU);
      ctx.fillStyle = 'rgba(240,245,225,.72)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(dx + r * 0.15, dy - r * 0.6, r * 0.42, 0, TAU); ctx.fillStyle = col.body; ctx.fill();
    }
    ctx.restore();
  }
  function drawCreature(c) {
    const Sp = SP[c.sp], sc = scaleOf(c), L = Sp.len * sc;
    const col = c.col || morphColors(Sp.colors, c.morph, G.t + c.id);
    ctx.save(); ctx.translate(c.x, c.y);
    if (Sp.habitat !== 'bottom' && !c.onLand) {
      const pitch = clamp(Math.atan2(c.vy, Math.abs(c.vx) + 10) * 0.6, -0.45, 0.45);
      ctx.rotate(pitch * Math.sign(c.face || 1));
    }
    if (c.onLand) ctx.rotate(-0.04 * Math.sign(c.face || 1));
    ctx.scale(Math.abs(c.face) < 0.05 ? 0.05 * Math.sign(c.face || 1) : c.face, 1);
    const v = Math.hypot(c.vx, c.vy);
    drawSpecies(ctx, c.sp, col, {
      t: G.t + c.id, ph: c.ph, sw: 0.45 + 0.55 * Math.min(1, v / Sp.speed), mv: Math.min(1, v / (Sp.speed * 0.4)),
      blink: c.blink, eyeK: 1 + (1 - Math.min(1, c.growth)) * 0.5, mouth: c.mouth, land: c.onLand, walkPh: c.walkPh,
      roll: c.roll, push: c.push, blush: c.growth < 1,
    }, L);
    ctx.restore();
  }

  /* ================= 操作 ================= */
  function toWorld(ev) {
    const r = cv.getBoundingClientRect();
    return { x: (ev.clientX - r.left - G.ox) / G.k, y: (ev.clientY - r.top - G.oy) / G.k };
  }
  function hitCreature(p) {
    const list = S.creatures.slice().sort((a, b) => SP[a.sp].len * scaleOf(a) - SP[b.sp].len * scaleOf(b));
    for (const c of list) {
      const L = SP[c.sp].len * scaleOf(c);
      const rx = L * 0.5 + 10, ry = L * (c.sp === 'manticoceras' ? 0.35 : 0.2) + 12;
      const dx = (p.x - c.x) / rx, dy = (p.y - c.y) / ry;
      if (dx * dx + dy * dy <= 1) return c;
    }
    return null;
  }
  function onDown(ev) {
    audioInit();
    G.down = true; cv.setPointerCapture && cv.setPointerCapture(ev.pointerId);
    const p = toWorld(ev);
    // 化石のかけら（どのモードでも）
    if (G.sparkle && Math.hypot(p.x - G.sparkle.x, p.y - G.sparkle.y) < 30) {
      const bonus = Math.max(8, Math.round(G.rate * 45 + 5));
      S.coins += bonus; S.earned += bonus;
      toast(`${G.sparkle.name}を見つけた！ +${fmt(bonus)}`, 'coin'); sfx('coin');
      G.parts.push({ type: 'text', text: `+${fmt(bonus)}`, x: G.sparkle.x, y: G.sparkle.y - 20, vx: 0, vy: -30, life: 1.4, max: 1.4 });
      G.sparkle = null; G.sparkleT = rand(40, 90);
      return;
    }
    if (G.mode === 'look') {
      const c = hitCreature(p);
      if (c) {
        select(c.id);
        for (let i = 0; i < 3; i++) G.parts.push({ type: 'heart', x: c.x + rand(-12, 12), y: c.y - 10, vx: rand(-10, 10), vy: rand(-50, -30), life: 1.1, max: 1.1 });
        if (c.sp === 'phacops') c.rollT = 2.4;
        sfx('pet');
      } else {
        const egg = S.eggs.find(e => Math.hypot(e.x - p.x, floorY(e.x) - 8 - p.y) < 22);
        if (egg) { toast(`${SP[egg.sp].name}の卵。あと${Math.ceil(egg.t)}秒でかえりそう`, ''); return; }
        G.parts.push({ type: 'ripple', x: p.x, y: p.y, life: 0.6, max: 0.6 });
        for (const o of S.creatures) {
          const d = Math.hypot(o.x - p.x, o.y - p.y);
          if (d < 130 && !o.onLand) { o.flee = 1; o.tx = o.x + (o.x - p.x) / (d || 1) * 140; o.ty = o.y + (o.y - p.y) / (d || 1) * 80; o.retarget = 1.5; }
        }
        if (G.sel) select(null);
      }
    } else if (G.mode === 'plankton' || G.mode === 'shrimp') {
      feedAt(p); G.lastDrop = performance.now();
    } else if (G.mode === 'clean') siphon(p.x, p.y);
  }
  function feedAt(p) {
    const y = Math.max(SURFACE + 4, p.y);
    if (y > floorY(p.x) - 4) return;
    const x = clamp(p.x, 8, waterRight(y) - 6);
    if (dropFood(G.mode, x, y)) G.parts.push({ type: 'ripple', x, y, life: 0.4, max: 0.4 });
  }
  function onMove(ev) {
    if (!G.down) return;
    const p = toWorld(ev);
    if (G.mode === 'clean') siphon(p.x, p.y);
    else if ((G.mode === 'plankton') && performance.now() - G.lastDrop > 160) { feedAt(p); G.lastDrop = performance.now(); }
  }
  function onUp() { G.down = false; }

  function setMode(m) {
    G.mode = m;
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m ? 'true' : 'false'));
    cv.dataset.mode = m;
    const hints = {
      look: 'いきものをタップすると、くわしく見られます。水をタップするとみんなびっくり。',
      plankton: '水の中をタップ（なぞる）してプランクトンをまく。無料。',
      shrimp: 'タップで小エビをまく（1回3コイン）。肉食の子は小エビしか食べません。',
      clean: 'フンや食べ残しをなぞって吸いとる。水が少しきれいになる。',
    };
    $('#hint').textContent = hints[m];
  }
  function waterChange() {
    audioInit();
    if (S.waterCd > 0) { toast(`水かえはあと${Math.ceil(S.waterCd)}秒後にできます`, ''); return; }
    S.water = Math.min(100, S.water + 45); S.waterCd = 40;
    sfx('splash');
    for (let i = 0; i < 40; i++) G.bubbles.push({ x: rand(10, waterRight(SURFACE + 20) - 10), y: rand(SURFACE + 20, H - 60), r: rand(1.5, 5), vy: rand(60, 140), w: Math.random() * 6 });
    toast('水かえをした！ 水がすっきり', 'good');
  }

  /* ================= 売り買い ================= */
  function buySpecies(id) {
    const Sp = SP[id];
    if (!isUnlocked(id)) return;
    if (count() >= cap()) { toast('水槽がいっぱい。強化で広げよう', 'warn'); return; }
    if (S.coins < Sp.price) { toast('コインが足りない…', 'warn'); return; }
    S.coins -= Sp.price;
    const morph = Math.random() < 0.04 ? rollMutation() : 'normal';
    const c = addCreature(id, morph, 0);
    toast(morph !== 'normal' ? `${Sp.name}をおむかえ！ なんと「${MORPHS[morph].name}」の子！` : `${Sp.name}をおむかえした！ 名前は「${c.name}」`, morph !== 'normal' ? 'rare' : 'good');
    sfx('buy'); G.uiDirty = true;
  }
  function buyUpgrade(key) {
    const U = UPGRADES[key], lvKey = key + 'Lv', lv = S[lvKey];
    if (lv >= U.levels.length - 1) return;
    const cost = U.costs[lv];
    if (S.coins < cost) { toast('コインが足りない…', 'warn'); return; }
    S.coins -= cost; S[lvKey] = lv + 1;
    toast(`${U.name}がLv${lv + 2}になった！`, 'good'); sfx('buy');
    if (key === 'tank') checkUnlocks();
    G.uiDirty = true;
  }
  function buyShore() {
    if (S.shore) return;
    if (S.coins < SHORE_COST) { toast('コインが足りない…', 'warn'); return; }
    S.coins -= SHORE_COST; S.shore = true; G.bgDirty = true;
    for (const c of S.creatures) { const m = shelf().x0 - 30; if (c.x > m) c.x = m - rand(0, 80); c.retarget = 0; }
    for (const e of S.eggs) e.x = Math.min(e.x, shelf().x0 - 30);
    toast('岸辺エリアができた！ 水辺の生き物が暮らせるように', 'good'); sfx('fanfare');
    checkUnlocks(); G.uiDirty = true;
  }
  function buyDecor(id) {
    const d = DECOR.find(x => x.id === id);
    if (!d || S.decor.includes(id)) return;
    if (S.coins < d.price) { toast('コインが足りない…', 'warn'); return; }
    S.coins -= d.price; S.decor.push(id);
    toast(`「${d.name}」をかざった！`, 'good'); sfx('buy'); G.uiDirty = true;
  }
  function sell(id) {
    const i = S.creatures.findIndex(c => c.id === id);
    if (i < 0) return;
    const c = S.creatures[i], p = priceOf(c);
    S.creatures.splice(i, 1); S.coins += p; S.earned += p; S.stats.sold++;
    G.parts.push({ type: 'text', text: `+${fmt(p)}`, x: c.x, y: c.y - 20, vx: 0, vy: -30, life: 1.4, max: 1.4 });
    toast(`${c.name}を別の水族館へ送り出した。+${fmt(p)}`, 'coin'); sfx('coin');
    select(null); G.uiDirty = true;
  }

  /* ================= UI ================= */
  function toast(text, kind) {
    const box = $('#toasts'); if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || ''); el.textContent = text;
    box.appendChild(el);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3400);
  }
  function select(id) {
    G.sel = id; G.sellArm = 0;
    renderInfo();
  }
  function renderInfo() {
    const box = $('#info');
    const c = S.creatures.find(x => x.id === G.sel);
    if (!c) { box.hidden = true; return; }
    const Sp = SP[c.sp];
    box.hidden = false;
    box.innerHTML = `
      <div class="info-head">
        <canvas class="thumb sm" data-thumb="${c.sp}" data-morph="${c.morph}"></canvas>
        <div class="info-name"><input id="nm" maxlength="12" aria-label="なまえ"><small>${Sp.name}・${MORPHS[c.morph].name}</small></div>
        <button class="x" id="info-close" aria-label="とじる">×</button>
      </div>
      <dl class="bars">
        <dt>育ち</dt><dd><i class="meter"><b data-live="grow"></b></i><span data-live="stage"></span></dd>
        <dt>おなか</dt><dd><i class="meter"><b data-live="hunger"></b></i><span data-live="hl"></span></dd>
        <dt>きげん</dt><dd><span data-live="mood"></span></dd>
        <dt>収入</dt><dd><span data-live="inc"></span></dd>
      </dl>
      <button class="sell" id="sell-btn"></button>`;
    const nm = $('#nm'); nm.value = c.name;
    nm.addEventListener('change', () => { const v = nm.value.trim().slice(0, 12); if (v) { c.name = v; G.uiDirty = true; } else nm.value = c.name; });
    nm.addEventListener('keydown', e => { if (e.key === 'Enter') nm.blur(); });
    $('#info-close').onclick = () => select(null);
    $('#sell-btn').onclick = () => {
      if (G.sellArm > 0) sell(c.id);
      else { G.sellArm = 3; liveInfo(); }
    };
    paintThumbs(box);
    liveInfo();
  }
  function liveInfo() {
    const box = $('#info'); if (box.hidden) return;
    const c = S.creatures.find(x => x.id === G.sel);
    if (!c) { box.hidden = true; return; }
    const set = (k, v) => { const el = box.querySelector(`[data-live="${k}"]`); if (el) el.textContent = v; };
    const bar = (k, v) => { const el = box.querySelector(`[data-live="${k}"]`); if (el) el.style.width = clamp(v, 0, 100) + '%'; };
    bar('grow', c.growth * 100); set('stage', `${stageOf(c)}${c.growth < 1 ? ` ${Math.floor(c.growth * 100)}%` : ''}`);
    bar('hunger', c.hunger); set('hl', hungerLabel(c.hunger));
    set('mood', c.onLand ? '陸でひなたぼっこ中' : moodLabel(c));
    set('inc', `+${(incomeOf(c) * 60).toFixed(1)} / 分`);
    const b = $('#sell-btn');
    if (b) { b.textContent = G.sellArm > 0 ? `本当に手放す？（+${fmt(priceOf(c))}）` : `別の水族館へゆずる  +${fmt(priceOf(c))}`; b.classList.toggle('armed', G.sellArm > 0); }
  }

  function paintThumbs(root) {
    root.querySelectorAll('canvas[data-thumb]').forEach(cnv => {
      drawThumb(cnv, cnv.dataset.thumb, cnv.dataset.morph || 'normal', { silhouette: cnv.dataset.sil ? '#2c5361' : null });
    });
  }
  function lvDots(lv, max) {
    let s = '<span class="dots" aria-hidden="true">';
    for (let i = 0; i < max; i++) s += `<i class="${i <= lv ? 'on' : ''}"></i>`;
    return s + '</span>';
  }
  function renderPanel() {
    const P = $('#panel');
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === G.tab ? 'true' : 'false'));
    let html = '';
    if (G.tab === 'shop') {
      html = `<h2>いきものショップ</h2><p class="sub">赤ちゃんを1ぴきずつおむかえ。まれに珍しい色の子が来ることも。</p><div class="cards">` +
        SPECIES.map(s => {
          if (!isUnlocked(s.id)) {
            return `<article class="item locked"><canvas class="thumb" data-thumb="${s.id}" data-sil="1"></canvas>
              <div class="meta"><h3>${S.found[s.id] ? s.name : '？？？'}</h3><p class="lock">入荷条件：${esc(unlockHint(s.id))}</p></div></article>`;
          }
          return `<article class="item"><canvas class="thumb" data-thumb="${s.id}"></canvas>
            <div class="meta"><h3>${s.name}</h3><p>${s.group}</p><p class="stat">収入 ${fmt(s.income * 60)}/分・${s.diet === 'meat' ? '肉食' : '雑食'}</p></div>
            <button class="buy" data-buy="${s.id}" data-cost="${s.price}" data-space="1">${COIN}${fmt(s.price)}</button></article>`;
        }).join('') + '</div>';
    } else if (G.tab === 'up') {
      html = `<h2>水槽の強化</h2><p class="sub">収入アップ：ライト ×${(1 + UPGRADES.light.levels[S.lightLv]).toFixed(1)}・かざり +${S.decor.length * 3}%</p><div class="cards">`;
      for (const key of ['tank', 'filter', 'feeder', 'light']) {
        const U = UPGRADES[key], lv = S[key + 'Lv'], max = U.levels.length - 1;
        const cur = key === 'tank' ? `${U.levels[lv]}ひきまで` : key === 'filter' ? `よごれ −${Math.round(U.levels[lv] * 100)}%` : key === 'feeder' ? (U.levels[lv] ? `${U.levels[lv]}秒ごと` : 'なし') : `収入 +${Math.round(U.levels[lv] * 100)}%`;
        html += `<article class="item up"><div class="meta"><h3>${U.name} ${lvDots(lv, max + 1)}</h3><p>${U.desc}</p><p class="stat">いま：${cur}</p></div>
          ${lv < max ? `<button class="buy" data-up="${key}" data-cost="${U.costs[lv]}">${COIN}${fmt(U.costs[lv])}</button>` : '<span class="done">最大</span>'}</article>`;
      }
      html += `<article class="item up"><div class="meta"><h3>岸辺エリア</h3><p>水槽の右に、赤い砂岩の岸辺をつくる。水辺の四肢動物たちが陸に上がれるようになる。</p></div>
        ${S.shore ? '<span class="done">完成</span>' : `<button class="buy" data-shore="1" data-cost="${SHORE_COST}">${COIN}${fmt(SHORE_COST)}</button>`}</article></div>`;
      html += `<h2 class="mt">かざり</h2><p class="sub">ひとつ置くごとに収入 +3%</p><div class="cards">` + DECOR.map(d => `
        <article class="item up"><div class="meta"><h3>${d.name}</h3><p>${d.desc}</p></div>
        ${S.decor.includes(d.id) ? '<span class="done">設置ずみ</span>' : `<button class="buy" data-decor="${d.id}" data-cost="${d.price}">${COIN}${fmt(d.price)}</button>`}</article>`).join('') + '</div>';
    } else if (G.tab === 'book') {
      const nSp = Object.keys(S.found).length;
      let nM = 0; for (const id in S.found) nM += Object.keys(S.found[id].morphs).length;
      html = `<h2>デボン紀図鑑</h2><p class="sub">${nSp} / ${SPECIES.length} 種・色ちがい ${nM} / ${SPECIES.length * MORPH_ORDER.length}</p>
        <div class="prog"><b style="width:${(nM / (SPECIES.length * MORPH_ORDER.length) * 100).toFixed(1)}%"></b></div><div class="book">` +
        SPECIES.map((s, i) => {
          const f = S.found[s.id];
          if (!f) return `<article class="entry locked"><span class="no">No.${String(i + 1).padStart(2, '0')}</span><canvas class="thumb wide" data-thumb="${s.id}" data-sil="1"></canvas><h3>？？？</h3><p class="lock">${isUnlocked(s.id) ? 'ショップで入荷中' : '入荷条件：' + esc(unlockHint(s.id))}</p></article>`;
          const dots = MORPH_ORDER.map(m => {
            const has = f.morphs[m]; const col = morphColors(s.colors, m, 2).body;
            return `<i class="md ${has ? 'has' : ''}" title="${MORPHS[m].name}" style="${has ? `background:${col}` : ''}"></i>`;
          }).join('');
          return `<article class="entry"><span class="no">No.${String(i + 1).padStart(2, '0')}</span><canvas class="thumb wide" data-thumb="${s.id}"></canvas>
            <h3>${s.name}</h3><p class="tag">${s.group}・${s.era}・${s.real}</p><p>${s.desc}</p><p class="tip">${s.tip}</p>
            <div class="morphs" aria-label="集めた色ちがい">${dots}<span>${Object.keys(f.morphs).map(m => MORPHS[m].name).join('・')}</span></div></article>`;
        }).join('') + '</div>';
    } else if (G.tab === 'list') {
      html = `<h2>水槽のいきもの</h2><p class="sub">${count()} / ${cap()} ひき（卵ふくむ）。タップで水槽の中の子を選べます。</p><div class="rows">` +
        S.creatures.map(c => `<button class="row" data-pick="${c.id}"><canvas class="thumb sm" data-thumb="${c.sp}" data-morph="${c.morph}"></canvas>
          <span class="rname"><b>${esc(c.name)}</b><small>${SP[c.sp].name}・${stageOf(c)}${c.morph !== 'normal' ? '・' + MORPHS[c.morph].name : ''}</small></span>
          <i class="meter mini" title="おなか"><b data-hun="${c.id}" style="width:${c.hunger}%"></b></i></button>`).join('') +
        S.eggs.map(e => `<div class="row egg"><span class="eggico" aria-hidden="true"></span><span class="rname"><b>${SP[e.sp].name}の卵</b><small data-egg="${e.id}">あと${Math.ceil(e.t)}秒</small></span></div>`).join('') +
        (count() ? '' : '<p class="empty">まだ誰もいません。ショップでおむかえしよう。</p>') + '</div>';
    } else if (G.tab === 'settings') {
      const days = Math.max(1, Math.ceil((Date.now() - S.started) / 86400000));
      html = `<h2>せってい</h2><div class="cards">
        <label class="item toggle"><span><b>効果音</b><small>えさやりや誕生の音</small></span><input type="checkbox" id="opt-sound" ${S.sound ? 'checked' : ''}></label>
        <label class="item toggle"><span><b>名札をいつも表示</b><small>すべての子の名前を水槽に出す</small></span><input type="checkbox" id="opt-tags" ${S.tags ? 'checked' : ''}></label>
        <div class="item stats"><b>きろく</b><span>飼育 ${days}日目・生まれた子 ${S.stats.born}・ゆずった子 ${S.stats.sold}・これまでの収入 ${fmt(S.earned)}</span></div>
        <div class="item"><div class="meta"><h3>はじめからやり直す</h3><p>水槽・図鑑・コインがすべて消えます。</p></div><button class="danger" id="reset-btn">${G.resetArm ? '本当に消す' : 'リセット'}</button></div>
        <p class="note">いきものの姿は化石や研究にもとづいたイメージです。大きさや食べ物、色ちがいはゲーム用にアレンジしています。</p></div>`;
    }
    P.innerHTML = html;
    paintThumbs(P);
    liveUpdate();
  }
  function liveUpdate() {
    $('#coins').textContent = fmt(S.coins);
    $('#rate').textContent = `+${fmt(G.rate * 60)}/分`;
    const full = count() >= cap();
    document.querySelectorAll('#panel [data-cost]').forEach(b => {
      const dis = S.coins < +b.dataset.cost || (b.dataset.space && full);
      if (b.disabled !== dis) b.disabled = dis;
    });
    document.querySelectorAll('#panel [data-hun]').forEach(b => { const c = S.creatures.find(x => x.id === +b.dataset.hun); if (c) b.style.width = c.hunger + '%'; });
    document.querySelectorAll('#panel [data-egg]').forEach(b => { const e = S.eggs.find(x => x.id === +b.dataset.egg); if (e) b.textContent = `あと${Math.ceil(e.t)}秒`; });
    // HUD
    $('#water-bar').style.width = S.water + '%';
    $('#water-bar').className = S.water > 60 ? '' : S.water > 30 ? 'mid' : 'bad';
    $('#water-label').textContent = S.water > 80 ? 'すきとおってる' : S.water > 60 ? 'きれい' : S.water > 30 ? 'ちょっとにごり' : 'よごれてる';
    $('#pop').textContent = `${count()} / ${cap()}`;
    const fl = UPGRADES.feeder.levels[S.feederLv];
    $('#feeder-chip').hidden = !fl;
    if (fl) $('#feeder-t').textContent = `あと${Math.ceil(fl - S.feederT)}秒`;
    const wb = $('#btn-water');
    wb.querySelector('small').textContent = S.waterCd > 0 ? `${Math.ceil(S.waterCd)}秒` : '';
    wb.classList.toggle('cool', S.waterCd > 0);
    const shrimpBtn = document.querySelector('[data-mode="shrimp"]');
    shrimpBtn.classList.toggle('poor', S.coins < FOODS.shrimp.cost);
  }
  function bindUI() {
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { audioInit(); setMode(b.dataset.mode); }));
    $('#btn-water').addEventListener('click', waterChange);
    document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { G.tab = b.dataset.tab; G.resetArm = 0; renderPanel(); $('#panel').scrollTop = 0; }));
    $('#btn-settings').addEventListener('click', () => { G.tab = G.tab === 'settings' ? 'shop' : 'settings'; G.resetArm = 0; renderPanel(); $('#panel').scrollTop = 0; if (window.innerWidth < 860) $('.side').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('#panel').addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b || b.disabled) return;
      audioInit();
      if (b.dataset.buy) buySpecies(b.dataset.buy);
      else if (b.dataset.up) buyUpgrade(b.dataset.up);
      else if (b.dataset.shore) buyShore();
      else if (b.dataset.decor) buyDecor(b.dataset.decor);
      else if (b.dataset.pick) { select(+b.dataset.pick); if (window.innerWidth < 860) $('#tank').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      else if (b.id === 'reset-btn') {
        if (G.resetArm) { resetGame(); }
        else { G.resetArm = 1; b.textContent = '本当に消す'; b.classList.add('armed'); setTimeout(() => { G.resetArm = 0; if (b.isConnected) { b.textContent = 'リセット'; b.classList.remove('armed'); } }, 4000); }
      }
    });
    $('#panel').addEventListener('change', ev => {
      if (ev.target.id === 'opt-sound') S.sound = ev.target.checked;
      if (ev.target.id === 'opt-tags') S.tags = ev.target.checked;
    });
    const ro = new ResizeObserver(() => resize());
    ro.observe(cv.parentElement);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { saveLocal(); saveCloud(); } });
    window.addEventListener('pagehide', saveLocal);
    window.addEventListener('keydown', ev => {
      if (ev.target.tagName === 'INPUT') return;
      const keys = { '1': 'look', '2': 'plankton', '3': 'shrimp', '4': 'clean' };
      if (keys[ev.key]) setMode(keys[ev.key]);
      if (ev.key === '5') waterChange();
      if (ev.key === 'Escape') select(null);
    });
  }
  function showModal(html, onOk) {
    const m = $('#modal');
    m.innerHTML = `<div class="sheet">${html}<button class="ok" id="modal-ok">はじめる</button></div>`;
    m.hidden = false;
    const ok = $('#modal-ok');
    if (onOk && onOk.label) ok.textContent = onOk.label;
    ok.onclick = () => { m.hidden = true; audioInit(); };
  }
  function welcomeBack(r) {
    const lines = [`<li>収入 <b>+${fmt(r.coins)}</b> コイン</li>`];
    if (r.eggs) lines.push(`<li>卵が <b>${r.eggs}こ</b> うまれた</li>`);
    if (r.hatched) lines.push(`<li>赤ちゃんが <b>${r.hatched}ひき</b> 生まれた</li>`);
    const group = arr => { const m = {}; for (const x of arr) m[x] = (m[x] || 0) + 1; return Object.entries(m).map(([k, n]) => esc(k) + (n > 1 ? ` ×${n}` : '')).join('、'); };
    if (r.rare.length) lines.push(`<li>珍しい子：${group(r.rare)}</li>`);
    if (r.adults.length) lines.push(`<li>おとなになった子 <b>${r.adults.length}ひき</b>（${group(r.adults)}）</li>`);
    const hungry = S.creatures.filter(c => c.hunger < 20).length;
    if (hungry) lines.push(`<li class="warn">おなかをすかせた子が <b>${hungry}ひき</b></li>`);
    if (S.water < 40) lines.push('<li class="warn">水がにごっています。水かえを！</li>');
    showModal(`<h2>おかえりなさい</h2><p>${fmtDur(r.sec)}のあいだに…</p><ul>${lines.join('')}</ul>`, { label: '水槽を見る' });
  }
  function intro() {
    showModal(`<h2>デボン紀すいそうへようこそ</h2>
      <p>約4億年前、「魚の時代」とよばれるデボン紀。あなたの水槽に、三葉虫のファコプスが2ひきやってきました。</p>
      <ul><li><b>えさ</b>をまいて育て、おとな同士で<b>卵</b>をうませよう</li><li><b>そうじ</b>と<b>水かえ</b>で水をきれいに</li>
      <li>コインで新しい仲間や設備をそろえ、<b>図鑑</b>をうめよう</li><li>魚から四肢動物へ。おとなに育てると新しい種が見つかります</li></ul>`);
  }
  function resetGame() {
    S = newState(); G.food = []; G.dirt = []; G.parts = []; G.sel = null; G.resetArm = 0; G.sparkle = null;
    starter(); checkUnlocks(true); G.bgDirty = true; G.tab = 'shop';
    saveLocal(); saveCloud(); renderInfo(); renderPanel(); intro();
  }
  function starter() {
    for (let i = 0; i < 2; i++) addCreature('phacops', 'normal', 0.4);
    G.food = []; G.dirt = [];
    // 起動直後の図鑑トーストは不要
    $('#toasts').innerHTML = '';
  }

  /* ================= 音 ================= */
  let AC = null;
  function audioInit() {
    if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return; }
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
  }
  function tone(f0, f1, dur, type = 'sine', vol = 0.05, delay = 0) {
    if (!AC || !S.sound) return;
    const t0 = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function sfx(name) {
    if (!AC || !S || !S.sound) return;
    switch (name) {
      case 'plop': tone(700, 260, 0.12, 'sine', 0.05); break;
      case 'chomp': tone(260, 170, 0.06, 'triangle', 0.035); break;
      case 'coin': tone(988, 988, 0.08, 'square', 0.025); tone(1319, 1319, 0.16, 'square', 0.025, 0.08); break;
      case 'suck': tone(300, 900, 0.1, 'sine', 0.03); break;
      case 'pop': tone(500, 900, 0.08, 'sine', 0.05); break;
      case 'pet': tone(880, 1100, 0.1, 'sine', 0.035); break;
      case 'buy': tone(660, 880, 0.12, 'triangle', 0.05); break;
      case 'splash': tone(400, 120, 0.25, 'sine', 0.04); break;
      case 'hatch': [523, 659, 784].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.045, i * 0.09)); break;
      case 'fanfare': [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.05, i * 0.1)); break;
    }
  }

  /* ================= セーブ ================= */
  function saveLocal() {
    if (!S) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(serialize())); } catch (e) { /* 保存できない環境でも遊べる */ }
  }
  function loadLocal() {
    try { const raw = localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  // claude.ai のアーティファクトとして開いたときは、個人用のクラウド保存も使う
  async function cloudInit() {
    try {
      if (!window.claude || typeof window.claude.use !== 'function') return;
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db || !user) return;
      const uid = await user.id();
      if (!uid) return;
      const ref = db.collection('data/users/' + uid).doc('save');
      G.cloud = ref;
      const snap = await ref.get();
      const data = snap && snap.exists ? snap.data() : null;
      if (data && typeof data.json === 'string' && (G.freshLocal || +data.savedAt > (S.lastSave || 0) + 2000)) {
        const loaded = sanitize(JSON.parse(data.json));
        S = loaded;
        for (const c of S.creatures) initRuntime(c);
        G.food = []; G.dirt = []; G.sel = null;
        const away = (Date.now() - S.lastSave) / 1000;
        const r = away > 30 ? simulateAway(away) : null;
        checkUnlocks(true); G.bgDirty = true; renderInfo(); renderPanel();
        $('#modal').hidden = true;
        toast('クラウドのセーブを読みこみました', 'good');
        if (r && r.sec > 120) welcomeBack(r);
      } else saveCloud();
    } catch (e) { G.cloud = null; }
  }
  let cloudBusy = false;
  async function saveCloud() {
    if (!G.cloud || cloudBusy || !S) return;
    cloudBusy = true;
    try { const now = Date.now(); await G.cloud.set({ json: JSON.stringify(serialize()), savedAt: now }); }
    catch (e) { if (e && (e.code === 'not_granted' || e.code === 'permission_denied')) G.cloud = null; }
    cloudBusy = false;
  }

  /* ================= ループ ================= */
  function frame(now) {
    let dt = (now - G.last) / 1000; G.last = now;
    if (dt > 3) {
      const r = simulateAway(dt);
      if (r.sec > 120) welcomeBack(r);
      dt = 0.016;
    }
    dt = Math.min(dt, 0.1);
    update(dt);
    G.rate = S.creatures.reduce((a, c) => a + incomeOf(c), 0);
    drawFrame();
    G.liveT -= dt;
    if (G.uiDirty) { G.uiDirty = false; renderPanel(); if (!$('#info').hidden) { const c = S.creatures.find(x => x.id === G.sel); if (!c) select(null); } }
    if (G.liveT <= 0) { G.liveT = 0.3; liveUpdate(); liveInfo(); }
    requestAnimationFrame(frame);
  }

  function start(hotData) {
    resize();
    const saved = hotData && hotData.creatures ? hotData : loadLocal();
    G.freshLocal = !saved;
    let report = null;
    if (saved) {
      S = sanitize(saved);
      for (const c of S.creatures) initRuntime(c);
      const away = (Date.now() - S.lastSave) / 1000;
      if (away > 30) report = simulateAway(away);
      checkUnlocks(true);
    } else {
      S = newState(); starter(); checkUnlocks(true);
    }
    bindUI(); setMode('look'); renderPanel();
    if (!saved) intro(); else if (report && report.sec > 120) welcomeBack(report);
    try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => serialize()); } catch (e) { /* なくてもよい */ }
    G.last = performance.now();
    requestAnimationFrame(frame);
    cloudInit();
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})();
