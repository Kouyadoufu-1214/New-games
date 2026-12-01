/* デボン紀すいそう — 生き物とかざりの描画
   すべての生き物は「右向き・原点が体の中心・全長 L」で描く。 */
'use strict';

const TAU = Math.PI * 2;

/* ---------- 色ユーティリティ ---------- */
function hexToRgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
function shadeHex(a, t) { return t < 0 ? mixHex(a, '#000000', -t) : mixHex(a, '#ffffff', t); }
function rgba(hex, a) { const c = hexToRgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

/* 色変わり（モルフ）ごとのパレット */
function morphColors(base, morph, t = 0) {
  let c;
  switch (morph) {
    case 'albino': c = { body: '#f4dccd', belly: '#fff4ec', accent: '#e9ad9b', eye: '#d8344c', line: '#b98b7c' }; break;
    case 'leucistic': c = { body: '#eef3f3', belly: '#ffffff', accent: '#c9dbe2', eye: '#1c2630', line: '#9db1ba' }; break;
    case 'melanistic': c = { body: shadeHex(base.body, -0.62), belly: shadeHex(base.belly, -0.55), accent: shadeHex(base.accent, -0.6), eye: '#e2b84a', line: '#0b0b0e' }; break;
    case 'gold': c = { body: '#e8b53a', belly: '#fbe8a8', accent: '#c07b17', eye: '#2a1a08', line: '#8f5c10' }; break;
    case 'blue': c = { body: '#5a92d8', belly: '#d2e5f8', accent: '#2f5ea8', eye: '#0f1a2e', line: '#284b80' }; break;
    case 'rainbow': {
      const h = (t * 50) % 360;
      return {
        body: `hsl(${h},70%,64%)`, belly: `hsl(${(h + 50) % 360},85%,88%)`, accent: `hsl(${(h + 140) % 360},65%,55%)`,
        eye: '#1a1030', line: `hsl(${h},45%,34%)`, dark: `hsla(${(h + 200) % 360},60%,40%,.35)`, light: 'rgba(255,255,255,.45)',
      };
    }
    default: c = { ...base, line: shadeHex(base.body, -0.5) };
  }
  c.dark = rgba(shadeHex(c.body, -0.45), 0.35);
  c.light = 'rgba(255,255,255,.35)';
  return c;
}

/* ---------- 形のユーティリティ ---------- */
function bump(u, a, b) {
  const m = a / (a + b);
  const pk = Math.pow(m, a) * Math.pow(1 - m, b);
  return Math.pow(Math.max(u, 0), a) * Math.pow(Math.max(1 - u, 0), b) / pk;
}
// 背骨：u=0 が頭先、u=1 が尾。後ろほど大きくくねる。
function mkSpine(L, ph, amp, stiff = 0) {
  return u => {
    const k = Math.max(0, u - stiff) / (1 - stiff);
    return { x: L / 2 - u * L, y: Math.sin(ph - u * 4.2) * amp * L * k * k };
  };
}
function spineAng(sp, u) {
  const a = sp(Math.max(0, u - 0.03)), b = sp(Math.min(1, u + 0.03));
  return Math.atan2(a.y - b.y, a.x - b.x);
}
function bodyPath(ctx, sp, L, prof, u0 = 0, u1 = 1, n = 26) {
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const u = u0 + (u1 - u0) * i / n, p = sp(u), w = prof(u);
    if (i) ctx.lineTo(p.x, p.y - w[0] * L); else ctx.moveTo(p.x, p.y - w[0] * L);
  }
  for (let i = n; i >= 0; i--) {
    const u = u0 + (u1 - u0) * i / n, p = sp(u), w = prof(u);
    ctx.lineTo(p.x, p.y + w[1] * L);
  }
  ctx.closePath();
}
function fillGrad(ctx, c, L, top, bot, stroke = true) {
  const g = ctx.createLinearGradient(0, -top * L, 0, bot * L);
  g.addColorStop(0, c.body); g.addColorStop(0.5, c.body); g.addColorStop(1, c.belly);
  ctx.fillStyle = g; ctx.fill();
  if (stroke) { ctx.lineWidth = Math.max(1, L * 0.016); ctx.strokeStyle = c.line; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function finFill(ctx, c, L, alpha = 0.92) {
  ctx.globalAlpha = alpha; ctx.fillStyle = c.accent; ctx.fill(); ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(0.8, L * 0.012); ctx.strokeStyle = c.line; ctx.stroke();
}
// 背骨上の位置 u に原点を移して fn を呼ぶ（+x が前）
function at(ctx, sp, u, fn) {
  const p = sp(u);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(spineAng(sp, u)); fn(); ctx.restore();
}
function tail(ctx, sp, L, type, s, c) {
  at(ctx, sp, 1, () => {
    s *= L; ctx.beginPath();
    if (type === 'hetero') { // 上の葉が長い
      ctx.moveTo(s * 0.15, -s * 0.1);
      ctx.quadraticCurveTo(-s * 0.4, -s * 0.3, -s * 0.95, -s * 0.62);
      ctx.quadraticCurveTo(-s * 0.7, -s * 0.15, -s * 0.52, s * 0.05);
      ctx.quadraticCurveTo(-s * 0.5, s * 0.22, -s * 0.42, s * 0.36);
      ctx.quadraticCurveTo(-s * 0.15, s * 0.2, s * 0.15, s * 0.1);
    } else if (type === 'shark') { // 三日月形
      ctx.moveTo(s * 0.12, -s * 0.08);
      ctx.quadraticCurveTo(-s * 0.35, -s * 0.3, -s * 0.78, -s * 0.66);
      ctx.quadraticCurveTo(-s * 0.55, -s * 0.12, -s * 0.38, 0);
      ctx.quadraticCurveTo(-s * 0.55, s * 0.12, -s * 0.7, s * 0.55);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.25, s * 0.12, s * 0.08);
    } else if (type === 'diphy') { // 3つに分かれた尾
      ctx.moveTo(s * 0.1, -s * 0.12);
      ctx.quadraticCurveTo(-s * 0.25, -s * 0.48, -s * 0.5, -s * 0.42);
      ctx.lineTo(-s * 0.55, -s * 0.1);
      ctx.quadraticCurveTo(-s * 0.85, -s * 0.08, -s * 1.0, 0);
      ctx.quadraticCurveTo(-s * 0.85, s * 0.08, -s * 0.55, s * 0.1);
      ctx.lineTo(-s * 0.5, s * 0.42);
      ctx.quadraticCurveTo(-s * 0.25, s * 0.48, s * 0.1, s * 0.12);
    } else { // point：とがった尾
      ctx.moveTo(s * 0.1, -s * 0.3);
      ctx.quadraticCurveTo(-s * 0.4, -s * 0.22, -s * 1.0, 0);
      ctx.quadraticCurveTo(-s * 0.4, s * 0.26, s * 0.1, s * 0.32);
    }
    ctx.closePath(); finFill(ctx, c, L);
  });
}
// 背骨にそったひれ（背びれ・尾のひれ膜）
function finFold(ctx, sp, L, prof, u0, u1, h, side, c, shape = 'arch') {
  const n = 14;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const u = u0 + (u1 - u0) * i / n, p = sp(u), w = prof(u);
    const y = p.y + side * w[side < 0 ? 0 : 1] * L * 0.8;
    if (i) ctx.lineTo(p.x, y); else ctx.moveTo(p.x, y);
  }
  for (let i = n; i >= 0; i--) {
    const k = i / n, u = u0 + (u1 - u0) * k, p = sp(u), w = prof(u);
    const f = shape === 'arch' ? Math.sin(Math.PI * k) : shape === 'rise' ? Math.min(1, k * 1.6) * (1 - Math.pow(k, 6)) : Math.sin(Math.PI * Math.pow(k, 0.6));
    ctx.lineTo(p.x, p.y + side * (w[side < 0 ? 0 : 1] * L + f * h * L));
  }
  ctx.closePath(); finFill(ctx, c, L, 0.85);
}
function eye(ctx, x, y, r, c, a) {
  const blink = a.blink || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, Math.max(0.08, 1 - blink));
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = '#fbfaf2'; ctx.fill();
  ctx.lineWidth = Math.max(0.8, r * 0.2); ctx.strokeStyle = c.line; ctx.stroke();
  ctx.beginPath(); ctx.arc(r * 0.18, r * 0.06, r * 0.64, 0, TAU); ctx.fillStyle = c.eye; ctx.fill();
  ctx.beginPath(); ctx.arc(r * 0.36, -r * 0.22, r * 0.24, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.restore();
  if (a.blush) {
    ctx.beginPath(); ctx.ellipse(x - r * 0.4, y + r * 1.35, r * 0.75, r * 0.4, 0, 0, TAU);
    ctx.fillStyle = 'rgba(255,120,130,.32)'; ctx.fill();
  }
}
function smile(ctx, x, y, w, c, L) {
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - w * 0.5, y + w * 0.35, x - w, y);
  ctx.lineWidth = Math.max(0.8, L * 0.012); ctx.strokeStyle = c.line; ctx.lineCap = 'round'; ctx.stroke();
}
function dots(ctx, pts, r, color) {
  ctx.fillStyle = color;
  for (const [x, y] of pts) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
}
// 決まった並びの「ランダム」
function seeded(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function bodySpots(ctx, sp, L, prof, n, r, color, seed, u0 = 0.15, u1 = 0.85) {
  const rnd = seeded(seed);
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const u = u0 + (u1 - u0) * rnd(), p = sp(u), w = prof(u);
    const y = p.y + (rnd() * 1.6 - 1) * w[0] * L * 0.8;
    ctx.beginPath(); ctx.ellipse(p.x, y, r * L * (0.6 + rnd() * 0.6), r * L * (0.5 + rnd() * 0.4), 0, 0, TAU); ctx.fill();
  }
}
function scaleNet(ctx, sp, L, prof, color, step = 0.045) {
  ctx.save(); bodyPath(ctx, sp, L, prof); ctx.clip();
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(0.6, L * 0.006);
  for (let u = 0.2; u < 1; u += step) {
    const p = sp(u);
    ctx.beginPath(); ctx.arc(p.x + L * 0.03, p.y, L * 0.11, Math.PI * 0.62, Math.PI * 1.38); ctx.stroke();
  }
  ctx.restore();
}
// 関節のある「うで／あし」
function limb(ctx, x, y, a1, l1, a2, l2, w, c, digits, L, toe = 0.05) {
  const ex = x + Math.cos(a1) * l1, ey = y + Math.sin(a1) * l1;
  const hx = ex + Math.cos(a2) * l2, hy = ey + Math.sin(a2) * l2;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy);
  ctx.lineWidth = w + Math.max(1.6, L * 0.022); ctx.strokeStyle = c.line; ctx.stroke();
  ctx.lineWidth = w; ctx.strokeStyle = c.body; ctx.stroke();
  if (digits) {
    ctx.lineWidth = Math.max(0.7, w * 0.22); ctx.strokeStyle = c.line;
    for (let i = 0; i < digits; i++) {
      const ang = a2 - 0.9 + 1.8 * (i / (digits - 1));
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(ang) * L * toe, hy + Math.sin(ang) * L * toe); ctx.stroke();
    }
  }
  return [hx, hy];
}

