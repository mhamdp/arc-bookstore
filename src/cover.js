// Deterministic generated book covers (canvas), shared by 2D images and 3D textures.
const PAL = [
  ['#0d1b2e', '#f4b860', '#e9dcc3'], ['#1f3a34', '#e8c07d', '#f2ead8'], ['#3b1f2b', '#f0a58b', '#f6e7d8'],
  ['#14213d', '#fca311', '#e5e5e5'], ['#2b2d42', '#ef8354', '#edf2f4'], ['#33261d', '#d9a441', '#f1e6d0'],
  ['#0b3954', '#bfd7ea', '#ff9f1c'], ['#4a1c40', '#f2b5d4', '#fbeaf2'], ['#233d4d', '#fe7f2d', '#fdf0d5'],
  ['#1b263b', '#a9d6e5', '#f8f1e5'], ['#3d2c2e', '#c9ada7', '#f2e9e4'], ['#12372a', '#fbfada', '#adbc9f'],
]
function h32(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
function rng(seed) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export function palette(book) { return PAL[h32(String(book.cover_image || book.id || book.title)) % PAL.length] }
function wrap(ctx, text, maxW) {
  const words = String(text).split(' '); const lines = []; let cur = ''
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w } else cur = t }
  if (cur) lines.push(cur); return lines
}
export function drawCover(ctx, W, H, book) {
  const seed = h32(String(book.cover_image || book.id || book.title)); const r = rng(seed)
  const [bg, ac, tx] = PAL[seed % PAL.length]; const kind = (seed >> 4) % 6
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, bg); g.addColorStop(1, shade(bg, 28)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  ctx.save(); ctx.globalAlpha = 0.95
  if (kind === 0) { // concentric arcs (ARC motif)
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(W / 2, H * 0.62, W * (0.12 + i * 0.1), Math.PI, 2 * Math.PI); ctx.lineWidth = W * 0.035; ctx.strokeStyle = i % 2 ? tx : ac; ctx.globalAlpha = 0.9 - i * 0.1; ctx.stroke() }
  } else if (kind === 1) { // sun and dunes
    ctx.fillStyle = ac; ctx.beginPath(); ctx.arc(W * (0.3 + r() * 0.4), H * 0.34, W * 0.18, 0, 7); ctx.fill()
    for (let i = 0; i < 4; i++) { ctx.fillStyle = shade(bg, -8 * i + 14); ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H * (0.58 + i * 0.07)); ctx.quadraticCurveTo(W * (0.3 + r() * 0.4), H * (0.45 + i * 0.07), W, H * (0.6 + i * 0.07)); ctx.lineTo(W, H); ctx.fill() }
  } else if (kind === 2) { // circles
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(r() * W, r() * H * 0.7 + H * 0.05, W * (0.06 + r() * 0.16), 0, 7); ctx.fillStyle = i % 3 === 0 ? ac : i % 3 === 1 ? tx : shade(bg, 40); ctx.globalAlpha = 0.55 + r() * 0.4; ctx.fill() }
  } else if (kind === 3) { // stripes
    for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? ac : tx; ctx.globalAlpha = 0.18 + r() * 0.5; ctx.fillRect(0, H * (0.04 + i * 0.075), W, H * 0.03 + r() * H * 0.03) }
  } else if (kind === 4) { // grid of dots
    for (let y = 0; y < 9; y++) for (let x = 0; x < 6; x++) { ctx.beginPath(); ctx.arc(W * (0.12 + x * 0.15), H * (0.07 + y * 0.065), W * 0.022, 0, 7); ctx.fillStyle = (x + y) % 3 ? tx : ac; ctx.globalAlpha = 0.6; ctx.fill() }
  } else { // waves
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(0, H * (0.12 + i * 0.07)); for (let x = 0; x <= W; x += 6) ctx.lineTo(x, H * (0.12 + i * 0.07) + Math.sin(x / W * 6 + i + r() * 2) * H * 0.025); ctx.lineWidth = W * 0.02; ctx.strokeStyle = i % 2 ? ac : tx; ctx.globalAlpha = 0.8; ctx.stroke() }
  }
  ctx.restore()
  // title block
  const pad = W * 0.09; const tb = ctx.createLinearGradient(0, H * 0.58, 0, H); tb.addColorStop(0, 'rgba(0,0,0,0)'); tb.addColorStop(0.45, hexA(bg, 0.88)); tb.addColorStop(1, hexA(bg, 0.97)); ctx.fillStyle = tb; ctx.fillRect(0, H * 0.55, W, H * 0.45)
  ctx.fillStyle = tx; ctx.textBaseline = 'alphabetic'
  let fs = W * 0.098; const fam = '"Fraunces Variable", Georgia, serif'
  ctx.font = `600 ${fs}px ${fam}`; let lines = wrap(ctx, book.title, W - pad * 2)
  while (lines.length > 4 && fs > 12) { fs -= 2; ctx.font = `600 ${fs}px ${fam}`; lines = wrap(ctx, book.title, W - pad * 2) }
  const lh = fs * 1.14; const total = lines.length * lh; let y = H * 0.93 - W * 0.07 - total + lh * 0.85
  lines.slice(0, 4).forEach((l, i) => ctx.fillText(l, pad, y + i * lh))
  ctx.fillStyle = ac; ctx.fillRect(pad, y - lh - W * 0.025, W * 0.14, Math.max(2, W * 0.012))
  ctx.font = `500 ${W * 0.048}px "Plus Jakarta Sans Variable", system-ui, sans-serif`; ctx.fillStyle = hexA(tx, 0.82)
  ctx.fillText(String(book.author).toUpperCase().slice(0, 28), pad, H * 0.955)
  // spine shade
  const sg = ctx.createLinearGradient(0, 0, W * 0.07, 0); sg.addColorStop(0, 'rgba(0,0,0,0.35)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.fillRect(0, 0, W * 0.07, H)
}
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] }
function shade(h, a) { const [r, g, b] = hexRgb(h); const f = (v) => Math.max(0, Math.min(255, v + a)); return `rgb(${f(r)},${f(g)},${f(b)})` }
function hexA(h, a) { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})` }
const cache = new Map()
export function coverURL(book, W = 300) {
  if (book.cover_image && /^https?:/.test(book.cover_image)) return book.cover_image
  const key = (book.cover_image || book.id) + '|' + book.title + '|' + W
  if (cache.has(key)) return cache.get(key)
  const H = Math.round(W * 1.5); const c = document.createElement('canvas'); c.width = W; c.height = H
  drawCover(c.getContext('2d'), W, H, book); const u = c.toDataURL('image/jpeg', 0.88); cache.set(key, u); return u
}
export function fontsReady() { return Promise.all([document.fonts.load('600 40px "Fraunces Variable"'), document.fonts.load('500 20px "Plus Jakarta Sans Variable"')]).catch(() => {}) }
