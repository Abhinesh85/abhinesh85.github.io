/* PrAjo Create — Layer Editor
   A layered canvas for finishing designs: a layers panel (show, hide, lock, reorder), drag handles to move,
   resize and rotate, full undo and redo, an in-browser AI background cutout with a touch-up brush, and custom
   backgrounds (solid colour, gradient, PrAjo patterns, PrAjo designs, your own photo, blur).
   Loads after graphicforge.js and registers itself with GraphicForge.addTool. No build step. */
(function () {
"use strict";
if (!window.GraphicForge || !GraphicForge.addTool) return;

/* The AI cutout loads on first use only. Transformers.js runs the model in the browser (WebGPU when the
   device has it, otherwise WebAssembly), so photos never leave the device and there's no per-image fee.
   ormbg is an Apache-2.0 licensed IS-Net model, so it's fine for commercial work. The model (44–88 MB)
   is cached by the browser after the first download. */
const CUTOUT_LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js";
const CUTOUT_MODEL = "onnx-community/ormbg-ONNX";

const PRESETS = [
  ["3000x3000", "Square · 10 × 10 in"],
  ["2400x3000", "Poster · 8 × 10 in"],
  ["2790x2460", "Tumbler wrap · 9.3 × 8.2 in"],
  ["1200x1200", "Coaster · 4 × 4 in"],
  ["900x900", "Sticker · 3 × 3 in"],
  ["537x591", "Apple keychain · 1.79 × 1.97 in"],
  ["custom", "Custom size…"],
];
const PATTERNS = [["dots", "Polka dots"], ["stripes", "Stripes"], ["checker", "Checker"], ["stars", "Stars"], ["hearts", "Hearts"], ["confetti", "Confetti"], ["chevron", "Chevron"], ["plaid", "Plaid"], ["sparkle", "Sparkles"]];
const MAX_HISTORY = 80;

GraphicForge.addTool(function LayerEditor(api, ctx) {
  const { el, mk, buildForm, readImg, toBlob, withDpi, slug, poolList, fonts } = ctx.util;
  const FONTS = fonts();
  let uid = 1;
  const D = { w: 3000, h: 3000, preset: "3000x3000", bg: { type: "none", color: "#f5ecdc", c1: "#0a1220", c2: "#d9ab4f", angle: 135, radial: false, pattern: "dots", pInk: "#d9ab4f", pBase: "#0a1220", pSize: 120, design: "", photo: null, blur: 0, dim: 0 }, layers: [] };
  let sel = null;                       // selected layer id
  let tool = "move";                    // move | restore | erase
  const B = { size: 60, soft: 50 };     // touch-up brush (screen px, softness %)
  const hist = { past: [], future: [] };
  let view = { s: 1 }, drag = null, hover = null, dirty = false, commitT = 0, shownNow = false;

  /* ───────── layers ───────── */
  const byId = id => D.layers.find(l => l.id === id);
  const cur = () => byId(sel);
  function newImage(img, name) {
    const c = mk(img.naturalWidth || img.width, img.naturalHeight || img.height); c.getContext("2d").drawImage(img, 0, 0);
    const k = Math.min(1, (D.w * .8) / c.width, (D.h * .8) / c.height);
    return { id: uid++, type: "image", name: name || "Image", visible: true, locked: false, x: D.w / 2, y: D.h / 2, rot: 0, s: k, flip: false, opacity: 100,
      src: c, mask: null, ai: null, clean: 20, behind: "cut", bblur: 24 };
  }
  function newText(text) {
    return { id: uid++, type: "text", name: "Text", visible: true, locked: false, x: D.w / 2, y: D.h / 2, rot: 0, s: 1, flip: false, opacity: 100,
      text: text || "Your text", font: FONTS.includes("PrAjo Bubble") ? "PrAjo Bubble" : FONTS[0], size: Math.round(D.h / 8), weight: "700", color: "#d9ab4f", stroke: 0, strokeC: "#0a1220", spacing: 0, shadow: false };
  }
  function addLayer(L, select = true) { D.layers.push(L); if (select) sel = L.id; commit(); refresh(); }

  /* ───────── history (snapshots; pixel data is copy-on-write, so snapshots share canvases safely) ───────── */
  const snap = () => ({ w: D.w, h: D.h, preset: D.preset, bg: { ...D.bg }, layers: D.layers.map(l => ({ ...l })), sel, uid });
  function restore(st) { D.w = st.w; D.h = st.h; D.preset = st.preset; D.bg = { ...st.bg }; D.layers = st.layers.map(l => ({ ...l })); sel = st.sel; uid = Math.max(uid, st.uid); refresh(); }
  function commit() {
    clearTimeout(commitT); const st = snap(), last = hist.past[hist.past.length - 1];
    if (last && JSON.stringify(sig(last)) === JSON.stringify(sig(st))) return;
    hist.past.push(st); if (hist.past.length > MAX_HISTORY) hist.past.shift(); hist.future = []; dirty = false; updUndo();
  }
  const later = () => { dirty = true; clearTimeout(commitT); commitT = setTimeout(commit, 450); };
  // a comparable signature: canvases by identity number, everything else by value
  let gid = 1; const cid = c => c ? (c._gid || (c._gid = gid++)) : 0;
  const sig = st => ({ ...st, sel: 0, bg: { ...st.bg, photo: cid(st.bg.photo) }, layers: st.layers.map(l => ({ ...l, src: cid(l.src), mask: cid(l.mask), ai: cid(l.ai) })) });
  function undo() { if (dirty) commit(); if (hist.past.length < 2) return; hist.future.push(hist.past.pop()); restore(hist.past[hist.past.length - 1]); updUndo(); api.status("Undo"); }
  function redo() { const st = hist.future.pop(); if (!st) return; hist.past.push(st); restore(st); updUndo(); api.status("Redo"); }

  /* ───────── rendering ───────── */
  const cache = new Map();   // layer id → { key, canvas } for cut-out images
  function imageOf(L) {
    if (!L.mask && L.behind !== "blur") return L.src;
    const key = [cid(L.src), cid(L.mask), L.behind, L.bblur].join("|"), hit = cache.get(L.id);
    if (hit && hit.key === key) return hit.c;
    const c = mk(L.src.width, L.src.height), x = c.getContext("2d");
    if (L.mask && L.behind === "blur") { x.filter = `blur(${L.bblur}px)`; x.drawImage(L.src, 0, 0); x.filter = "none"; }
    const t = mk(L.src.width, L.src.height), tx = t.getContext("2d"); tx.drawImage(L.src, 0, 0);
    if (L.mask) { tx.globalCompositeOperation = "destination-in"; tx.drawImage(L.mask, 0, 0); }
    x.drawImage(t, 0, 0); cache.set(L.id, { key, c }); return c;
  }
  const mctx = mk(4, 4).getContext("2d");
  function textBox(L) {
    mctx.font = `${L.weight} ${L.size}px "${L.font}",sans-serif`; try { mctx.letterSpacing = `${L.spacing}px`; } catch (e) { }
    const lines = String(L.text || " ").split("\n"), lh = L.size * 1.15;
    const w = Math.max(...lines.map(t => mctx.measureText(t).width), L.size * .3) + L.stroke * 2 + L.size * .1, h = lines.length * lh + L.stroke * 2;
    return { w, h, lines, lh };
  }
  const sizeOf = L => L.type === "image" ? { w: L.src.width, h: L.src.height } : textBox(L);
  function drawText(x, L) {
    const b = textBox(L); x.font = `${L.weight} ${L.size}px "${L.font}",sans-serif`; try { x.letterSpacing = `${L.spacing}px`; } catch (e) { }
    x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; const y0 = -(b.lines.length - 1) * b.lh / 2;
    if (L.shadow) { x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = L.size * .12; x.shadowOffsetY = L.size * .05; }
    b.lines.forEach((t, i) => { if (L.stroke > 0) { x.lineWidth = L.stroke * 2; x.strokeStyle = L.strokeC; x.strokeText(t, 0, y0 + i * b.lh); } });
    if (L.stroke > 0) { x.shadowColor = "transparent"; }
    x.fillStyle = L.color; b.lines.forEach((t, i) => x.fillText(t, 0, y0 + i * b.lh));
  }
  function drawLayer(x, L) {
    x.save(); x.globalAlpha = L.opacity / 100; x.translate(L.x, L.y); x.rotate(L.rot * Math.PI / 180); x.scale(L.s * (L.flip ? -1 : 1), L.s);
    if (L.type === "image") { const im = imageOf(L); x.imageSmoothingQuality = "high"; x.drawImage(im, -im.width / 2, -im.height / 2); } else drawText(x, L);
    x.restore();
  }
  const patCache = new Map();
  function patternTile(id, base, ink, size) {
    const key = [id, base, ink, size].join("|"); if (patCache.has(key)) return patCache.get(key);
    const S = Math.max(12, Math.round(size)), c = mk(S, S), x = c.getContext("2d"); x.fillStyle = base; x.fillRect(0, 0, S, S); x.fillStyle = ink; x.strokeStyle = ink;
    const star = (cx, cy, r, n = 5, k = .45) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * k : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
    const heart = (cx, cy, r) => { x.beginPath(); x.moveTo(cx, cy + r * .9); x.bezierCurveTo(cx - r * 1.6, cy - r * .1, cx - r * .6, cy - r * 1.2, cx, cy - r * .35); x.bezierCurveTo(cx + r * .6, cy - r * 1.2, cx + r * 1.6, cy - r * .1, cx, cy + r * .9); x.fill(); };
    if (id === "dots") { [[.25, .25], [.75, .75]].forEach(([a, b]) => { x.beginPath(); x.arc(a * S, b * S, S * .12, 0, 7); x.fill(); }); }
    else if (id === "stripes") { x.lineWidth = S * .18; x.lineCap = "square"; for (let c = -S; c <= 2 * S; c += S / 2) { x.beginPath(); x.moveTo(c, 0); x.lineTo(c - S, S); x.stroke(); } }
    else if (id === "checker") { x.fillRect(0, 0, S / 2, S / 2); x.fillRect(S / 2, S / 2, S / 2, S / 2); }
    else if (id === "stars") { star(S * .27, S * .27, S * .16); star(S * .77, S * .77, S * .1); }
    else if (id === "hearts") { heart(S * .27, S * .3, S * .14); heart(S * .77, S * .8, S * .1); }
    else if (id === "confetti") { let r = 7; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 9; i++) { x.save(); x.globalAlpha = .55 + rnd() * .45; x.translate(rnd() * S, rnd() * S); x.rotate(rnd() * 6.3); x.fillRect(-S * .05, -S * .02, S * .1, S * .04); x.restore(); } }
    else if (id === "chevron") { x.lineWidth = S * .12; x.lineJoin = "miter"; [.3, .8].forEach(v => { x.beginPath(); x.moveTo(0, v * S); x.lineTo(S / 2, v * S - S * .25); x.lineTo(S, v * S); x.stroke(); }); }
    else if (id === "plaid") { x.globalAlpha = .45; x.fillRect(0, S * .35, S, S * .3); x.fillRect(S * .35, 0, S * .3, S); x.globalAlpha = .8; x.fillRect(0, S * .48, S, S * .04); x.fillRect(S * .48, 0, S * .04, S); }
    else if (id === "sparkle") { star(S * .3, S * .3, S * .18, 4, .22); star(S * .78, S * .72, S * .1, 4, .22); x.beginPath(); x.arc(S * .8, S * .2, S * .03, 0, 7); x.fill(); }
    patCache.set(key, c); if (patCache.size > 30) patCache.delete(patCache.keys().next().value); return c;
  }
  const designImgs = {};
  function designImg(id) {
    if (designImgs[id]) return designImgs[id].ok ? designImgs[id].im : null;
    const e = poolList().find(p => p.id === id); if (!e) return null;
    const im = new Image(); designImgs[id] = { im, ok: false }; im.onload = () => { designImgs[id].ok = true; render(); }; im.src = e.src; return null;
  }
  function coverDraw(x, im, W, H) { const k = Math.max(W / im.width, H / im.height), w = im.width * k, h = im.height * k; x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); }
  function drawBg(x, W, H) {
    const b = D.bg; if (b.type === "none") return;
    x.save();
    if (b.type === "color") { x.fillStyle = b.color; x.fillRect(0, 0, W, H); }
    else if (b.type === "gradient") {
      let g; if (b.radial) g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2);
      else { const a = b.angle * Math.PI / 180, r = (Math.abs(W * Math.cos(a)) + Math.abs(H * Math.sin(a))) / 2; g = x.createLinearGradient(W / 2 - Math.cos(a) * r, H / 2 - Math.sin(a) * r, W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); }
      g.addColorStop(0, b.c1); g.addColorStop(1, b.c2); x.fillStyle = g; x.fillRect(0, 0, W, H);
    } else if (b.type === "pattern") { x.fillStyle = x.createPattern(patternTile(b.pattern, b.pBase, b.pInk, b.pSize), "repeat"); x.fillRect(0, 0, W, H); }
    else if (b.type === "design" || b.type === "photo") {
      const im = b.type === "photo" ? b.photo : designImg(b.design);
      if (im) { if (b.blur > 0) { x.filter = `blur(${b.blur * Math.max(W, H) / 1000}px)`; const p = b.blur * Math.max(W, H) / 400; x.translate(-p, -p); coverDraw(x, im, W + p * 2, H + p * 2); x.filter = "none"; } else coverDraw(x, im, W, H); }
      if (b.dim > 0) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = `rgba(0,0,0,${b.dim / 100})`; x.fillRect(0, 0, W, H); }
    }
    x.restore();
  }
  function compose(x, W, H) { drawBg(x, W, H); D.layers.forEach(L => { if (L.visible) drawLayer(x, L); }); }

  /* ───────── stage ───────── */
  const cv = el("canvas"), wrap = el("div", { className: "lwrap" }, cv), stage = el("div", { className: "stage lstage" }, wrap);
  const cursorEl = el("div", { className: "lbrush" }); wrap.append(cursorEl);
  function fit() {
    const r = stage.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return;
    const k = Math.min((r.width - 28) / D.w, (r.height - 28) / D.h), w = Math.max(40, Math.floor(D.w * k)), h = Math.max(40, Math.floor(D.h * k));
    wrap.style.width = w + "px"; wrap.style.height = h + "px"; const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    view.s = w / D.w; view.dpr = dpr;
  }
  if (window.ResizeObserver) new ResizeObserver(() => { if (shownNow) { fit(); render(); } }).observe(stage);
  function corners(L) {
    const { w, h } = sizeOf(L), c = Math.cos(L.rot * Math.PI / 180), s = Math.sin(L.rot * Math.PI / 180), hw = w * L.s / 2, hh = h * L.s / 2;
    return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([a, b]) => [L.x + a * c - b * s, L.y + a * s + b * c]);
  }
  const HANDLE = 7, ROT_GAP = 30;
  function rotHandle(L) { const p = corners(L), mx = (p[0][0] + p[1][0]) / 2, my = (p[0][1] + p[1][1]) / 2, a = (L.rot - 90) * Math.PI / 180, g = ROT_GAP / view.s; return [mx + Math.cos(a) * g, my + Math.sin(a) * g]; }
  function render() {
    if (!shownNow) return; fit();
    const x = cv.getContext("2d"), k = view.s * view.dpr; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    x.setTransform(k, 0, 0, k, 0, 0); compose(x, D.w, D.h);
    const L = cur(); if (!L || !L.visible) return;
    const p = corners(L), u = 1 / view.s; x.lineWidth = 1.5 * u; x.strokeStyle = L.locked ? "#9aa1ad" : "#d9ab4f"; x.setLineDash(L.locked ? [5 * u, 4 * u] : []);
    x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.stroke(); x.setLineDash([]);
    if (L.locked || tool !== "move") return;
    const r = rotHandle(L), mt = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2];
    x.beginPath(); x.moveTo(mt[0], mt[1]); x.lineTo(r[0], r[1]); x.stroke();
    [...p, r].forEach((q, i) => { x.beginPath(); x.arc(q[0], q[1], HANDLE * u, 0, 7); x.fillStyle = i === 4 ? "#d9ab4f" : "#fff"; x.fill(); x.stroke(); });
  }
  const toDoc = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / view.s, (e.clientY - r.top) / view.s]; };
  function toLocal(L, p) { const a = -L.rot * Math.PI / 180, dx = p[0] - L.x, dy = p[1] - L.y; let lx = (dx * Math.cos(a) - dy * Math.sin(a)) / L.s, ly = (dx * Math.sin(a) + dy * Math.cos(a)) / L.s; if (L.flip) lx = -lx; return [lx, ly]; }
  function hit(p) {
    for (let i = D.layers.length - 1; i >= 0; i--) {
      const L = D.layers[i]; if (!L.visible || L.locked) continue; const { w, h } = sizeOf(L), [lx, ly] = toLocal(L, p);
      if (Math.abs(lx) > w / 2 || Math.abs(ly) > h / 2) continue;
      if (L.type === "image") { const im = imageOf(L), px = Math.floor(lx + w / 2), py = Math.floor(ly + h / 2); try { const a = im.getContext ? im.getContext("2d", { willReadFrequently: false }).getImageData(px, py, 1, 1).data[3] : 255; if (a < 12) continue; } catch (e) { } }
      return L;
    }
    return null;
  }
  const near = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= r;
  cv.addEventListener("pointerdown", e => {
    if (e.button !== 0) return; const p = toDoc(e), L = cur(); cv.setPointerCapture(e.pointerId);
    if (tool !== "move") {
      if (!L || L.type !== "image") return api.status("Pick a photo layer to touch up.");
      if (L.locked) return api.status("That layer is locked.");
      if (!L.mask) { L.mask = mk(L.src.width, L.src.height); const mx = L.mask.getContext("2d"); mx.fillStyle = "#fff"; mx.fillRect(0, 0, L.mask.width, L.mask.height); }
      else { const c = mk(L.mask.width, L.mask.height); c.getContext("2d").drawImage(L.mask, 0, 0); L.mask = c; }   // copy-on-write keeps undo intact
      drag = { mode: "brush", L, last: toLocal(L, p) }; paint(L, drag.last, drag.last); render(); return;
    }
    if (L && !L.locked && L.visible) {
      const r = HANDLE * 1.8 / view.s;
      if (near(p, rotHandle(L), r)) { drag = { mode: "rot", L, a0: Math.atan2(p[1] - L.y, p[0] - L.x), r0: L.rot }; return; }
      const cs = corners(L); for (let i = 0; i < 4; i++) if (near(p, cs[i], r)) { drag = { mode: "scale", L, d0: Math.hypot(p[0] - L.x, p[1] - L.y), s0: L.s }; return; }
    }
    const H = hit(p);
    if (H) { if (sel !== H.id) { sel = H.id; refresh(); } drag = { mode: "move", L: H, p0: p, x0: H.x, y0: H.y }; }
    else if (sel !== null) { sel = null; refresh(); }
  });
  cv.addEventListener("pointermove", e => {
    const p = toDoc(e);
    if (tool !== "move") { const r = wrap.getBoundingClientRect(); cursorEl.style.display = "block"; cursorEl.style.width = cursorEl.style.height = B.size + "px"; cursorEl.style.left = (e.clientX - r.left - B.size / 2) + "px"; cursorEl.style.top = (e.clientY - r.top - B.size / 2) + "px"; cursorEl.className = "lbrush " + tool; }
    if (!drag) { if (tool === "move") { const L = cur(); let c = "default"; if (L && !L.locked && L.visible) { const r = HANDLE * 1.8 / view.s; if (near(p, rotHandle(L), r)) c = "grab"; else if (corners(L).some(q => near(p, q, r))) c = "nwse-resize"; } if (c === "default" && hit(p)) c = "move"; cv.style.cursor = c; } return; }
    const L = drag.L;
    if (drag.mode === "move") { L.x = drag.x0 + p[0] - drag.p0[0]; L.y = drag.y0 + p[1] - drag.p0[1]; }
    else if (drag.mode === "scale") { L.s = Math.max(.01, drag.s0 * Math.hypot(p[0] - L.x, p[1] - L.y) / Math.max(1, drag.d0)); }
    else if (drag.mode === "rot") { let r = drag.r0 + (Math.atan2(p[1] - L.y, p[0] - L.x) - drag.a0) * 180 / Math.PI; if (e.shiftKey) r = Math.round(r / 15) * 15; L.rot = ((r % 360) + 540) % 360 - 180; }
    else if (drag.mode === "brush") { const q = toLocal(L, p); paint(L, drag.last, q); drag.last = q; }
    drag.moved = true; render();
  });
  const endDrag = () => { if (!drag) return; const d = drag; drag = null; if (d.moved || d.mode === "brush") { if (d.mode === "brush") cache.delete(d.L.id); commit(); refresh(); } };
  cv.addEventListener("pointerup", endDrag); cv.addEventListener("pointercancel", endDrag);
  cv.addEventListener("pointerleave", () => { cursorEl.style.display = "none"; });
  function paint(L, a, b) {
    const x = L.mask.getContext("2d"), w = L.src.width, h = L.src.height, r = B.size / 2 / (view.s * L.s), soft = B.soft / 100;
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(1, r * .25)));
    x.save(); x.globalCompositeOperation = tool === "erase" ? "destination-out" : "source-over";
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, cx = a[0] + (b[0] - a[0]) * t + w / 2, cy = a[1] + (b[1] - a[1]) * t + h / 2, g = x.createRadialGradient(cx, cy, r * (1 - soft) * .98, cx, cy, r);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    }
    x.restore(); cache.delete(L.id);
  }

  /* ───────── keyboard ───────── */
  document.addEventListener("keydown", e => {
    if (!shownNow) return; const t = e.composedPath()[0], mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
    const typing = t && (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && /^(text|number|search|email|url)$/.test(t.type)));   // keep the browser's own text undo there
    if (typing || (!mod && t && /^(INPUT|SELECT)$/.test(t.tagName))) return;
    if (mod && k === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (mod && k === "y") { e.preventDefault(); redo(); return; }
    if (mod && k === "d" && cur()) { e.preventDefault(); duplicate(); return; }
    const L = cur(); if (!L) return;
    if ((k === "delete" || k === "backspace") && !L.locked) { e.preventDefault(); remove(L); return; }
    const step = e.shiftKey ? 50 : 5, mv = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] }[k];
    if (mv && !L.locked) { e.preventDefault(); L.x += mv[0]; L.y += mv[1]; render(); later(); }
  });

  /* ───────── layers panel ───────── */
  const list = el("div", { className: "llist" });
  function thumb(L) {
    const c = mk(40, 40), x = c.getContext("2d"), { w, h } = sizeOf(L), k = Math.min(36 / w, 36 / h);
    x.translate(20, 20); x.scale(k, k);
    if (L.type === "image") { const im = imageOf(L); x.drawImage(im, -im.width / 2, -im.height / 2); } else drawText(x, { ...L, shadow: false });
    return c;
  }
  let dragRow = null;
  function buildList() {
    list.replaceChildren();
    if (!D.layers.length) { list.append(el("p", { className: "hint", textContent: "No layers yet. Add text, a photo or a PrAjo design below." })); return; }
    [...D.layers].reverse().forEach(L => {
      const idx = D.layers.indexOf(L), btn = (t, title, fn, on) => el("button", { className: "sm ic" + (on ? " on" : ""), textContent: t, title, onclick: ev => { ev.stopPropagation(); fn(); } });
      const row = el("div", { className: "lrow" + (L.id === sel ? " sel" : "") + (L.visible ? "" : " off"), draggable: true, onclick: () => { sel = L.id; refresh(); } },
        thumb(L), el("span", { className: "lname", textContent: L.name, title: L.name }),
        btn(L.visible ? "👁" : "–", L.visible ? "Hide" : "Show", () => { L.visible = !L.visible; commit(); refresh(); }, false),
        btn(L.locked ? "🔒" : "🔓", L.locked ? "Unlock" : "Lock", () => { L.locked = !L.locked; commit(); refresh(); }, L.locked),
        btn("▲", "Bring forward", () => move(L, 1)), btn("▼", "Send backward", () => move(L, -1)));
      row.ondragstart = ev => { dragRow = L.id; ev.dataTransfer.effectAllowed = "move"; try { ev.dataTransfer.setData("text/plain", String(L.id)); } catch (e) { } };
      row.ondragover = ev => { ev.preventDefault(); row.classList.add("drop"); };
      row.ondragleave = () => row.classList.remove("drop");
      row.ondrop = ev => { ev.preventDefault(); row.classList.remove("drop"); const from = D.layers.findIndex(l => l.id === dragRow); if (from < 0 || from === idx) return; const [m] = D.layers.splice(from, 1); D.layers.splice(D.layers.indexOf(L) + (from < idx ? 1 : 0), 0, m); commit(); refresh(); };
      list.append(row);
    });
  }
  function move(L, d) { const i = D.layers.indexOf(L), j = i + d; if (j < 0 || j >= D.layers.length) return; D.layers.splice(i, 1); D.layers.splice(j, 0, L); commit(); refresh(); }
  function remove(L) { D.layers = D.layers.filter(l => l !== L); cache.delete(L.id); sel = null; commit(); refresh(); }
  function duplicate() { const L = cur(); if (!L) return; const c = { ...L, id: uid++, name: L.name + " copy", x: L.x + D.w * .03, y: L.y + D.h * .03, locked: false }; D.layers.splice(D.layers.indexOf(L) + 1, 0, c); sel = c.id; commit(); refresh(); }

  /* ───────── adding ───────── */
  const fileIn = el("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
  fileIn.onchange = async () => { for (const f of fileIn.files) { try { const im = await readImg(f); D.layers.push(newImage(im, f.name.replace(/\.[^.]+$/, "").slice(0, 28))); sel = D.layers[D.layers.length - 1].id; } catch (e) { api.status("Could not read " + f.name); } } fileIn.value = ""; commit(); refresh(); };
  const designGrid = el("div", { className: "gal lgal" });
  function buildDesignGrid() {
    designGrid.replaceChildren(...poolList().map(p => el("button", { title: p.name, onclick: () => addDesign(p) }, el("img", { src: p.thumb, alt: p.name, loading: "lazy", width: 60, height: 60 }))));
  }
  function addDesign(p) { const im = new Image(); im.onload = () => addLayer(newImage(im, p.name)); im.onerror = () => api.status("Could not load " + p.name); im.src = p.src; }
  async function addImageBlob(blob, name) {
    const bm = await createImageBitmap(blob), L = newImage(bm, (name || "Design").slice(0, 28)); if (bm.close) bm.close(); addLayer(L); api.status("Added to the Layer Editor as a new layer.");
  }

  /* ───────── AI cutout ───────── */
  let segP = null, segDev = "";
  function loadSeg() {
    if (segP) return segP;
    segP = (async () => {
      api.status("Loading the cutout tool…");
      const T = await import(CUTOUT_LIB);
      T.env.allowLocalModels = false; T.env.useWasmCache = false;   // load the runtime straight from the CDN (no blob: scripts, so the page CSP stays tight)
      const seen = {}, progress = p => { if (p.status === "progress" && p.total) { seen[p.file] = [p.loaded, p.total]; let a = 0, b = 0; Object.values(seen).forEach(v => { a += v[0]; b += v[1]; }); api.status(`Downloading the cutout model (first time only)… ${Math.round(a / b * 100)}%`); } };
      let gpu = false; try { const ad = navigator.gpu && await navigator.gpu.requestAdapter(); gpu = !!(ad && ad.features && ad.features.has("shader-f16")); } catch (e) { }
      const tries = []; if (gpu) tries.push({ device: "webgpu", dtype: "fp16" }); tries.push({ device: "wasm", dtype: "q8" });   // GPU: 88 MB half-precision model; otherwise the 44 MB 8-bit one
      let err = null;
      for (const o of tries) { try { const seg = await T.pipeline("background-removal", CUTOUT_MODEL, { ...o, progress_callback: progress }); segDev = o.device; return { T, seg, tries: tries.slice(tries.indexOf(o) + 1), progress }; } catch (e) { err = e; } }
      throw err || new Error("no backend");
    })(); segP.catch(() => { segP = null; });
    return segP;
  }
  async function cutout(L) {
    if (!L || L.type !== "image") return;
    const btn = cutBtn; btn.disabled = true;
    try {
      let S = await loadSeg(); api.status("Finding the subject…");
      const k = Math.min(1, 1536 / Math.max(L.src.width, L.src.height)), w = Math.round(L.src.width * k), h = Math.round(L.src.height * k), c = mk(w, h), cx = c.getContext("2d");
      cx.drawImage(L.src, 0, 0, w, h); const id = cx.getImageData(0, 0, w, h), raw = new S.T.RawImage(new Uint8ClampedArray(id.data), w, h, 4);
      let out;
      try { out = await S.seg(raw); }
      catch (e) { if (!S.tries.length) throw e; const o = S.tries[0]; S.seg = await S.T.pipeline("background-removal", CUTOUT_MODEL, { ...o, progress_callback: S.progress }); segDev = o.device; S.tries = S.tries.slice(1); out = await S.seg(raw); }
      const ch = out.channels || 4, a = new Uint8ClampedArray(out.width * out.height * 4);
      for (let i = 0, j = 0; i < out.width * out.height; i++, j += 4) { a[j] = a[j + 1] = a[j + 2] = 255; a[j + 3] = ch === 4 ? out.data[i * 4 + 3] : out.data[i * ch]; }
      const small = mk(out.width, out.height); small.getContext("2d").putImageData(new ImageData(a, out.width, out.height), 0, 0);
      const ai = mk(L.src.width, L.src.height), ax = ai.getContext("2d"); ax.imageSmoothingQuality = "high"; ax.drawImage(small, 0, 0, ai.width, ai.height);
      L.ai = ai; L.mask = levels(ai, L.clean); cache.delete(L.id); commit(); refresh(); api.status(`Background removed (${segDev === "webgpu" ? "GPU" : "CPU"}). Use Restore or Erase to touch up.`);
    } catch (e) { console.warn(e); api.status("The cutout couldn't run here: " + (e && e.message ? e.message.slice(0, 120) : e)); }
    finally { btn.disabled = false; }
  }
  /* edge clean-up: a smoothstep levels curve on the AI matte removes faint haze and firms up the edge */
  function levels(src, clean) {
    const c = mk(src.width, src.height), x = c.getContext("2d"); x.drawImage(src, 0, 0); if (!clean) return c;
    const im = x.getImageData(0, 0, c.width, c.height), d = im.data, lo = clean * .003, hi = Math.max(lo + .05, 1 - clean * .004);
    for (let i = 3; i < d.length; i += 4) { let t = (d[i] / 255 - lo) / (hi - lo); t = t < 0 ? 0 : t > 1 ? 1 : t; d[i] = Math.round(t * t * (3 - 2 * t) * 255); }
    x.putImageData(im, 0, 0); return c;
  }

  /* ───────── properties ───────── */
  const props = el("div"), docBox = el("div"), cutBtn = el("button", { className: "primary", textContent: "✨ Remove background (AI)", onclick: () => cutout(cur()) });
  const toolBtns = {};
  function setTool(t) { tool = t; Object.entries(toolBtns).forEach(([k, b]) => b.classList.toggle("on", k === t)); cursorEl.style.display = "none"; cv.style.cursor = t === "move" ? "default" : "none"; render(); }
  function buildProps() {
    const L = cur(); props.replaceChildren();
    if (!L) { props.append(el("p", { className: "hint", textContent: "Click a layer on the canvas or in the list to edit it. Drag the corner dots to resize and the gold dot to rotate (hold Shift to snap)." })); return; }
    const onCh = k => { if (["behind", "bblur"].includes(k)) cache.delete(L.id); if (k === "clean" && L.ai) { L.mask = levels(L.ai, L.clean); cache.delete(L.id); } if (k === "name") buildList(); render(); later(); if (["text", "font", "size", "weight", "stroke", "strokeC", "color", "spacing"].includes(k)) refreshThumbSoon(); };
    const common = [{ l: "Layer name", t: "text", k: "name" }, { l: "Opacity %", t: "range", k: "opacity", min: 5, max: 100 }, { l: "Rotation °", t: "range", k: "rot", min: -180, max: 180 }, { l: "Flip horizontally", t: "check", k: "flip" }];
    let specs;
    if (L.type === "text") specs = [{ h: "Text" }, { l: "Text (Enter for a new line)", t: "area", k: "text" }, { l: "Font", t: "select", k: "font", o: FONTS }, { l: "Size", t: "range", k: "size", min: 10, max: Math.max(400, Math.round(D.h / 2)) },
      { l: "Weight", t: "select", k: "weight", o: [["400", "Regular"], ["700", "Bold"], ["900", "Black"]] }, { l: "Colour", t: "color", k: "color" }, { l: "Outline width", t: "range", k: "stroke", min: 0, max: 60 }, { l: "Outline colour", t: "color", k: "strokeC" },
      { l: "Letter spacing", t: "range", k: "spacing", min: -20, max: 80 }, { l: "Soft shadow", t: "check", k: "shadow" }, { h: "Layer" }, ...common];
    else specs = [{ h: "Layer" }, ...common, { h: "Background removal" },
      { t: "note", l: L.ai ? "Cut out. Raise clean-up to remove leftover haze; lower it to keep fine hair. Changing it redoes the edges and clears brush touch-ups." : "Runs on this device. The first time it downloads a 44–88 MB model, then it's instant to start." },
      ...(L.ai ? [{ l: "Edge clean-up", t: "range", k: "clean", min: 0, max: 100 }] : []),
      ...(L.mask ? [{ l: "Behind the subject", t: "select", k: "behind", o: [["cut", "Removed (transparent)"], ["blur", "Original, blurred"]] }] : []),
      ...(L.mask && L.behind === "blur" ? [{ l: "Blur amount", t: "range", k: "bblur", min: 2, max: 80 }] : []),
      { t: "btns", b: [["Clear cutout and touch-ups", () => { L.mask = null; L.ai = null; cache.delete(L.id); commit(); refresh(); }]] }];
    const f = el("div"); buildForm(f, L, specs, onCh); props.append(f);
    if (L.type === "image") {
      const sec = [...f.querySelectorAll("details")].pop(); const tb = el("div", { className: "btns" });
      [["move", "Move"], ["restore", "Restore brush"], ["erase", "Erase brush"]].forEach(([k, t]) => { toolBtns[k] = el("button", { className: "sm" + (tool === k ? " on" : ""), textContent: t, onclick: () => setTool(k) }); tb.append(toolBtns[k]); });
      const bf = el("div"); buildForm(bf, B, [{ l: "Brush size (px on screen)", t: "range", k: "size", min: 6, max: 240 }, { l: "Brush softness %", t: "range", k: "soft", min: 0, max: 100 }], () => { });
      sec.insertBefore(el("div", {}, cutBtn), sec.children[1]); sec.append(el("p", { className: "hint", textContent: "Touch up: Restore paints the photo back, Erase removes more. Works with or without the AI cutout." }), tb, bf);
    }
  }
  let thumbT = 0; const refreshThumbSoon = () => { clearTimeout(thumbT); thumbT = setTimeout(buildList, 250); };
  function buildDoc() {
    const bgSpecs = [{ h: "Canvas" }, { l: "Size at 300 DPI", t: "select", k: "preset", o: PRESETS }];
    if (D.preset === "custom") bgSpecs.push({ l: "Width (px)", t: "range", k: "w", min: 300, max: 6000, step: 10 }, { l: "Height (px)", t: "range", k: "h", min: 300, max: 6000, step: 10 });
    bgSpecs.push({ h: "Background" }, { l: "Type", t: "select", k: "type", o: [["none", "Transparent"], ["color", "Solid colour"], ["gradient", "Gradient"], ["pattern", "PrAjo pattern"], ["design", "PrAjo design"], ["photo", "Your photo"]] });
    const b = D.bg, t = b.type, bs = [];
    if (t === "color") bs.push({ l: "Colour", t: "color", k: "color" });
    if (t === "gradient") bs.push({ l: "From", t: "color", k: "c1" }, { l: "To", t: "color", k: "c2" }, { l: "Radial (from the centre)", t: "check", k: "radial" }, ...(b.radial ? [] : [{ l: "Angle °", t: "range", k: "angle", min: 0, max: 360 }]));
    if (t === "pattern") bs.push({ l: "Pattern", t: "select", k: "pattern", o: PATTERNS }, { l: "Base colour", t: "color", k: "pBase" }, { l: "Pattern colour", t: "color", k: "pInk" }, { l: "Tile size (px)", t: "range", k: "pSize", min: 30, max: 600 });
    if (t === "design") bs.push({ l: "Design", t: "select", k: "design", o: [["", "Pick a design…"], ...poolList().map(p => [p.id, p.name])] });
    if (t === "photo") bs.push({ l: "Photo", t: "img", k: "photo", store: b });
    if (t === "design" || t === "photo") bs.push({ l: "Blur", t: "range", k: "blur", min: 0, max: 40 }, { l: "Darken %", t: "range", k: "dim", min: 0, max: 80 });
    const f1 = el("div"), f2 = el("div");
    buildForm(f1, D, bgSpecs.slice(0, D.preset === "custom" ? 4 : 2), k => { if (k === "preset" && D.preset !== "custom") { const [w, h] = D.preset.split("x").map(Number); resize(w, h); } else if (k === "w" || k === "h") resize(D.w, D.h, true); buildDoc(); render(); later(); });
    buildForm(f2, b, [bgSpecs.find(s => s.h === "Background"), bgSpecs.find(s => s.k === "type"), ...bs], k => { if (k === "type" || k === "radial") buildDoc(); render(); later(); });
    docBox.replaceChildren(f1, f2);
  }
  function resize(w, h, keep) { const kx = w / D.w, ky = h / D.h; if (!keep) D.layers.forEach(L => { L.x *= kx; L.y *= ky; L.s *= Math.min(kx, ky); }); else D.layers.forEach(L => { L.x *= kx; L.y *= ky; }); D.w = w; D.h = h; }

  /* ───────── panel + bar ───────── */
  const undoB = el("button", { className: "sm", textContent: "↶ Undo", title: "Undo (⌘Z / Ctrl+Z)", onclick: undo }), redoB = el("button", { className: "sm", textContent: "↷ Redo", title: "Redo (⇧⌘Z / Ctrl+Y)", onclick: redo });
  function updUndo() { undoB.disabled = hist.past.length < 2; redoB.disabled = !hist.future.length; }
  const bar = el("div", { className: "bar" }, undoB, redoB,
    el("button", { className: "sm", textContent: "+ Text", onclick: () => addLayer(newText()) }),
    el("button", { className: "sm", textContent: "+ Photo", onclick: () => fileIn.click() }),
    el("button", { className: "sm", textContent: "Duplicate", title: "⌘D / Ctrl+D", onclick: duplicate }),
    el("button", { className: "sm", textContent: "Delete", onclick: () => { const L = cur(); if (L && !L.locked) remove(L); } }),
    el("span", { className: "sp" }),
    el("button", { className: "primary", textContent: "Export PNG", onclick: () => { const pr = print(); api.emit(pr.blob, pr.base + ".png", { tool: "layers" }); } }), fileIn);
  const panel = el("div", {},
    el("h2", { textContent: "Layers" }), list,
    el("div", { className: "btns" }, el("button", { className: "sm", textContent: "+ Text", onclick: () => addLayer(newText()) }), el("button", { className: "sm", textContent: "+ Photo", onclick: () => fileIn.click() })),
    (() => { const d = el("details"); d.append(el("summary", { textContent: "Add a PrAjo design" }), designGrid); d.ontoggle = () => { if (d.open && !designGrid.children.length) buildDesignGrid(); }; return d; })(),
    el("h2", { textContent: "Selected layer" }), props, docBox);
  function refresh() { buildList(); buildProps(); buildDoc(); updUndo(); render(); }

  /* ───────── export ───────── */
  async function exportBlob(s = 1) { const k = mk(D.w * s, D.h * s), x = k.getContext("2d"); x.scale(s, s); compose(x, D.w, D.h); return withDpi(await toBlob(k), 300); }
  function print() { return { blob: exportBlob(1), base: `layers_${slug(D.layers.length ? D.layers[D.layers.length - 1].name : "design")}_${D.w}x${D.h}` }; }

  commit(); refresh();
  const css = `.lstage{position:relative}.lwrap{position:relative;border-radius:6px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.45);background:conic-gradient(#3a3f4a 25%,#2c3038 0 50%,#3a3f4a 0 75%,#2c3038 0) 0 0/20px 20px}
.lwrap canvas{touch-action:none}.lbrush{position:absolute;display:none;pointer-events:none;border-radius:50%;border:1.5px solid #fff;box-shadow:0 0 0 1px #000a}.lbrush.erase{border-style:dashed}
.llist{display:flex;flex-direction:column;gap:4px;max-height:280px;overflow:auto}.lrow{display:flex;align-items:center;gap:6px;padding:4px;border:1px solid var(--gf-line);border-radius:8px;background:var(--gf-panel2);cursor:pointer}
.lrow canvas{position:static;width:40px;height:40px;border-radius:5px;flex:none;background:conic-gradient(#3a3f4a 25%,#2c3038 0 50%,#3a3f4a 0 75%,#2c3038 0) 0 0/8px 8px}
.lrow.sel{border-color:var(--gf-accent);box-shadow:0 0 0 1px var(--gf-accent) inset}.lrow.off .lname{opacity:.45}.lrow.drop{border-style:dashed;border-color:var(--gf-accent)}
.lname{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}button.ic{padding:2px 6px;min-width:26px}button:disabled{opacity:.45;cursor:default}
.lgal{grid-template-columns:repeat(4,1fr)}.lgal img{width:100%;height:auto;aspect-ratio:1;object-fit:cover}`;
  return { id: "layers", label: "Layer Editor", panel, main: [bar, stage], render, exportBlob, print, css, addImageBlob,
    shown: () => { shownNow = true; requestAnimationFrame(() => { fit(); render(); }); }, hide: () => { shownNow = false; setTool("move"); },
    state: () => ({ w: D.w, h: D.h, bg: { ...D.bg, photo: !!D.bg.photo }, layers: D.layers.map(l => ({ ...l, src: undefined, mask: !!l.mask, ai: !!l.ai })) }), undo, redo };
});
})();