/* ---------- 生き物 ---------- */
const ART = {};

ART.phacops = (ctx, L, c, a) => {
  if (a.roll > 0.5) { // 丸まった姿
    const r = L * 0.25;
    ctx.save(); ctx.translate(0, L * 0.17 - r);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
    g.addColorStop(0, c.belly); g.addColorStop(1, c.body);
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = Math.max(1, L * 0.02); ctx.strokeStyle = c.line; ctx.stroke();
    ctx.strokeStyle = c.dark; ctx.lineWidth = Math.max(0.8, L * 0.014);
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(0, 0, r * (0.35 + i * 0.09), Math.PI * 0.7, Math.PI * 1.55); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(r * 0.45, -r * 0.35, r * 0.25, r * 0.2, -0.5, 0, TAU); ctx.fillStyle = c.eye; ctx.fill();
    ctx.restore(); return;
  }
  ctx.lineCap = 'round'; ctx.strokeStyle = c.line; ctx.lineWidth = Math.max(1, L * 0.028);
  for (let i = 0; i < 7; i++) {
    const x = L * (0.3 - i * 0.1), sw = Math.sin(a.ph * 2 + i * 0.9) * L * 0.045 * a.mv;
    ctx.beginPath(); ctx.moveTo(x, L * 0.1); ctx.lineTo(x + sw - L * 0.03, L * 0.19); ctx.stroke();
  }
  const dome = () => {
    ctx.beginPath(); ctx.moveTo(-L * 0.5, L * 0.13);
    ctx.bezierCurveTo(-L * 0.52, -L * 0.06, -L * 0.22, -L * 0.2, L * 0.08, -L * 0.22);
    ctx.bezierCurveTo(L * 0.38, -L * 0.25, L * 0.54, -L * 0.06, L * 0.5, L * 0.13);
    ctx.quadraticCurveTo(0, L * 0.19, -L * 0.5, L * 0.13); ctx.closePath();
  };
  dome(); fillGrad(ctx, c, L, 0.25, 0.16);
  ctx.save(); dome(); ctx.clip();
  ctx.strokeStyle = c.dark; ctx.lineWidth = Math.max(0.8, L * 0.016);
  for (let i = 0; i < 11; i++) { const x = -L * 0.4 + i * L * 0.045; ctx.beginPath(); ctx.moveTo(x, -L * 0.3); ctx.quadraticCurveTo(x - L * 0.03, 0, x + L * 0.01, L * 0.2); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(L * 0.12, -L * 0.3); ctx.quadraticCurveTo(L * 0.06, 0, L * 0.12, L * 0.2); ctx.lineWidth = Math.max(1, L * 0.024); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-L * 0.05, -L * 0.24, L * 0.5, L * 0.07, -0.05, 0, TAU); ctx.fillStyle = c.light; ctx.fill();
  dots(ctx, [[L * 0.3, -L * 0.17], [L * 0.38, -L * 0.12], [L * 0.33, -L * 0.07], [L * 0.42, -L * 0.04], [L * 0.24, -L * 0.2]], L * 0.016, c.dark);
  ctx.restore();
  // 方解石レンズの複眼
  ctx.save(); ctx.translate(L * 0.24, -L * 0.1); ctx.rotate(-0.25);
  ctx.beginPath(); ctx.ellipse(0, 0, L * 0.08, L * 0.065, 0, 0, TAU); ctx.fillStyle = c.eye; ctx.fill();
  ctx.lineWidth = Math.max(0.8, L * 0.014); ctx.strokeStyle = c.line; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) {
    ctx.beginPath(); ctx.arc(i * L * 0.028 + (j & 1) * L * 0.014, j * L * 0.024, L * 0.008, 0, TAU); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(L * 0.03, -L * 0.03, L * 0.018, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.restore();
};

ART.cephalaspis = (ctx, L, c, a) => {
  const sp = mkSpine(L, a.ph, 0.09 * a.sw, 0.35);
  const prof = u => { const w = bump(u, 0.35, 1.3); return [0.12 * w + 0.008, 0.08 * w + 0.008]; };
  finFold(ctx, sp, L, prof, 0.55, 0.72, 0.09, -1, c, 'rise');
  tail(ctx, sp, L, 'hetero', 0.3, c);
  bodyPath(ctx, sp, L, prof, 0.2, 1); fillGrad(ctx, c, L, 0.12, 0.08);
  bodySpots(ctx, sp, L, prof, 10, 0.014, c.dark, 7, 0.35, 0.85);
  // 胸びれ
  ctx.beginPath(); ctx.moveTo(-L * 0.1, L * 0.02); ctx.quadraticCurveTo(-L * 0.24, L * 0.06 + Math.sin(a.ph) * L * 0.02, -L * 0.28, L * 0.12); ctx.quadraticCurveTo(-L * 0.15, L * 0.1, -L * 0.08, L * 0.06); ctx.closePath(); finFill(ctx, c, L);
  // 頭の甲ら（馬てい形）
  ctx.beginPath(); ctx.moveTo(L * 0.52, L * 0.05);
  ctx.quadraticCurveTo(L * 0.46, -L * 0.12, L * 0.18, -L * 0.15);
  ctx.quadraticCurveTo(-L * 0.04, -L * 0.17, -L * 0.12, -L * 0.06);
  ctx.lineTo(-L * 0.22, L * 0.13);
  ctx.quadraticCurveTo(-L * 0.06, L * 0.06, L * 0.06, L * 0.07);
  ctx.quadraticCurveTo(L * 0.3, L * 0.09, L * 0.52, L * 0.05); ctx.closePath();
  const g = ctx.createLinearGradient(0, -L * 0.16, 0, L * 0.1);
  g.addColorStop(0, shadeSafe(c.accent, 0.15)); g.addColorStop(1, c.accent);
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = Math.max(1, L * 0.018); ctx.strokeStyle = c.line; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(L * 0.02, -L * 0.1, L * 0.07, L * 0.025, -0.15, 0, TAU); ctx.fillStyle = c.dark; ctx.fill();
  dots(ctx, [[L * 0.35, -L * 0.05], [L * 0.27, -L * 0.1], [L * 0.12, -L * 0.04], [L * 0.0, -L * 0.02], [L * 0.4, 0], [L * 0.2, L * 0.02]], L * 0.012, c.dark);
  ctx.beginPath(); ctx.ellipse(L * 0.2, -L * 0.13, L * 0.2, L * 0.025, -0.05, 0, TAU); ctx.fillStyle = c.light; ctx.fill();
  eye(ctx, L * 0.25, -L * 0.135, L * 0.05 * a.eyeK, c, a);
  smile(ctx, L * 0.5, L * 0.055, L * 0.07, c, L);
};

ART.bothriolepis = (ctx, L, c, a) => {
  const sp = mkSpine(L, a.ph, 0.09 * a.sw, 0.45);
  const prof = u => { const w = bump(u, 0.3, 1.2); return [0.12 * w + 0.008, 0.1 * w + 0.008]; };
  finFold(ctx, sp, L, prof, 0.5, 0.66, 0.08, -1, c, 'rise');
  tail(ctx, sp, L, 'hetero', 0.24, c);
  bodyPath(ctx, sp, L, prof, 0.4, 1); fillGrad(ctx, c, L, 0.12, 0.1);
  scaleNet(ctx, sp, L, prof, c.dark, 0.06);
  // よろいの箱
  const box = () => {
    ctx.beginPath(); ctx.moveTo(L * 0.5, L * 0.05);
    ctx.quadraticCurveTo(L * 0.5, -L * 0.11, L * 0.33, -L * 0.15);
    ctx.quadraticCurveTo(L * 0.14, -L * 0.22, -L * 0.02, -L * 0.17);
    ctx.quadraticCurveTo(-L * 0.12, -L * 0.13, -L * 0.12, -L * 0.02);
    ctx.lineTo(-L * 0.1, L * 0.11);
    ctx.quadraticCurveTo(L * 0.2, L * 0.15, L * 0.5, L * 0.05); ctx.closePath();
  };
  box(); fillGrad(ctx, { ...c, body: c.body, belly: c.belly }, L, 0.2, 0.13);
  ctx.save(); box(); ctx.clip();
  ctx.strokeStyle = c.dark; ctx.lineWidth = Math.max(0.8, L * 0.014);
  ctx.beginPath(); ctx.moveTo(L * 0.25, -L * 0.25); ctx.quadraticCurveTo(L * 0.2, 0, L * 0.24, L * 0.2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-L * 0.2, L * 0.01); ctx.quadraticCurveTo(L * 0.2, -L * 0.03, L * 0.55, L * 0.0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(L * 0.05, -L * 0.25); ctx.lineTo(L * 0.08, L * 0.2); ctx.stroke();
  dots(ctx, [[L * 0.12, -L * 0.08], [-L * 0.04, -L * 0.07], [L * 0.16, L * 0.06], [-L * 0.03, L * 0.06], [L * 0.38, L * 0.04]], L * 0.012, c.dark);
  ctx.beginPath(); ctx.ellipse(L * 0.15, -L * 0.17, L * 0.25, L * 0.03, 0, 0, TAU); ctx.fillStyle = c.light; ctx.fill();
  ctx.restore();
  // 腕のような胸びれ（こぐ）
  const sw = Math.sin(a.ph * 0.9);
  limb(ctx, L * 0.2, L * 0.08, 1.75 + sw * 0.3, L * 0.16, 2.75 + sw * 0.25, L * 0.17, L * 0.05, { ...c, body: c.accent }, 0, L);
  eye(ctx, L * 0.33, -L * 0.135, L * 0.048 * a.eyeK, c, a);
  smile(ctx, L * 0.5, L * 0.05, L * 0.06, c, L);
};

ART.eusthenopteron = (ctx, L, c, a) => {
  const sp = mkSpine(L, a.ph, 0.09 * a.sw, 0.15);
  const prof = u => { const w = bump(u, 0.45, 1.0); return [0.11 * w + 0.012, 0.1 * w + 0.012]; };
  finFold(ctx, sp, L, prof, 0.52, 0.62, 0.07, -1, c);
  finFold(ctx, sp, L, prof, 0.66, 0.76, 0.06, -1, c);
  finFold(ctx, sp, L, prof, 0.66, 0.77, 0.06, 1, c);
  tail(ctx, sp, L, 'diphy', 0.27, c);
  // 奥の胸びれ
  at(ctx, sp, 0.22, () => { ctx.beginPath(); ctx.ellipse(-L * 0.07, L * 0.06, L * 0.07, L * 0.025, 0.5, 0, TAU); ctx.fillStyle = c.dark; ctx.fill(); });
  bodyPath(ctx, sp, L, prof); fillGrad(ctx, c, L, 0.12, 0.11);
  scaleNet(ctx, sp, L, prof, c.dark);
  ctx.beginPath(); for (let u = 0.25; u <= 0.95; u += 0.05) { const p = sp(u); u === 0.25 ? ctx.moveTo(p.x, p.y - L * 0.01) : ctx.lineTo(p.x, p.y - L * 0.01); }
  ctx.strokeStyle = c.light; ctx.lineWidth = Math.max(0.8, L * 0.01); ctx.stroke();
  // 肉のついたひれ（中に腕の骨）
  const lobe = (u, ang) => at(ctx, sp, u, () => {
    ctx.save(); ctx.translate(-L * 0.01, prof(u)[1] * L * 0.92); ctx.rotate(ang + Math.sin(a.ph * 0.7) * 0.2);
    ctx.beginPath(); ctx.ellipse(-L * 0.09, 0, L * 0.1, L * 0.035, 0, 0, TAU); finFill(ctx, c, L);
    ctx.beginPath(); ctx.ellipse(-L * 0.045, 0, L * 0.05, L * 0.024, 0, 0, TAU); ctx.fillStyle = c.belly; ctx.fill(); ctx.strokeStyle = c.line; ctx.lineWidth = Math.max(0.7, L * 0.01); ctx.stroke();
    ctx.restore();
  });
  lobe(0.2, 0.7); lobe(0.47, 0.55);
  eye(ctx, L * 0.38, -L * 0.03, L * 0.045 * a.eyeK, c, a);
  smile(ctx, L * 0.49, L * 0.025, L * 0.12, c, L);
};

ART.dipterus = (ctx, L, c, a) => {
  const sp = mkSpine(L, a.ph, 0.1 * a.sw, 0.15);
  const prof = u => { const w = bump(u, 0.38, 1.1); return [0.12 * w + 0.01, 0.11 * w + 0.01]; };
  finFold(ctx, sp, L, prof, 0.55, 0.66, 0.08, -1, c);
  finFold(ctx, sp, L, prof, 0.7, 0.82, 0.07, -1, c);
  finFold(ctx, sp, L, prof, 0.7, 0.82, 0.06, 1, c);
  tail(ctx, sp, L, 'hetero', 0.24, c);
  bodyPath(ctx, sp, L, prof); fillGrad(ctx, c, L, 0.13, 0.12);
  bodySpots(ctx, sp, L, prof, 16, 0.018, c.dark, 3, 0.18, 0.9);
  const leaf = (u, ang) => at(ctx, sp, u, () => {
    ctx.save(); ctx.translate(0, prof(u)[1] * L * 0.92); ctx.rotate(ang + Math.sin(a.ph * 0.8 + u * 5) * 0.25);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-L * 0.08, -L * 0.04, -L * 0.18, 0); ctx.quadraticCurveTo(-L * 0.08, L * 0.04, 0, 0); ctx.closePath(); finFill(ctx, c, L);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-L * 0.15, 0); ctx.strokeStyle = c.line; ctx.lineWidth = Math.max(0.6, L * 0.008); ctx.stroke();
    ctx.restore();
  });
  leaf(0.2, 0.75); leaf(0.48, 0.6);
  eye(ctx, L * 0.37, -L * 0.035, L * 0.045 * a.eyeK, c, a);
  smile(ctx, L * 0.48, L * 0.03, L * 0.07, c, L);
};

ART.manticoceras = (ctx, L, c, a) => {
  const R = L * 0.3, cx = L * 0.12, cy = 0;
  // うしろにたなびく腕
  ctx.lineCap = 'round';
  for (let k = 0; k < 8; k++) {
    const bx = cx - R * 0.85, by = cy + R * 0.25 + k * L * 0.012;
    const ex = -L * 0.42 - (k % 3) * L * 0.03, ey = cy + R * 0.05 + k * L * 0.03 + Math.sin(a.t * 3 + k) * L * 0.03;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo((bx + ex) / 2, by + Math.sin(a.t * 2.4 + k * 0.8) * L * 0.06, ex, ey);
    ctx.lineWidth = Math.max(1.4, L * 0.05); ctx.strokeStyle = c.line; ctx.stroke();
    ctx.lineWidth = Math.max(0.8, L * 0.032); ctx.strokeStyle = c.accent; ctx.stroke();
  }
  // 頭
  ctx.beginPath(); ctx.ellipse(cx - R * 0.95, cy + R * 0.3, R * 0.36, R * 0.3, 0.2, 0, TAU);
  ctx.fillStyle = c.belly; ctx.fill(); ctx.lineWidth = Math.max(1, L * 0.02); ctx.strokeStyle = c.line; ctx.stroke();
  // 殻
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU);
  const g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.4, R * 0.1, cx, cy, R);
  g.addColorStop(0, c.belly); g.addColorStop(1, c.body);
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = Math.max(1, L * 0.022); ctx.strokeStyle = c.line; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  // 縞もよう
  ctx.strokeStyle = c.accent; ctx.lineWidth = Math.max(1, L * 0.04); ctx.globalAlpha = 0.55;
  for (let i = 0; i < 6; i++) {
    const ang = i * 1.05 + 0.4;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * R * 0.2, cy + Math.sin(ang) * R * 0.2);
    ctx.quadraticCurveTo(cx + Math.cos(ang + 0.5) * R * 0.7, cy + Math.sin(ang + 0.5) * R * 0.7, cx + Math.cos(ang + 0.3) * R * 1.1, cy + Math.sin(ang + 0.3) * R * 1.1); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // ジグザグの縫合線
  ctx.strokeStyle = c.line; ctx.lineWidth = Math.max(0.7, L * 0.012);
  for (let s = 0; s < 3; s++) {
    const ang = 2.4 + s * 0.55;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const rr = R * (0.35 + i * 0.11), da = (i % 2 ? 0.12 : -0.05);
      const x = cx + Math.cos(ang + da) * rr, y = cy + Math.sin(ang + da) * rr;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx + R * 0.05, cy - R * 0.05, R * 0.17, 0, TAU); ctx.fillStyle = c.dark; ctx.fill();
  ctx.beginPath(); ctx.arc(cx - R * 0.3, cy - R * 0.45, R * 0.18, 0, TAU); ctx.fillStyle = c.light; ctx.fill();
  eye(ctx, cx - R * 1.08, cy + R * 0.2, L * 0.065 * a.eyeK, c, a);
};

ART.coccosteus = (ctx, L, c, a) => {
  const sp = mkSpine(L, a.ph, 0.11 * a.sw, 0.4);
  const prof = u => { const w = bump(u, 0.35, 1.4); return [0.14 * w + 0.008, 0.12 * w + 0.008]; };
  finFold(ctx, sp, L, prof, 0.48, 0.78, 0.07, -1, c, 'arch');
  finFold(ctx, sp, L, prof, 0.72, 0.86, 0.05, 1, c);
  tail(ctx, sp, L, 'point', 0.2, c);
  bodyPath(ctx, sp, L, prof); fillGrad(ctx, c, L, 0.14, 0.12);
  ctx.beginPath(); ctx.moveTo(-L * 0.02, L * 0.05); ctx.quadraticCurveTo(-L * 0.16, L * 0.1 + Math.sin(a.ph) * L * 0.02, -L * 0.22, L * 0.16); ctx.quadraticCurveTo(-L * 0.09, L * 0.14, -L * 0.0, L * 0.1); ctx.closePath(); finFill(ctx, c, L);
  const m = a.mouth || 0;
  // 下あご
  ctx.save(); ctx.translate(L * 0.28, L * 0.06); ctx.rotate(m * 0.5);
  ctx.beginPath(); ctx.moveTo(0, -L * 0.02); ctx.lineTo(L * 0.22, -L * 0.015); ctx.lineTo(L * 0.21, -L * 0.05); ctx.lineTo(L * 0.18, L * 0.02); ctx.quadraticCurveTo(L * 0.08, L * 0.05, 0, L * 0.03); ctx.closePath();
  ctx.fillStyle = c.accent; ctx.fill(); ctx.lineWidth = Math.max(1, L * 0.014); ctx.strokeStyle = c.line; ctx.stroke(); ctx.restore();
  if (m > 0.05) { ctx.beginPath(); ctx.moveTo(L * 0.3, L * 0.04); ctx.lineTo(L * 0.48, L * 0.04); ctx.lineTo(L * 0.3 + Math.cos(m * 0.5) * L * 0.2, L * 0.05 + Math.sin(m * 0.5) * L * 0.2); ctx.closePath(); ctx.fillStyle = '#3a1418'; ctx.fill(); }
  // 頭と胴のよろい
  const armor = () => {
    ctx.beginPath(); ctx.moveTo(L * 0.5, L * 0.04);
    ctx.quadraticCurveTo(L * 0.48, -L * 0.12, L * 0.28, -L * 0.15);
    ctx.lineTo(L * 0.02, -L * 0.15); ctx.quadraticCurveTo(-L * 0.05, -L * 0.1, -L * 0.04, L * 0.0);
    ctx.lineTo(L * 0.02, L * 0.11); ctx.quadraticCurveTo(L * 0.22, L * 0.1, L * 0.5, L * 0.04); ctx.closePath();
  };
  armor(); const g = ctx.createLinearGradient(0, -L * 0.15, 0, L * 0.1); g.addColorStop(0, shadeSafe(c.accent, 0.2)); g.addColorStop(1, c.accent);
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = Math.max(1, L * 0.016); ctx.strokeStyle = c.line; ctx.stroke();
  ctx.save(); armor(); ctx.clip(); ctx.strokeStyle = c.line; ctx.lineWidth = Math.max(0.7, L * 0.01);
  ctx.beginPath(); ctx.moveTo(L * 0.15, -L * 0.2); ctx.quadraticCurveTo(L * 0.12, 0, L * 0.16, L * 0.15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-L * 0.1, -L * 0.03); ctx.lineTo(L * 0.3, -L * 0.04); ctx.stroke();
  dots(ctx, [[L * 0.06, -L * 0.09], [L * 0.22, -L * 0.1], [L * 0.04, L * 0.04], [L * 0.24, L * 0.05], [L * 0.35, -L * 0.08]], L * 0.01, c.dark);
  ctx.beginPath(); ctx.ellipse(L * 0.25, -L * 0.14, L * 0.22, L * 0.025, 0, 0, TAU); ctx.fillStyle = c.light; ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(L * 0.5, L * 0.04); ctx.lineTo(L * 0.47, L * 0.08); ctx.lineTo(L * 0.44, L * 0.045); ctx.fillStyle = '#f3eee2'; ctx.fill();
  ctx.beginPath(); ctx.arc(L * 0.36, -L * 0.05, L * 0.062 * a.eyeK, 0, TAU); ctx.fillStyle = c.dark; ctx.fill();
  eye(ctx, L * 0.36, -L * 0.05, L * 0.048 * a.eyeK, c, a);
};

function sharkBody(ctx, L, c, a, opts) {
  const sp = mkSpine(L, a.ph, 0.07 * a.sw, 0.3);
  const prof = u => { const w = bump(u, 0.5, 1.25); return [opts.top * w + 0.008, opts.bot * w + 0.008]; };
  // 背びれ（前）
  if (opts.anvil) {
    at(ctx, sp, 0.32, () => {
      const h = L * 0.17, t = prof(0.32)[0] * L;
      ctx.beginPath(); ctx.moveTo(L * 0.04, -t + 2); ctx.quadraticCurveTo(L * 0.02, -t - h * 0.5, L * 0.07, -t - h * 0.92);
      ctx.quadraticCurveTo(L * 0.075, -t - h * 1.08, L * 0.03, -t - h * 1.06); ctx.lineTo(-L * 0.08, -t - h * 1.06);
      ctx.quadraticCurveTo(-L * 0.12, -t - h * 1.04, -L * 0.1, -t - h * 0.9); ctx.quadraticCurveTo(-L * 0.05, -t - h * 0.5, -L * 0.05, -t + 2); ctx.closePath(); finFill(ctx, c, L, 1);
      ctx.strokeStyle = c.belly; ctx.lineWidth = Math.max(0.8, L * 0.008); ctx.lineCap = 'round';
      for (let i = 0; i < 11; i++) { const x = -L * 0.09 + i * L * 0.016, wob = Math.sin(a.t * 2 + i) * L * 0.003; ctx.beginPath(); ctx.moveTo(x, -t - h * 1.02); ctx.lineTo(x + wob, -t - h * 1.02 - L * 0.018); ctx.stroke(); }
    });
  } else {
    at(ctx, sp, 0.32, () => {
      const t = prof(0.32)[0] * L;
      ctx.beginPath(); ctx.moveTo(L * 0.06, -t + 2); ctx.lineTo(-L * 0.02, -t - L * 0.14); ctx.quadraticCurveTo(-L * 0.06, -t - L * 0.05, -L * 0.1, -t + 2); ctx.closePath(); finFill(ctx, c, L, 1);
      ctx.beginPath(); ctx.moveTo(L * 0.06, -t + 2); ctx.lineTo(-L * 0.02, -t - L * 0.15); ctx.strokeStyle = c.line; ctx.lineWidth = Math.max(1, L * 0.014); ctx.stroke();
    });
  }
  at(ctx, sp, 0.68, () => { const t = prof(0.68)[0] * L; ctx.beginPath(); ctx.moveTo(L * 0.04, -t + 2); ctx.lineTo(-L * 0.02, -t - L * 0.07); ctx.quadraticCurveTo(-L * 0.04, -t - L * 0.02, -L * 0.07, -t + 2); ctx.closePath(); finFill(ctx, c, L, 1); });
  tail(ctx, sp, L, 'shark', 0.3, c);
  bodyPath(ctx, sp, L, prof); fillGrad(ctx, c, L, opts.top, opts.bot);
  // しま／トゲ
  if (opts.anvil) dots(ctx, [[L * 0.36, -L * 0.07], [L * 0.32, -L * 0.08], [L * 0.28, -L * 0.085], [L * 0.24, -L * 0.088]], L * 0.01, c.line);
  ctx.strokeStyle = c.dark; ctx.lineWidth = Math.max(0.8, L * 0.01);
  for (let i = 0; i < 5; i++) { const x = L * (0.3 - i * 0.022); ctx.beginPath(); ctx.moveTo(x, -L * 0.03); ctx.quadraticCurveTo(x - L * 0.012, 0, x, L * 0.04); ctx.stroke(); }
  // 胸びれ
  at(ctx, sp, 0.27, () => {
    const b = prof(0.27)[1] * L * 0.5;
    ctx.beginPath(); ctx.moveTo(L * 0.02, b); ctx.quadraticCurveTo(-L * 0.08, b + L * 0.06, -L * 0.16, b + L * 0.12 + Math.sin(a.ph * 0.6) * L * 0.015); ctx.quadraticCurveTo(-L * 0.08, b + L * 0.03, -L * 0.06, b); ctx.closePath(); finFill(ctx, c, L, 1);
  });
  eye(ctx, L * 0.38, -L * 0.025, L * 0.036 * a.eyeK, c, a);
  smile(ctx, L * 0.5, L * 0.015, L * 0.06, c, L);
}
ART.cladoselache = (ctx, L, c, a) => sharkBody(ctx, L, c, a, { top: 0.1, bot: 0.085 });
ART.stethacanthus = (ctx, L, c, a) => sharkBody(ctx, L, c, a, { top: 0.115, bot: 0.1, anvil: true });

ART.panderichthys = (ctx, L, c, a) => {
  const sp = mkSpine(L, a.ph, 0.1 * a.sw, 0.2);
  const prof = u => { const w = bump(u, 0.6, 1.0); let top = 0.085 * w + 0.01; if (u < 0.3) top *= 0.75 + u * 0.8; return [top, 0.09 * w + 0.01]; };
  finFold(ctx, sp, L, prof, 0.74, 1, 0.05, -1, c, 'rise');
  finFold(ctx, sp, L, prof, 0.78, 1, 0.04, 1, c, 'rise');
  tail(ctx, sp, L, 'point', 0.13, c);
  bodyPath(ctx, sp, L, prof); fillGrad(ctx, c, L, 0.1, 0.1);
  bodySpots(ctx, sp, L, prof, 18, 0.016, c.dark, 11, 0.15, 0.9);
  scaleNet(ctx, sp, L, prof, c.dark, 0.05);
  const lobe = (u, ang) => at(ctx, sp, u, () => {
    ctx.save(); ctx.translate(0, prof(u)[1] * L * 0.92); ctx.rotate(ang + Math.sin(a.ph * 0.7 + u * 4) * 0.25);
    ctx.beginPath(); ctx.ellipse(-L * 0.07, 0, L * 0.085, L * 0.03, 0, 0, TAU); finFill(ctx, c, L);
    ctx.beginPath(); ctx.ellipse(-L * 0.035, 0, L * 0.04, L * 0.02, 0, 0, TAU); ctx.fillStyle = c.belly; ctx.fill(); ctx.restore();
  });
  lobe(0.24, 0.75); lobe(0.5, 0.6);
  eye(ctx, L * 0.36, -L * 0.055, L * 0.04 * a.eyeK, c, a);
  smile(ctx, L * 0.49, L * 0.01, L * 0.13, c, L);
};

const clampN = (v, a, b) => v < a ? a : v > b ? b : v;
// ひれの先（ティクターリクの胸びれ）
function finTip(ctx, x, y, ang, L, c) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(-L * 0.01, -L * 0.025); ctx.quadraticCurveTo(L * 0.09, -L * 0.04, L * 0.11, 0); ctx.quadraticCurveTo(L * 0.09, L * 0.04, -L * 0.01, L * 0.025); ctx.closePath();
  finFill(ctx, c, L);
  ctx.strokeStyle = c.line; ctx.lineWidth = Math.max(0.5, L * 0.005);
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L * 0.1, i * L * 0.012); ctx.stroke(); }
  ctx.restore();
}
// 四肢動物（ティクターリク／アカントステガ／イクチオステガ）
function tetrapod(ctx, L, c, a, o) {
  const land = a.land;
  const sp = mkSpine(L, a.ph, land ? 0.025 : 0.1 * a.sw, o.stiff);
  const prof = u => {
    const w = bump(u, o.pa, o.pb);
    let top = o.top * w + 0.009;
    if (u < 0.28) top *= o.flat + u * (1 - o.flat) / 0.28;
    if (o.neck && u > 0.2 && u < 0.3) top *= 0.94;
    return [top, o.bot * w + 0.009];
  };
  if (o.foldTop) finFold(ctx, sp, L, prof, o.foldStart, 1, o.foldTop, -1, c, 'rise');
  if (o.foldBot) finFold(ctx, sp, L, prof, o.foldStart + 0.1, 1, o.foldBot, 1, c, 'rise');
  tail(ctx, sp, L, 'point', 0.1, c);
  const ground = L * (o.foot);
  const walk = land ? a.walkPh : 0;
  const limbs = (near) => {
    for (const [u, kind] of [[o.front, 'f'], [o.hind, 'h']]) {
      const p = sp(u), b = prof(u)[1] * L * 0.55;
      const phase = (kind === 'f' ? 0 : Math.PI) + (near ? 0 : Math.PI);
      const len = kind === 'f' ? o.armLen : o.legLen;
      const digits = kind === 'f' ? o.dF : o.dH;
      const w = (kind === 'f' ? o.armW : o.legW) * L;
      const cc = near ? c : { ...c, body: c.accent };
      if (land) {
        const push = (a.push || 0) * L * 0.03;
        const hx = p.x, hy = p.y + b - push;
        const l1 = len * L * 0.52, l2 = len * L * 0.5;
        const fx = hx + Math.sin(walk + phase) * L * 0.06 + (kind === 'f' ? L * 0.03 : -L * 0.02);
        const fy = ground - Math.max(0, Math.cos(walk + phase)) * L * 0.03;
        let dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy);
        const dd = Math.min(d, l1 + l2 - 0.01), th = Math.atan2(dy, dx);
        const al = Math.acos(clampN((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1));
        const a1 = th + (kind === 'f' ? al : -al);
        const kx = hx + Math.cos(a1) * l1, ky = hy + Math.sin(a1) * l1;
        const end = limb(ctx, hx, hy, a1, l1, Math.atan2(fy - ky, fx - kx), Math.hypot(fx - kx, fy - ky), w, cc, o.finLimb && kind === 'f' ? 0 : digits, L, o.toe);
        if (o.finLimb && kind === 'f') finTip(ctx, end[0], end[1], 0.15, L, cc);
      } else {
        const sw = Math.sin(a.ph * 0.8 + phase) * 0.3;
        if (o.finLimb && kind === 'f') {
          const end = limb(ctx, p.x, p.y + b, 2.0 + sw, len * L * 0.5, 2.7 + sw, len * L * 0.4, w, cc, 0, L);
          finTip(ctx, end[0], end[1], 2.7 + sw, L, cc);
        } else {
          limb(ctx, p.x, p.y + b, 2.0 + sw, len * L * 0.5, 2.7 + sw * 0.5, len * L * 0.45, w, cc, digits, L, o.toe);
        }
      }
    }
  };
  limbs(false);
  bodyPath(ctx, sp, L, prof); fillGrad(ctx, c, L, o.top + 0.01, o.bot + 0.01);
  if (o.bands) {
    ctx.save(); bodyPath(ctx, sp, L, prof); ctx.clip(); ctx.fillStyle = c.dark;
    for (let i = 0; i < o.bands; i++) { const u = 0.32 + i * 0.09, p = sp(u); ctx.beginPath(); ctx.ellipse(p.x, p.y - prof(u)[0] * L * 0.8, L * 0.025, prof(u)[0] * L * 0.6, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  if (o.ribs) {
    ctx.save(); bodyPath(ctx, sp, L, prof); ctx.clip(); ctx.strokeStyle = c.dark; ctx.lineWidth = Math.max(0.8, L * 0.01);
    for (let i = 0; i < 7; i++) { const u = 0.3 + i * 0.035, p = sp(u); ctx.beginPath(); ctx.moveTo(p.x, p.y - L * 0.06); ctx.quadraticCurveTo(p.x - L * 0.02, p.y, p.x, p.y + L * 0.06); ctx.stroke(); }
    ctx.restore();
  }
  if (o.scales) scaleNet(ctx, sp, L, prof, c.dark, 0.045);
  ctx.beginPath(); ctx.ellipse(sp(0.4).x, sp(0.4).y - prof(0.4)[0] * L * 0.6, L * 0.2, L * 0.018, 0, 0, TAU); ctx.fillStyle = c.light; ctx.fill();
  limbs(true);
  // 頭の上の目
  const ex = L * o.eyeX, ey = -prof(0.5 - o.eyeX)[0] * L * 0.85;
  ctx.beginPath(); ctx.arc(ex, ey, L * 0.04 * a.eyeK, Math.PI, TAU); ctx.fillStyle = c.body; ctx.fill(); ctx.strokeStyle = c.line; ctx.lineWidth = Math.max(0.8, L * 0.012); ctx.stroke();
  eye(ctx, ex, ey, L * 0.034 * a.eyeK, c, a);
  smile(ctx, L * 0.49, L * 0.012, L * 0.14, c, L);
  if (o.gills) { ctx.strokeStyle = c.dark; ctx.lineWidth = Math.max(0.8, L * 0.01); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(L * (0.27 - i * 0.02), L * 0.0, L * 0.035, -0.9, 0.9); ctx.stroke(); } }
}
ART.tiktaalik = (ctx, L, c, a) => tetrapod(ctx, L, c, a, {
  stiff: 0.28, pa: 0.55, pb: 1.05, top: 0.085, bot: 0.09, flat: 0.62, neck: true, foldTop: 0.045, foldBot: 0.035, foldStart: 0.74,
  front: 0.27, hind: 0.56, armLen: 0.2, legLen: 0.12, armW: 0.042, legW: 0.03, dF: 0, dH: 0, finLimb: true, foot: 0.17, toe: 0.04,
  eyeX: 0.33, bands: 5, scales: true,
});
ART.acanthostega = (ctx, L, c, a) => tetrapod(ctx, L, c, a, {
  stiff: 0.22, pa: 0.5, pb: 1.25, top: 0.08, bot: 0.08, flat: 0.6, foldTop: 0.08, foldBot: 0.06, foldStart: 0.55,
  front: 0.28, hind: 0.55, armLen: 0.17, legLen: 0.19, armW: 0.028, legW: 0.03, dF: 8, dH: 8, foot: 0.15, toe: 0.045,
  eyeX: 0.36, gills: true,
});
ART.ichthyostega = (ctx, L, c, a) => tetrapod(ctx, L, c, a, {
  stiff: 0.3, pa: 0.48, pb: 1.15, top: 0.105, bot: 0.1, flat: 0.62, foldTop: 0.05, foldBot: 0, foldStart: 0.68,
  front: 0.29, hind: 0.6, armLen: 0.2, legLen: 0.18, armW: 0.045, legW: 0.04, dF: 5, dH: 7, foot: 0.17, toe: 0.05,
  eyeX: 0.35, ribs: true,
});

ART.dunkleosteus = (ctx, L, c, a) => {
  const sp = mkSpine(L, a.ph, 0.06 * a.sw, 0.42);
  const prof = u => { const w = bump(u, 0.38, 1.25); return [0.15 * w + 0.006, 0.135 * w + 0.006]; };
  at(ctx, sp, 0.5, () => { const t = prof(0.5)[0] * L; ctx.beginPath(); ctx.moveTo(L * 0.06, -t + 2); ctx.lineTo(-L * 0.03, -t - L * 0.09); ctx.quadraticCurveTo(-L * 0.06, -t - L * 0.03, -L * 0.1, -t + 2); ctx.closePath(); finFill(ctx, c, L, 1); });
  tail(ctx, sp, L, 'shark', 0.26, c);
  bodyPath(ctx, sp, L, prof); fillGrad(ctx, c, L, 0.15, 0.14);
  at(ctx, sp, 0.42, () => { const b = prof(0.42)[1] * L * 0.4; ctx.beginPath(); ctx.moveTo(L * 0.03, b); ctx.quadraticCurveTo(-L * 0.06, b + L * 0.05, -L * 0.12, b + L * 0.09 + Math.sin(a.ph * 0.6) * L * 0.01); ctx.quadraticCurveTo(-L * 0.05, b + L * 0.02, -L * 0.04, b); ctx.closePath(); finFill(ctx, c, L, 1); });
  const m = a.mouth || 0;
  // 口の中
  if (m > 0.05) {
    ctx.beginPath(); ctx.moveTo(L * 0.27, L * 0.05); ctx.lineTo(L * 0.5, L * 0.03);
    ctx.lineTo(L * 0.27 + Math.cos(m * 0.6) * L * 0.23, L * 0.06 + Math.sin(m * 0.6) * L * 0.23); ctx.closePath(); ctx.fillStyle = '#3d1217'; ctx.fill();
  }
  // 下あごの刃
  ctx.save(); ctx.translate(L * 0.27, L * 0.06); ctx.rotate(m * 0.6);
  ctx.beginPath(); ctx.moveTo(0, -L * 0.02); ctx.lineTo(L * 0.2, -L * 0.03); ctx.lineTo(L * 0.235, -L * 0.075); ctx.lineTo(L * 0.215, L * 0.0);
  ctx.quadraticCurveTo(L * 0.1, L * 0.05, 0, L * 0.035); ctx.closePath();
  ctx.fillStyle = c.accent; ctx.fill(); ctx.lineWidth = Math.max(1, L * 0.01); ctx.strokeStyle = c.line; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(L * 0.2, -L * 0.03); ctx.lineTo(L * 0.235, -L * 0.075); ctx.lineTo(L * 0.215, -L * 0.02); ctx.fillStyle = '#f4f1e8'; ctx.fill();
  ctx.restore();
  // 頭と胴のよろい
  const armor = () => {
    ctx.beginPath(); ctx.moveTo(L * 0.5, L * 0.03);
    ctx.quadraticCurveTo(L * 0.5, -L * 0.1, L * 0.36, -L * 0.15);
    ctx.quadraticCurveTo(L * 0.2, -L * 0.2, L * 0.04, -L * 0.18);
    ctx.quadraticCurveTo(-L * 0.06, -L * 0.13, -L * 0.06, -L * 0.02);
    ctx.lineTo(-L * 0.02, L * 0.13); ctx.quadraticCurveTo(L * 0.14, L * 0.11, L * 0.27, L * 0.06);
    ctx.lineTo(L * 0.5, L * 0.03); ctx.closePath();
  };
  armor(); const g = ctx.createLinearGradient(0, -L * 0.2, 0, L * 0.12); g.addColorStop(0, shadeSafe(c.accent, 0.25)); g.addColorStop(1, c.accent);
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = Math.max(1, L * 0.01); ctx.strokeStyle = c.line; ctx.stroke();
  ctx.save(); armor(); ctx.clip(); ctx.strokeStyle = c.line; ctx.lineWidth = Math.max(0.8, L * 0.007);
  ctx.beginPath(); ctx.moveTo(L * 0.14, -L * 0.25); ctx.quadraticCurveTo(L * 0.1, -L * 0.02, L * 0.14, L * 0.15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(L * 0.3, -L * 0.2); ctx.quadraticCurveTo(L * 0.25, -L * 0.1, L * 0.3, -L * 0.0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-L * 0.08, -L * 0.04); ctx.quadraticCurveTo(L * 0.2, -L * 0.08, L * 0.5, -L * 0.03); ctx.stroke();
  const rnd = seeded(42); ctx.fillStyle = c.dark;
  for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc(-L * 0.05 + rnd() * L * 0.5, -L * 0.17 + rnd() * L * 0.27, L * 0.004, 0, TAU); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(L * 0.22, -L * 0.16, L * 0.22, L * 0.022, -0.05, 0, TAU); ctx.fillStyle = c.light; ctx.fill();
  ctx.restore();
  // 上あごのキバ
  ctx.beginPath(); ctx.moveTo(L * 0.5, L * 0.03); ctx.lineTo(L * 0.485, L * 0.085); ctx.lineTo(L * 0.455, L * 0.035); ctx.closePath(); ctx.fillStyle = '#f4f1e8'; ctx.fill(); ctx.strokeStyle = c.line; ctx.lineWidth = Math.max(0.8, L * 0.006); ctx.stroke();
  ctx.beginPath(); ctx.arc(L * 0.37, -L * 0.065, L * 0.045 * a.eyeK, 0, TAU); ctx.fillStyle = shadeSafe(c.accent, -0.2); ctx.fill(); ctx.strokeStyle = c.line; ctx.stroke();
  eye(ctx, L * 0.37, -L * 0.065, L * 0.032 * a.eyeK, c, a);
};

ART.jaekelopterus = (ctx, L, c, a) => {
  ctx.save(); ctx.scale(1, 0.62);
  const sw = (i) => Math.sin(a.ph * 0.6 - i * 0.5) * L * 0.012 * (0.4 + a.sw);
  // 尾剣
  const ty = sw(13);
  ctx.beginPath(); ctx.moveTo(-L * 0.36, ty - L * 0.03); ctx.lineTo(-L * 0.42, ty - L * 0.07); ctx.lineTo(-L * 0.5, ty); ctx.lineTo(-L * 0.42, ty + L * 0.07); ctx.lineTo(-L * 0.36, ty + L * 0.03); ctx.closePath(); finFill(ctx, c, L, 1);
  // 泳ぐためのオールのあし
  const row = Math.sin(a.ph * 0.9);
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(L * 0.12, s * L * 0.13); ctx.rotate(s * (2.3 + row * 0.35));
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L * 0.14, 0); ctx.lineWidth = Math.max(1.5, L * 0.026); ctx.strokeStyle = c.line; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(L * 0.19, 0, L * 0.08, L * 0.045, 0, 0, TAU); finFill(ctx, c, L, 1); ctx.restore();
    for (let k = 0; k < 4; k++) {
      ctx.beginPath(); ctx.moveTo(L * (0.16 + k * 0.035), s * L * 0.11); ctx.lineTo(L * (0.2 + k * 0.045), s * L * (0.21 + Math.sin(a.ph * 2 + k) * 0.02 * a.mv));
      ctx.lineWidth = Math.max(1, L * 0.012); ctx.strokeStyle = c.line; ctx.stroke();
    }
  }
  // 腹部の体節
  for (let i = 12; i >= 0; i--) {
    const x = L * 0.1 - i * L * 0.038, w = L * (0.3 - Math.pow(i / 12, 1.3) * 0.23), y = sw(i);
    ctx.beginPath(); ctx.ellipse(x, y, L * 0.03, w / 2, 0, 0, TAU);
    ctx.fillStyle = i % 2 ? c.body : shadeSafe(c.body, 0.08); ctx.fill(); ctx.lineWidth = Math.max(0.8, L * 0.008); ctx.strokeStyle = c.line; ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(-L * 0.1, -L * 0.03, L * 0.24, L * 0.022, 0, 0, TAU); ctx.fillStyle = c.light; ctx.fill();
  // 頭胸部
  ctx.beginPath(); ctx.moveTo(L * 0.09, -L * 0.15); ctx.quadraticCurveTo(L * 0.2, -L * 0.16, L * 0.28, -L * 0.12); ctx.quadraticCurveTo(L * 0.36, 0, L * 0.28, L * 0.12); ctx.quadraticCurveTo(L * 0.2, L * 0.16, L * 0.09, L * 0.15); ctx.closePath();
  const g = ctx.createLinearGradient(L * 0.1, 0, L * 0.34, 0); g.addColorStop(0, c.body); g.addColorStop(1, c.belly);
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = Math.max(1, L * 0.01); ctx.strokeStyle = c.line; ctx.stroke();
  // ハサミ（鋏角）
  const open = 0.25 + 0.2 * Math.sin(a.t * 1.3) + (a.mouth || 0) * 0.4;
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(L * 0.31, s * L * 0.05); ctx.rotate(s * -0.12);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L * 0.12, 0); ctx.lineWidth = Math.max(2, L * 0.03); ctx.strokeStyle = c.line; ctx.lineCap = 'round'; ctx.stroke();
    ctx.lineWidth = Math.max(1.2, L * 0.02); ctx.strokeStyle = c.accent; ctx.stroke();
    ctx.translate(L * 0.12, 0);
    for (const k of [-1, 1]) {
      ctx.save(); ctx.rotate(k * open * 0.5);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * 0.06, k * L * 0.02, L * 0.11, 0);
      ctx.lineWidth = Math.max(1.4, L * 0.016); ctx.strokeStyle = c.line; ctx.stroke();
      for (let t = 1; t < 5; t++) { ctx.beginPath(); ctx.moveTo(L * t * 0.022, k * L * 0.008); ctx.lineTo(L * t * 0.022 + L * 0.004, -k * L * 0.012); ctx.lineWidth = Math.max(0.6, L * 0.005); ctx.stroke(); }
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
  // 複眼
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(L * 0.24, s * L * 0.06, L * 0.035, L * 0.024, 0, 0, TAU); ctx.fillStyle = c.eye; ctx.fill();
    ctx.beginPath(); ctx.arc(L * 0.25, s * L * 0.06 - L * 0.008, L * 0.01, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
  }
};

// rainbow パレットの hsl 文字列にも使える shade
function shadeSafe(col, t) { return col[0] === '#' ? shadeHex(col, t) : col; }

/* 生き物を1匹描く（ctx はすでに位置・向きに合わせてある） */
function drawSpecies(ctx, id, colors, anim, L) {
  const fn = ART[id];
  if (fn) fn(ctx, L, colors, anim);
}

/* ショップや図鑑用のサムネイル */
function drawThumb(canvas, id, morph, opts = {}) {
  const S = SP[id];
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const aspect = id === 'manticoceras' ? 1.2 : id === 'phacops' ? 2.4 : id === 'jaekelopterus' ? 3 : 2.6;
  const tailOff = { phacops: 0, manticoceras: 0.04, jaekelopterus: 0 }[id] ?? 0.12;
  const L = Math.min(w * (0.9 - tailOff), h * 0.8 * aspect);
  const c = morphColors(S.colors, morph || 'normal', opts.t || 0);
  const anim = { t: 1, ph: 1.2, sw: 0.6, mv: 0, blink: 0, eyeK: 1, mouth: 0, land: false, walkPh: 0, roll: 0 };
  ctx.save(); ctx.translate(w / 2 + L * tailOff, h / 2 + (id === 'phacops' ? -L * 0.02 : 0));
  if (opts.silhouette) {
    drawSpecies(ctx, id, c, anim, L);
    ctx.globalCompositeOperation = 'source-in';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = opts.silhouette; ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    drawSpecies(ctx, id, c, anim, L);
  }
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}

/* ---------- かざり（地面の高さ gy の上に描く） ---------- */
const DECOR_ART = {
  rock(ctx, x, gy) {
    const stones = [[-28, 0, 38, 26, '#6f7a78'], [16, 4, 30, 20, '#5d6a69'], [-4, 8, 22, 14, '#7f8987']];
    for (const [dx, dy, rx, ry, col] of stones) {
      ctx.beginPath(); ctx.ellipse(x + dx, gy - ry * 0.7 + dy, rx, ry, 0, Math.PI, TAU); ctx.closePath();
      const g = ctx.createLinearGradient(0, gy - ry * 1.7, 0, gy); g.addColorStop(0, shadeHex(col, 0.2)); g.addColorStop(1, shadeHex(col, -0.3));
      ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + dx - rx * 0.2, gy - ry * 1.55 + dy, rx * 0.6, ry * 0.25, 0, Math.PI, TAU); ctx.fillStyle = 'rgba(110,170,90,.75)'; ctx.fill();
    }
  },
  brachio(ctx, x, gy) {
    const shells = [[-30, 0, 1], [6, -2, 0.8], [34, 2, 0.65], [-8, 3, 0.55]];
    for (const [dx, dy, s] of shells) {
      const cx = x + dx, cy = gy - 6 * s + dy, r = 14 * s;
      ctx.beginPath(); ctx.moveTo(cx - r * 1.3, cy + r * 0.35); ctx.quadraticCurveTo(cx, cy - r * 1.3, cx + r * 1.3, cy + r * 0.35); ctx.quadraticCurveTo(cx, cy + r * 0.6, cx - r * 1.3, cy + r * 0.35);
      ctx.fillStyle = '#d9cbb0'; ctx.fill(); ctx.strokeStyle = '#8b7a5f'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.strokeStyle = 'rgba(120,100,70,.6)'; ctx.lineWidth = 1;
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.55); ctx.lineTo(cx + i * r * 0.38, cy + r * 0.4); ctx.stroke(); }
    }
  },
  rugose(ctx, x, gy, t) {
    const horns = [[-22, 46, -0.35, '#c98f6b'], [4, 62, 0.1, '#b97c5c'], [26, 40, 0.4, '#d39a76']];
    for (const [dx, h, lean, col] of horns) {
      const bx = x + dx, by = gy + 2;
      const tx = bx + Math.sin(lean) * h, ty = by - h;
      ctx.beginPath(); ctx.moveTo(bx - 3, by); ctx.quadraticCurveTo(bx - 14 + lean * 10, by - h * 0.5, tx - 14, ty); ctx.lineTo(tx + 14, ty); ctx.quadraticCurveTo(bx + 12 + lean * 10, by - h * 0.5, bx + 3, by); ctx.closePath();
      const g = ctx.createLinearGradient(bx - 14, 0, bx + 14, 0); g.addColorStop(0, shadeHex(col, -0.25)); g.addColorStop(0.5, shadeHex(col, 0.15)); g.addColorStop(1, shadeHex(col, -0.2));
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = shadeHex(col, -0.45); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.strokeStyle = 'rgba(90,50,30,.35)';
      for (let i = 1; i < 6; i++) { const k = i / 6, yy = by - h * k, w = 4 + 10 * k; ctx.beginPath(); ctx.moveTo(bx + Math.sin(lean) * h * k - w, yy); ctx.lineTo(bx + Math.sin(lean) * h * k + w, yy); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(tx, ty, 14, 5, 0, 0, TAU); ctx.fillStyle = shadeHex(col, -0.35); ctx.fill();
      ctx.strokeStyle = shadeHex(col, 0.3); ctx.lineWidth = 0.8;
      for (let i = 0; i < 10; i++) { const an = i / 10 * TAU; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + Math.cos(an) * 13, ty + Math.sin(an) * 4.5); ctx.stroke(); }
      // ポリプ
      for (let i = 0; i < 8; i++) { const an = i / 8 * TAU, sway = Math.sin(t * 1.5 + i + dx) * 2; ctx.beginPath(); ctx.moveTo(tx + Math.cos(an) * 8, ty); ctx.lineTo(tx + Math.cos(an) * 14 + sway, ty - 7); ctx.strokeStyle = 'rgba(255,200,180,.7)'; ctx.lineWidth = 1.4; ctx.stroke(); }
    }
  },
  favosites(ctx, x, gy) {
    const w = 62, h = 40;
    ctx.beginPath(); ctx.moveTo(x - w, gy + 2); ctx.quadraticCurveTo(x - w, gy - h, x, gy - h); ctx.quadraticCurveTo(x + w, gy - h, x + w, gy + 2); ctx.closePath();
    const g = ctx.createLinearGradient(0, gy - h, 0, gy); g.addColorStop(0, '#e3c9a0'); g.addColorStop(1, '#a88a62');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#7a6143'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(110,80,50,.55)'; ctx.lineWidth = 1;
    const r = 6.5;
    for (let row = 0; row < 8; row++) for (let col = -6; col <= 6; col++) {
      const cx = x + col * r * 1.75 + (row % 2) * r * 0.87, cy = gy - h + 4 + row * r * 1.5;
      ctx.beginPath(); for (let k = 0; k < 6; k++) { const an = k / 6 * TAU + Math.PI / 6; k ? ctx.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r) : ctx.moveTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); }
      ctx.closePath(); ctx.stroke();
    }
    ctx.restore();
  },
  crinoid(ctx, x, gy, t) {
    const stalks = [[-26, 150, 0], [6, 190, 1.7], [34, 130, 3.1]];
    for (const [dx, h, ph] of stalks) {
      const sway = Math.sin(t * 0.7 + ph) * 12;
      const bx = x + dx, by = gy + 2, tx = bx + sway, ty = by - h;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + sway * 0.2, by - h * 0.5, tx, ty);
      ctx.strokeStyle = '#7d5a6e'; ctx.lineWidth = 6; ctx.stroke();
      ctx.strokeStyle = '#c9a0b4'; ctx.lineWidth = 3.4; ctx.stroke();
      ctx.strokeStyle = 'rgba(90,50,70,.6)'; ctx.lineWidth = 1;
      for (let i = 1; i < 18; i++) { const k = i / 18, mx = bx + (sway * 0.2) * 2 * k * (1 - k) + sway * k * k, my = by - h * k; ctx.beginPath(); ctx.moveTo(mx - 3, my); ctx.lineTo(mx + 3, my); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(tx, ty, 8, 10, 0, 0, TAU); ctx.fillStyle = '#b98aa2'; ctx.fill(); ctx.strokeStyle = '#7d5a6e'; ctx.lineWidth = 1.5; ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const an = -Math.PI / 2 + (i - 2.5) * 0.42 + Math.sin(t * 1.1 + i + ph) * 0.08;
        const ex = tx + Math.cos(an) * 40, ey = ty + Math.sin(an) * 40 - 6;
        ctx.beginPath(); ctx.moveTo(tx, ty - 6); ctx.quadraticCurveTo((tx + ex) / 2 + Math.cos(an + 1.5) * 6, (ty + ey) / 2, ex, ey);
        ctx.strokeStyle = '#d7aec3'; ctx.lineWidth = 2.6; ctx.stroke();
        ctx.strokeStyle = 'rgba(215,174,195,.7)'; ctx.lineWidth = 1;
        for (let k = 1; k < 7; k++) { const q = k / 7, px = tx + (ex - tx) * q, py = ty - 6 + (ey - ty + 6) * q; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(an + 1.2) * 6, py + Math.sin(an + 1.2) * 6); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(an - 1.2) * 6, py + Math.sin(an - 1.2) * 6); ctx.stroke(); }
      }
    }
  },
  stroma(ctx, x, gy) {
    const w = 95, h = 120;
    const path = () => { ctx.beginPath(); ctx.moveTo(x - w, gy + 3); ctx.bezierCurveTo(x - w * 0.95, gy - h * 0.8, x - w * 0.3, gy - h * 1.05, x + w * 0.1, gy - h * 0.92); ctx.bezierCurveTo(x + w * 0.7, gy - h * 0.8, x + w, gy - h * 0.4, x + w, gy + 3); ctx.closePath(); };
    path(); const g = ctx.createLinearGradient(0, gy - h, 0, gy); g.addColorStop(0, '#cbb391'); g.addColorStop(1, '#8a7356');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#6c5840'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.save(); path(); ctx.clip(); ctx.strokeStyle = 'rgba(100,78,52,.45)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 14; i++) { const yy = gy - i * 9; ctx.beginPath(); for (let k = 0; k <= 20; k++) { const xx = x - w + k * w / 10; const y2 = yy + Math.sin(k * 1.3 + i) * 3; k ? ctx.lineTo(xx, y2) : ctx.moveTo(xx, y2); } ctx.stroke(); }
    ctx.fillStyle = 'rgba(80,60,40,.35)'; const rnd = seeded(5);
    for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(x - w + rnd() * w * 2, gy - rnd() * h, 1.6, 0, TAU); ctx.fill(); }
    ctx.restore();
  },
  archaeo(ctx, x, gy) {
    ctx.save(); ctx.translate(x, gy - 10); ctx.rotate(-0.08);
    ctx.beginPath(); ctx.moveTo(-110, -12); ctx.quadraticCurveTo(0, -22, 110, -10); ctx.lineTo(112, 12); ctx.quadraticCurveTo(0, 18, -112, 12); ctx.closePath();
    const g = ctx.createLinearGradient(0, -20, 0, 16); g.addColorStop(0, '#7b5b3e'); g.addColorStop(1, '#4a3424');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#33241a'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(40,25,15,.5)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-100 + i * 10, -8 + i); ctx.quadraticCurveTo(0, -12 + i * 4, 100, -6 + i * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(112, 1, 6, 11, 0, 0, TAU); ctx.fillStyle = '#a07a52'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#5a412c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-40, -16); ctx.quadraticCurveTo(-50, -50, -30, -70); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(30, -15); ctx.quadraticCurveTo(45, -40, 70, -48); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-30, -74, 12, 6, -0.6, 0, TAU); ctx.fillStyle = 'rgba(120,160,80,.8)'; ctx.fill();
    ctx.restore();
  },
};

/* 岸辺の植物（初期の陸上植物） */
function drawShorePlants(ctx, x0, x1, gy, t) {
  const rnd = seeded(77);
  for (let i = 0; i < 9; i++) {
    const x = x0 + rnd() * (x1 - x0), y = gy(x), h = 18 + rnd() * 26;
    ctx.strokeStyle = '#5f8d3e'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    const branch = (bx, by, len, ang, depth) => {
      const sway = Math.sin(t * 0.8 + bx * 0.05) * 0.05;
      const ex = bx + Math.cos(ang + sway) * len, ey = by + Math.sin(ang + sway) * len;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
      if (depth > 0) { branch(ex, ey, len * 0.7, ang - 0.4, depth - 1); branch(ex, ey, len * 0.7, ang + 0.4, depth - 1); }
      else { ctx.beginPath(); ctx.ellipse(ex, ey, 2.4, 3.4, ang, 0, TAU); ctx.fillStyle = '#c9a23d'; ctx.fill(); }
    };
    branch(x, y, h * 0.5, -Math.PI / 2, 2);
  }
  // アーケオプテリスの若木
  const tx = x1 - (x1 - x0) * 0.25, ty = gy(tx);
  ctx.strokeStyle = '#5a412c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + 2, ty - 70); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const yy = ty - 30 - i * 10, len = 34 - i * 5, sway = Math.sin(t * 0.6 + i) * 2;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(tx + 2, yy); ctx.quadraticCurveTo(tx + s * len * 0.6, yy - 6, tx + s * len + sway, yy + 4);
      ctx.strokeStyle = '#4f7a35'; ctx.lineWidth = 7 - i; ctx.stroke();
    }
  }
}
