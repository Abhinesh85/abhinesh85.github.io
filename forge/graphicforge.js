/* GraphicForge — standalone, zero-dependency, offline-first graphics module.
   Two tools: Letter Poster (pop-out masking + Screen/Multiply blends) and
   Infographic Cards (JSON/CSV driven templates, batch ZIP export).
   Mount it anywhere:   GraphicForge.mount(document.getElementById("box"), { onExport(blob,name,meta){} })
   Styles live in a Shadow DOM, so it cannot clash with the host page. No network calls except
   optional Google Fonts (set loadFonts:false to skip). */
(function () {
"use strict";
const FONT_URL = "https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Cinzel:wght@400..900&family=Noto+Sans+Devanagari:wght@400;700&family=Oswald:wght@200..700&family=Playfair+Display:wght@700&family=Montserrat:wght@800;900&family=Poppins:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,500&display=swap";

const SCRIPT_BASE = (document.currentScript && document.currentScript.src || "").replace(/[^/]*$/, "");
const PRAJO = ["Round", "Bubble", "Block", "Condensed", "Drop", "Headline", "Inline", "Kids", "Marker", "Outline", "Pixel", "Serif", "Signature", "Stencil", "Wide"].map(n => "PrAjo " + n);
function registerPrajoFonts(base) {
  if (window.__gfPrajoFonts) return; window.__gfPrajoFonts = 1;
  PRAJO.forEach(n => { try { const f = new FontFace(n, `url(${base}PrAjo-${n.slice(6)}.woff2)`, { weight: "100 900" }); document.fonts.add(f); f.load().catch(() => 0); } catch (e) { } });
}

const CSS = `
:host{display:block;height:100%;min-height:560px;
 --gf-bg:#15171c;--gf-panel:#1e2128;--gf-panel2:#272b34;--gf-line:#3a3f4a;--gf-text:#eceef2;--gf-mute:#9aa1ad;--gf-accent:#d4a63a;--gf-accent-ink:#1b1405}
*{box-sizing:border-box}
.gf{display:flex;flex-direction:column;height:100%;background:var(--gf-bg);color:var(--gf-text);font:13px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.top{display:flex;gap:8px;align-items:center;padding:8px 12px;background:var(--gf-panel);border-bottom:1px solid var(--gf-line);flex-wrap:wrap}
.top b{font-size:14px;margin-right:6px}.sp{flex:1}.st{color:var(--gf-mute);font-size:12px}
.body{flex:1;min-height:0;display:grid;grid-template-columns:340px minmax(0,1fr)}
aside{background:var(--gf-panel);border-right:1px solid var(--gf-line);overflow:auto;padding:10px}
main{display:flex;flex-direction:column;min-width:0;min-height:0}
.bar{display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid var(--gf-line);background:var(--gf-panel);flex-wrap:wrap}
.stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:14px;overflow:hidden;
 background:conic-gradient(#20232b 25%,#1b1e25 0 50%,#20232b 0 75%,#1b1e25 0) 0 0/26px 26px}
.wrap{position:relative;height:100%;max-height:100%;max-width:100%;border-radius:8px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.45);background:#fff}
canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
h2{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--gf-mute);margin:14px 0 6px}h2:first-child{margin-top:0}
label{display:block;font-size:12px;color:var(--gf-mute);margin:8px 0 3px}label.chk{display:flex;align-items:center;gap:6px;color:var(--gf-text);margin:6px 0}
.row{display:flex;gap:8px;align-items:center}.row>*{flex:1;min-width:0}
input[type=text],input[type=number],select,textarea{width:100%;padding:6px 8px;border-radius:7px;border:1px solid var(--gf-line);background:var(--gf-panel2);color:var(--gf-text);font:inherit}
textarea{min-height:62px;resize:vertical}
input[type=range]{width:100%;accent-color:var(--gf-accent)}
input[type=color]{width:42px;height:30px;padding:0;border:1px solid var(--gf-line);border-radius:6px;background:none;flex:none}
.val{flex:none!important;width:44px;text-align:right;color:var(--gf-mute);font-size:12px}
button{font:inherit;padding:6px 11px;border-radius:7px;border:1px solid var(--gf-line);background:var(--gf-panel2);color:var(--gf-text);cursor:pointer}
button:hover{border-color:var(--gf-mute)}
button.on,button.primary{background:var(--gf-accent);color:var(--gf-accent-ink);border-color:transparent;font-weight:650}
button.sm{padding:3px 8px;font-size:12px}
.btns{display:flex;gap:7px;flex-wrap:wrap;margin-top:8px}
.gal{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.gal button{padding:3px;line-height:0;background:var(--gf-panel2)}.gal button:hover{border-color:var(--gf-accent)}
.gal button.on{background:var(--gf-accent);color:var(--gf-accent-ink)}
.gal button img{background:conic-gradient(#3a3f4a 25%,#2c3038 0 50%,#3a3f4a 0 75%,#2c3038 0) 0 0/10px 10px;border-radius:4px}
details{border-top:1px solid var(--gf-line);padding:0 0 6px}details:first-child{border-top:0}summary{cursor:pointer;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--gf-mute);padding:9px 0 4px;list-style:none;user-select:none}summary::-webkit-details-marker{display:none}summary::before{content:"▸ ";color:var(--gf-accent)}details[open]>summary::before{content:"▾ "}summary:hover{color:var(--gf-text)}
.hint{font-size:12px;color:var(--gf-mute);margin:6px 0}.ok{font-size:11px;color:var(--gf-mute);margin-left:6px}
.modal{position:fixed;inset:0;background:#000b;display:none;align-items:center;justify-content:center;z-index:99}
.modal.show{display:flex}.modal .box{background:var(--gf-panel);border:1px solid var(--gf-line);border-radius:12px;padding:16px;width:min(760px,92vw)}
.modal textarea{height:300px;font:12px ui-monospace,Menlo,monospace}
.uvbox{width:min(980px,96vw)!important;max-height:94vh;overflow:auto}.uvcols{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:16px;align-items:start}
.uvgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.uvgrid figure{margin:0}.uvgrid canvas.uvc{position:static;width:100%;height:auto;max-height:300px;object-fit:contain;border-radius:6px;border:1px solid var(--gf-line);display:block}
.uvgrid figcaption{font-size:12px;color:var(--gf-mute);margin-top:4px;display:flex;justify-content:space-between;gap:6px}.uvgrid figcaption b{color:var(--gf-text);font-weight:600}.uvwarn{color:#f3c969}
@media(max-width:760px){.uvcols{grid-template-columns:1fr}}
@media(max-width:900px){.body{grid-template-columns:1fr;grid-template-rows:auto 1fr}aside{max-height:320px;border-right:0;border-bottom:1px solid var(--gf-line)}}
`;

/* ───────────── small helpers ───────────── */
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const el = (t, p, ...kids) => { const e = document.createElement(t); if (p) Object.assign(e, p); kids.forEach(k => k != null && e.append(k)); return e; };
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
  const m = v => f <= 1 ? v * f : v + (255 - v) * (f - 1);
  return "#" + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(m(v)))).toString(16).padStart(2, "0")).join("");
}
function cover(c, img, x, y, w, h, r) {
  c.save(); if (r) { rr(c, x, y, w, h, r); c.clip(); } else { c.beginPath(); c.rect(x, y, w, h); c.clip(); }
  const k = Math.max(w / img.width, h / img.height), iw = img.width * k, ih = img.height * k;
  c.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); c.restore();
}
function readImg(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => { const im = new Image(); im.onload = () => { im._src = fr.result; res(im); }; im.onerror = rej; im.src = fr.result; };
    fr.onerror = rej; fr.readAsDataURL(file);
  });
}
function dataImg(src) { return new Promise(res => { const im = new Image(); im.onload = () => { im._src = src; res(im); }; im.onerror = () => res(null); im.src = src; }); }
const toBlob = k => new Promise(r => k.toBlob(r, "image/png"));
const slug = s => String(s || "card").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "card";
const hexOk = v => /^#[0-9a-fA-F]{6}$/.test(v);

/* PNG pHYs chunk so exports carry a DPI (default 300) */
const CRCT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRCT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
async function withDpi(blob, dpi) {
  const src = new Uint8Array(await blob.arrayBuffer()), ppm = Math.round(dpi / .0254), ch = new Uint8Array(21), dv = new DataView(ch.buffer);
  dv.setUint32(0, 9); ch.set([0x70, 0x48, 0x59, 0x73], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); ch[16] = 1; dv.setUint32(17, crc32(ch.subarray(4, 17)));
  const out = new Uint8Array(src.length + 21); out.set(src.subarray(0, 33)); out.set(ch, 33); out.set(src.subarray(33), 54);
  return new Blob([out], { type: "image/png" });
}
/* minimal store-only ZIP writer (replaces JSZip; nothing to install) */
function makeZip(files) {
  const enc = new TextEncoder(), parts = [], cd = []; let off = 0;
  for (const f of files) {
    const nb = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(12, 0x21, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(lh.buffer), nb, f.data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(14, 0x21, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, nb.length, true); ch.setUint32(42, off, true);
    cd.push(new Uint8Array(ch.buffer), nb); off += 30 + nb.length + sz;
  }
  let cds = 0; cd.forEach(p => cds += p.length);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cds, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cd, new Uint8Array(e.buffer)], { type: "application/zip" });
}
function parseCSV(t) {
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.some(x => x !== "")) rows.push(row); row = []; }
    else cur += ch;
  }
  row.push(cur); if (row.some(x => x !== "")) rows.push(row);
  const h = (rows.shift() || []).map(s => s.trim());
  return rows.map(r => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ""])));
}

/* ───────────── rich text: wrap, fit, *highlight* ───────────── */
function tokens(text) {
  const out = []; let hl = false;
  for (const para of String(text || "").split("\n")) {
    for (const w0 of para.split(/\s+/).filter(Boolean)) {
      let cur = "", h = hl, any = hl;
      for (const ch of w0) { if (ch === "*") { h = !h; if (h) any = true; } else cur += ch; }
      hl = h; if (cur) out.push({ t: cur, h: any });
    }
    out.push({ nl: true });
  }
  return out;
}
function layout(c, text, maxW, font, px) {
  c.font = font(px, false); const sp = c.measureText(" ").width, lines = []; let cur = [], w = 0;
  for (const t of tokens(text)) {
    if (t.nl) { lines.push({ words: cur, w }); cur = []; w = 0; continue; }
    c.font = font(px, t.h); const tw = c.measureText(t.t).width;
    if (cur.length && w + sp + tw > maxW) { lines.push({ words: cur, w }); cur = []; w = 0; }
    w += (cur.length ? sp : 0) + tw; cur.push({ t: t.t, h: t.h, tw });
  }
  if (cur.length) lines.push({ words: cur, w });
  while (lines.length && !lines[lines.length - 1].words.length) lines.pop();
  return { lines, sp };
}
/* draws text fitted into a box. o: text x y w h max min lh font color hl align("l"|"c") v("t"|"m") ext{n,color} */
function block(c, o) {
  let px = o.max, L;
  for (; px >= o.min; px--) { L = layout(c, o.text, o.w, o.font, px); if (L.lines.length * px * o.lh <= o.h) break; }
  if (px < o.min) { px = o.min; L = layout(c, o.text, o.w, o.font, px); }
  const th = L.lines.length * px * o.lh, y0 = o.y + (o.v === "m" ? (o.h - th) / 2 : 0), passes = [];
  if (o.ext) for (let e = o.ext.n; e >= 1; e--) passes.push({ dx: e * .9, dy: e * 1.1, col: o.ext.color, hl: o.ext.color });
  passes.push({ dx: 0, dy: 0, col: o.color, hl: o.hl || o.color });
  c.save(); c.textBaseline = "middle"; c.textAlign = "left";
  for (const p of passes) L.lines.forEach((ln, i) => {
    let x = o.align === "c" ? o.x + (o.w - ln.w) / 2 : o.x; const y = y0 + (i + .5) * px * o.lh;
    ln.words.forEach(w => { c.font = o.font(px, w.h); c.fillStyle = w.h ? p.hl : p.col; c.fillText(w.t, x + p.dx, y + p.dy); x += w.tw + L.sp; });
  });
  c.restore(); return { px, lines: L.lines.length };
}

/* ───────────── generic form builder ───────────── */
function sect(title, open = true) { const d = el("details"); d.open = open; d.append(el("summary", { textContent: title })); return d; }
function buildForm(box, obj, specs, onChange) {
  box.innerHTML = ""; box._open = box._open || {}; let cur = box;
  for (const sp of specs) {
    if (sp.h) { const d = el("details"); d.open = sp.h in box._open ? box._open[sp.h] : !sp.closed; d.ontoggle = () => { box._open[sp.h] = d.open; }; d.append(el("summary", { textContent: sp.h })); box.append(d); cur = d; continue; }
    if (sp.t === "btns") { const d = el("div", { className: "btns" }); sp.b.forEach(([l, fn, cls]) => d.append(el("button", { textContent: l, className: "sm " + (cls || ""), onclick: fn }))); cur.append(d); continue; }
    if (sp.t === "note") { cur.append(el("p", { className: "hint", textContent: sp.l })); continue; }
    if (sp.t === "check") {
      const i = el("input", { type: "checkbox", checked: !!obj[sp.k] }); i.oninput = () => { obj[sp.k] = i.checked; onChange(sp.k); };
      cur.append(el("label", { className: "chk" }, i, sp.l)); continue;
    }
    cur.append(el("label", { textContent: sp.l }));
    if (sp.t === "range") {
      const i = el("input", { type: "range", min: sp.min, max: sp.max, step: sp.step || 1, value: obj[sp.k] }), v = el("span", { className: "val", textContent: obj[sp.k] });
      i.oninput = () => { obj[sp.k] = parseFloat(i.value); v.textContent = i.value; onChange(sp.k); }; cur.append(el("div", { className: "row" }, i, v));
    } else if (sp.t === "color") {
      const c = el("input", { type: "color", value: obj[sp.k] }), t = el("input", { type: "text", value: obj[sp.k], maxLength: 7 });
      c.oninput = () => { obj[sp.k] = c.value; t.value = c.value; onChange(sp.k); };
      t.oninput = () => { let v = t.value.trim(); if (!v.startsWith("#")) v = "#" + v; if (hexOk(v)) { obj[sp.k] = v; c.value = v; onChange(sp.k); } };
      cur.append(el("div", { className: "row" }, c, t));
    } else if (sp.t === "text") {
      const i = el("input", { type: "text", value: obj[sp.k] ?? "" }); i.oninput = () => { obj[sp.k] = i.value; onChange(sp.k); }; cur.append(i);
    } else if (sp.t === "area") {
      const i = el("textarea", { value: obj[sp.k] ?? "" }); i.oninput = () => { obj[sp.k] = i.value; onChange(sp.k); }; cur.append(i);
    } else if (sp.t === "select") {
      const i = el("select"); sp.o.forEach(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; i.append(el("option", { value: v, textContent: l, selected: String(obj[sp.k]) === String(v) })); });
      i.onchange = () => { obj[sp.k] = sp.num ? Number(i.value) : i.value; onChange(sp.k); }; cur.append(i);
    } else if (sp.t === "img") {
      const st = sp.store, ok = el("span", { className: "ok", textContent: st[sp.k] ? "✓ " + (st[sp.k]._name || "loaded") : "none" });
      const f = el("input", { type: "file", accept: "image/*" });
      f.onchange = async () => { if (!f.files[0]) return; try { st[sp.k] = await readImg(f.files[0]); st[sp.k]._name = f.files[0].name.slice(0, 24); ok.textContent = "✓ " + f.files[0].name.slice(0, 22); sp.on && sp.on(st[sp.k]); onChange(sp.k); } catch (e) { ok.textContent = "could not read"; } };
      const x = el("button", { className: "sm", textContent: "Clear", onclick: () => { st[sp.k] = null; f.value = ""; ok.textContent = "none"; onChange(sp.k); } });
      cur.append(el("div", { className: "row" }, f, x), ok);
    }
  }
}

/* ═════════════════════════ LETTER POSTER ═════════════════════════ */
const POSTER_PRESETS = {
  comic: { transparent: false, bg1: "#d8cbc4", bg2: "#bba89f", font: "PrAjo Round", fill: "#141414", strokeC: "#ffffff", stroke: 18, shadow: 55, mask: "popout", horizon: 48, bmode: "source-over" },
  gold: { transparent: false, bg1: "#0f172a", bg2: "#1e293b", font: "Cinzel", weight: 900, fillStyle: "gold", fill: "#d97706", strokeC: "#fef08a", stroke: 12, shadow: 65, mask: "popout", horizon: 45, bmode: "source-over" },
  neon: { transparent: false, bg1: "#09090b", bg2: "#1e1b4b", font: "Anton", fill: "#1e1b4b", strokeC: "#22d3ee", stroke: 14, shadow: 75, mask: "popout", horizon: 50, bmode: "source-over" },
  sunset: { transparent: false, bg1: "#b4390f", bg2: "#1c1917", font: "Bebas Neue", fill: "#ffffff", strokeC: "#000000", stroke: 8, shadow: 30, mask: "clip", horizon: 0, bmode: "multiply" },
  temple: { transparent: false, bg1: "#d9480f", bg2: "#6b1d08", font: "PrAjo Bubble", fillStyle: "gold", fill: "#d97706", strokeC: "#fff1c1", stroke: 10, shadow: 55, mask: "popout", horizon: 40, bmode: "source-over" },
  royal: { transparent: false, bg1: "#4a0d5c", bg2: "#1c0524", font: "PrAjo Bubble", fillStyle: "gold", fill: "#d97706", strokeC: "#ffe9a8", stroke: 10, shadow: 55, mask: "popout", horizon: 40, bmode: "source-over" },
  midnight: { transparent: false, bg1: "#0b1d4d", bg2: "#050a1f", font: "PrAjo Bubble", fillStyle: "chrome", fill: "#1e293b", strokeC: "#7dd3fc", stroke: 10, shadow: 55, mask: "popout", horizon: 40, bmode: "source-over" },
  marble: { transparent: false, bg1: "#f4efe6", bg2: "#d9cdb8", font: "PrAjo Bubble", fillStyle: "gold", fill: "#d97706", strokeC: "#ffffff", stroke: 10, shadow: 40, mask: "popout", horizon: 40, bmode: "source-over" },
  jade: { transparent: false, bg1: "#0f5132", bg2: "#052e1a", font: "PrAjo Bubble", fillStyle: "gold", fill: "#d97706", strokeC: "#fff3c4", stroke: 10, shadow: 55, mask: "popout", horizon: 40, bmode: "source-over" },
  dtf: { transparent: true, contour: 16, contourC: "#ffffff", font: "PrAjo Round", fill: "#111827", strokeC: "#ffffff", stroke: 22, shadow: 0, mask: "popout", horizon: 48, bmode: "source-over" },
};
for (const k in POSTER_PRESETS) POSTER_PRESETS[k] = { fillStyle: "solid", contour: 0, contourC: "#ffffff", ...POSTER_PRESETS[k] };
let ASSET_BASE = SCRIPT_BASE + "assets/subjects/";
let FONT_ALLOW = null;   // host can restrict the font dropdowns to families it actually serves
const allowF = l => FONT_ALLOW ? l.filter(f => /^PrAjo /.test(f) || FONT_ALLOW.includes(f)) : l;
let STREET_BASE = SCRIPT_BASE + "assets/streetwear/";
const assetUrl = n => n.startsWith("sw:") ? STREET_BASE + n.slice(3) + ".webp" : ASSET_BASE + n + ".png";
let POOL_BASE = SCRIPT_BASE + "assets/pool/", POOL_OVERRIDE = null;
const POOL_IDS = ["bee", "blossom", "boho", "cards", "cherry", "constitution", "dreamcatcher", "eagle", "eagle1776", "fairytales", "firefighter", "flames", "gnomes", "gothic", "grill", "jingle", "lucky", "memorial", "merry", "mexico", "mexusa", "nurse", "peppermint", "phleb", "pinkglitter", "purple", "roses", "snowflakes", "sunflowers", "tealtree"];
const poolList = () => POOL_OVERRIDE || POOL_IDS.map(id => ({ id, name: id.replace(/([a-z])(\d)/, "$1 $2").replace(/^./, c => c.toUpperCase()), src: POOL_BASE + id + ".jpg", thumb: POOL_BASE + "th-" + id + ".jpg" }));
const POOL_CACHE = {};
const poolImg = id => POOL_CACHE[id] || (POOL_CACHE[id] = new Promise(res => { const e = poolList().find(x => x.id === id), im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => { im._pool = true; res(im); }; im.onerror = () => res(null); im.src = e ? e.src : POOL_BASE + id + ".jpg"; }));
const POOL_DESIGNS = [{ n: "Eagle", ch: "E", art: "eagle", p: "midnight" }, { n: "Bee", ch: "BEE", art: "bee", p: "marble" }, { n: "Roses", ch: "R", art: "roses", p: "midnight" }, { n: "Dreamcatcher", ch: "D", art: "dreamcatcher", p: "royal" },
  { n: "Gnomes", ch: "GNOME", art: "gnomes", p: "jade" }, { n: "Flames", ch: "F", art: "flames", p: "midnight" }, { n: "Sunflowers", ch: "SUN", art: "sunflowers", p: "marble" }, { n: "Blossom", ch: "B", art: "blossom", p: "royal" },
  { n: "Fairytales", ch: "TALE", art: "fairytales", p: "marble" }, { n: "Gothic", ch: "G", art: "gothic", p: "midnight" }, { n: "Snowflakes", ch: "SNOW", art: "snowflakes", p: "midnight" }, { n: "Mexico", ch: "M", art: "mexico", p: "jade" },
  { n: "Lucky", ch: "LUCKY", art: "lucky", p: "jade" }, { n: "Grill", ch: "GRILL", art: "grill", p: "temple" }, { n: "Cards", ch: "A", art: "cards", p: "royal" }, { n: "Boho", ch: "BOHO", art: "boho", p: "marble" }];
const SUBJECTS = [["sw:skull-crown", "Skull + crown"], ["sw:octopus-dj", "Octopus DJ"], ["sw:shark-hoodie", "Shark hoodie"], ["sw:taco-lowrider", "Taco lowrider"], ["sw:lion-chain", "Lion + chain"], ["sw:unicorn-skater", "Unicorn skater"], ["sw:rocket-sneaker", "Rocket sneaker"], ["sw:boba-cup", "Boba cup"], ["sw:bear-boombox", "Bear + boombox"], ["sw:burger-sneaker", "Burger sneaker"], ["sw:astro-cat", "Astro cat"], ["sw:koi-dragon", "Koi dragon"], ["sw:pizza-boombox", "Pizza boombox"], ["sw:frog-skater", "Frog skater"], ["sw:robot-lowrider", "Robot lowrider"], ["sw:panda-ramen", "Panda ramen"], ["penguin", "Penguin"], ["owl", "Snowy owl"], ["butterfly", "Monarch"], ["whale", "Blue whale"], ["rabbit", "Rabbit"], ["turtle", "Sea turtle"], ["bee", "Honeybee"], ["duck", "Duckling"], ["frog", "Tree frog"], ["fish", "Clownfish"], ["sun", "Sunflower"], ["flower", "Hibiscus"], ["moon", "Moon"], ["f_happy", "Golden retriever"], ["heartbig", "Red heart"], ["starbig", "Starfish"]];
function PosterTool(api) {
  const W = 1080, PS = 2;
  const P = { ch: "P", upper: false, shape: "Letter", font: "PrAjo Bubble", weight: 800, tracking: 0, size: 100, ly: 0, fillOn: true, fill: "#1a1014", stroke: 8, strokeC: "#ffffff", shadow: 24,
    fillStyle: "solid", contour: 0, contourC: "#ffffff", bright: 100, sat: 100, hue: 0, transparent: false, bg1: "#d8b9cc", bg2: "#f1e2ea", mask: "popout", horizon: 0, blendTop: false, bmode: "multiply", active: "subj", tool: "move",
    brush: 70, feather: 8, H: 1350, ko: false, koColor: "#ffffff", koTol: 35, contrast: 100, expW: 2400, hsoft: 0, koMode: "flood", keepCounters: true, frontStroke: true, closeGap: 0, autoFit: true, fitScale: 84, fitPop: 38, fxMode: "popout", shadowOn: true, edgeShade: true, useMyText: true, fox: 0, foy: 0, artFill: false, artEach: true, artMode: "letter", artScale: 100, artX: 0, artY: 0, artDim: 0 };
  const IM = { subjRaw: null, subj: null, bg: null, blend: null, art: null }, T = { sx: 540, sy: 700, ss: 1, bx: 540, by: 675, bs: 1 };
  const pop = mk(1080 * PS, 1920 * PS), pc = pop.getContext("2d"), pm = mk(4, 4).getContext("2d"); pc.scale(PS, PS);
  const CHECK = "conic-gradient(#cfcfcf 25%,#fff 0 50%,#cfcfcf 0 75%,#fff 0) 0 0/24px 24px";
  const cv = el("canvas", { width: W, height: P.H }), wrap = el("div", { className: "wrap" }, cv);
  const panel = el("div"), fxBar = el("div"), gal = el("div"), form = el("div"), extra = el("div");
  let thumb = false; const LIB = {}, sizeNote = el("p", { className: "hint" }), lib = el("div");
  panel.append(fxBar, gal, lib, form, extra);
  const bar = el("div", { className: "bar" }), toolBtns = {};
  [["move", "Move / resize"], ["brush", "Pop-out brush"], ["erase", "Eraser"]].forEach(([k, l]) => {
    const b = el("button", { textContent: l, className: k === "move" ? "on" : "", onclick: () => { const nt = P.tool === k && k !== "move" ? "move" : k; P.tool = nt; Object.entries(toolBtns).forEach(([kk, bb]) => bb.classList.toggle("on", kk === nt)); render(); } }); toolBtns[k] = b; bar.append(b);
  });
  bar.append(el("span", { className: "st", textContent: "Move: drag the active image, mouse wheel resizes. Brush: paint where the subject may break out of the shape." }));

  function geo(H) {
    const cx = W / 2, cy = H * .46 + P.ly;
    if (P.shape === "Letter") {
      const txt = (P.upper ? String(P.ch).toUpperCase() : String(P.ch)) || " ", sp = x => { if ("letterSpacing" in x) x.letterSpacing = P.tracking + "px"; };
      pm.font = `${P.weight} 100px "${P.font}",sans-serif`; sp(pm); const m = pm.measureText(txt);
      const hh = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) || 100;
      let px = 100 * (H * .7 * P.size / 100) / hh; px = Math.min(px, 100 * (W * .94 * P.size / 100) / (m.width || 100));
      const font = `${P.weight} ${px}px "${P.font}",sans-serif`; pm.font = font; const m2 = pm.measureText(txt), y = cy + (m2.actualBoundingBoxAscent - m2.actualBoundingBoxDescent) / 2;
      const set = x => { x.font = font; sp(x); x.textAlign = "center"; x.textBaseline = "alphabetic"; }, th = hh * px / 100;
      return { fill: x => { set(x); x.fillText(txt, cx, y); }, stroke: x => { set(x); x.strokeText(txt, cx, y); }, top: cy - th / 2, h: th, cx, cy, bx: cx - m2.width / 2, by: cy - th / 2, bw: m2.width, bh: th, chars: [...txt].map((ch, i) => { const pre = pm.measureText(txt.slice(0, i)).width; return { x: cx - m2.width / 2 + pre, w: pm.measureText(ch).width }; }) };
    }
    const S = Math.min(W * .9, H * .7) * P.size / 100, p = new Path2D();
    if (P.shape === "Circle") p.arc(cx, cy, S / 2, 0, Math.PI * 2);
    else if (P.shape === "Rounded square") p.roundRect(cx - S / 2, cy - S / 2, S, S, S * .18);
    else if (P.shape === "Triangle") { p.moveTo(cx, cy - S / 2); p.lineTo(cx + S / 2, cy + S / 2); p.lineTo(cx - S / 2, cy + S / 2); p.closePath(); }
    else if (P.shape === "Star") { for (let i = 0; i < 10; i++) { const r = i % 2 ? S * .2 : S / 2, a = -Math.PI / 2 + i * Math.PI / 5; p[i ? "lineTo" : "moveTo"](cx + r * Math.cos(a), cy + r * Math.sin(a)); } p.closePath(); }
    else { p.moveTo(cx, cy + S * .45); p.bezierCurveTo(cx - S * .75, cy + S * .05, cx - S * .45, cy - S * .5, cx, cy - S * .15); p.bezierCurveTo(cx + S * .45, cy - S * .5, cx + S * .75, cy + S * .05, cx, cy + S * .45); p.closePath(); }
    return { fill: x => x.fill(p), stroke: x => x.stroke(p), top: cy - S / 2, h: S, cx, cy, bx: cx - S / 2, by: cy - S / 2, bw: S, bh: S };
  }
  function onNewSubject(im) {   // a fresh upload replaces the old subject and any old letter-design fill; JPGs get background removal switched on automatically
    placeSubject(im); P.autoFit = true; P.fox = P.foy = 0; P.artFill = false;
    const c = mk(48, 48), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, 48, 48); const d = x.getImageData(0, 0, 48, 48).data; let t = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) t++;
    if (t > 40) P.ko = false; else { const c1 = mk(1, 1), x1 = c1.getContext("2d", { willReadFrequently: true }); x1.drawImage(im, 0, 0, 1, 1, 0, 0, 1, 1); const p = x1.getImageData(0, 0, 1, 1).data; P.koColor = "#" + [p[0], p[1], p[2]].map(v => v.toString(16).padStart(2, "0")).join(""); P.ko = true; }
  }
  function applyKO() {   // background knockout: edge-flood keeps matching colours inside the art
    const raw = IM.subjRaw; if (!raw) { IM.subj = null; return; }
    IM.subj = P.ko ? removeBg(raw, hexRGB(P.koColor), P.koTol, P.koMode, 1600) : raw;
  }
  const sidMap = new WeakMap(); let sidN = 0, optKey = "", optVal = null;
  /* Cutout auto-placement: tries scales and positions at low resolution and keeps the one that fills the letter's ink while showing the most of the subject (faces weighted), so it works for every letter shape. */
  function bestCut(g, H) {
    const im = IM.subj; if (!sidMap.has(im)) sidMap.set(im, ++sidN);
    const key = [sidMap.get(im), P.shape, P.ch, P.upper, P.font, P.weight, P.tracking, P.size, P.ly, H].join("|"); if (key === optKey && optVal) return optVal;
    const gs = .125, gw = Math.round(W * gs), gh = Math.round(H * gs), mc = mk(gw, gh), mx = mc.getContext("2d", { willReadFrequently: true }); mx.scale(gs, gs); mx.fillStyle = "#000"; g.fill(mx);
    const md = mx.getImageData(0, 0, gw, gh).data, ink = []; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (md[(y * gw + x) * 4 + 3] > 128) ink.push([x / gs + .5 / gs, y / gs + .5 / gs]);
    const SA = 64, sc = mk(SA, SA), sx = sc.getContext("2d", { willReadFrequently: true }); sx.drawImage(im, 0, 0, SA, SA); const sd = sx.getImageData(0, 0, SA, SA).data, al = new Float32Array(SA * SA); let tot = 0;
    for (let v = 0; v < SA; v++) for (let u = 0; u < SA; u++) { const a = sd[(v * SA + u) * 4 + 3] / 255, w = 1.4 - .8 * (v / SA); al[v * SA + u] = a; tot += a * w; }
    const u0 = im._up || 1, sw = im.width * u0, sh = im.height * u0, kc = Math.max(g.bw / sw, g.bh / sh); let best = { s: -1, k: kc, cx: g.cx, cy: g.by + g.bh / 2 };
    for (const km of [.7, .85, 1, 1.15, 1.3, 1.5]) for (const dx of [-.2, -.1, 0, .1, .2]) for (const dy of [-.2, -.1, 0, .1, .2]) {
      const k = kc * km, w = sw * k, h = sh * k, cx = g.cx + dx * g.bw, cy = g.by + g.bh / 2 + dy * g.bh; let cov = 0, vis = 0;
      for (const [x, y] of ink) { const u = (x - (cx - w / 2)) / w, v = (y - (cy - h / 2)) / h; if (u < 0 || u >= 1 || v < 0 || v >= 1) continue; const a = al[((v * SA) | 0) * SA + ((u * SA) | 0)]; cov += a; vis += a * (1.4 - .8 * v); }
      const score = cov / ink.length + .8 * (vis * (1 / (gs * gs)) / (tot * (w * h) / (SA * SA)));
      if (score > best.s) best = { s: score, k, cx, cy };
    }
    optKey = key; optVal = best; return best;
  }
  let cmKey = "", cmCanvas = null;
  function counterMask(g, H) {   // enclosed holes of the shape (P bowl, A triangle, O centre…); closeGap treats narrow openings as closed
    const key = [P.shape, P.ch, P.upper, P.font, P.weight, P.tracking, P.size, P.ly, H, P.closeGap].join("|"); if (key === cmKey && cmCanvas) return cmCanvas;
    const sc = .5, w = Math.round(W * sc), h = Math.round(H * sc), k = mk(w, h), x = k.getContext("2d", { willReadFrequently: true }); x.scale(sc, sc); x.fillStyle = x.strokeStyle = "#000"; x.lineJoin = "round"; g.fill(x); if (P.closeGap > 0) { x.lineWidth = P.closeGap * 2; g.stroke(x); }
    const d = x.getImageData(0, 0, w, h), a = d.data, vis = new Uint8Array(w * h), st = new Int32Array(w * h); let sp = 0;
    const push = q => { if (!vis[q] && a[q * 4 + 3] < 128) { vis[q] = 1; st[sp++] = q; } };
    for (let i = 0; i < w; i++) { push(i); push((h - 1) * w + i); } for (let j = 0; j < h; j++) { push(j * w); push(j * w + w - 1); }
    while (sp) { const q = st[--sp], px = q % w, py = (q / w) | 0; if (px > 0) push(q - 1); if (px < w - 1) push(q + 1); if (py > 0) push(q - w); if (py < h - 1) push(q + w); }
    const out = mk(w, h), o = out.getContext("2d"), od = o.createImageData(w, h); for (let q = 0; q < w * h; q++) if (a[q * 4 + 3] < 128 && !vis[q]) { od.data[q * 4 + 3] = 255; } o.putImageData(od, 0, 0);
    cmKey = key; cmCanvas = out; return out;
  }
  function horizonFill(x, H) {
    const hy = H * P.horizon / 100, sf = H * P.hsoft / 100; if (sf < 2) { x.fillStyle = "#000"; x.fillRect(0, 0, W, hy); return; }
    const g = x.createLinearGradient(0, hy - sf, 0, hy + sf); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, W, hy + sf);
  }
  function fillPaint(c, g) {
    if (P.fillStyle === "solid") return P.fill; const gr = c.createLinearGradient(0, g.top, 0, g.top + g.h);
    (P.fillStyle === "gold" ? [[0, "#fef08a"], [.5, "#d97706"], [1, "#78350f"]] : P.fillStyle === "rainbow" ? [[0, "#c026d3"], [.25, "#3b82f6"], [.5, "#10b981"], [.75, "#facc15"], [1, "#ef4444"]] : [[0, "#f8fafc"], [.45, "#94a3b8"], [.5, "#1e293b"], [1, "#cbd5e1"]]).forEach(([o, col]) => gr.addColorStop(o, col)); return gr;
  }
  function draw(c, s, preview) {
    if (!(P.contour > 0 && P.transparent)) return drawCore(c, s, preview);
    const w = Math.round(W * s), h = Math.round(P.H * s), k = mk(w, h); drawCore(k.getContext("2d"), s, preview);
    const d = mk(w, h), dc = d.getContext("2d"), r = P.contour * s;
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; dc.drawImage(k, Math.cos(a) * r, Math.sin(a) * r); }
    dc.globalCompositeOperation = "source-in"; dc.fillStyle = P.contourC; dc.fillRect(0, 0, w, h); dc.globalCompositeOperation = "source-over"; dc.drawImage(k, 0, 0); c.drawImage(d, 0, 0);
  }
  function drawCore(c, s, preview) {
    const H = P.H, g = geo(H), lay = () => { const k = mk(W * s, H * s), x = k.getContext("2d"); x.scale(s, s); return [k, x]; };
    if (P.autoFit && IM.subj) {
      const u = IM.subj._up || 1, sw = IM.subj.width * u, sh = IM.subj.height * u, f = P.fitScale / 100;
      if (P.mask === "clip") { const b = bestCut(g, H), k = b.k * f; T.ss = k; T.sx = b.cx + P.fox; T.sy = b.cy + P.foy; }   // cutout: subject fills the letter like a window
      else { const k = Math.min(g.bh * f / sh, Math.max(g.bw * .9, g.bh * .6) / sw, W * .97 / sw); T.ss = k; T.sx = g.cx + P.fox; T.sy = g.by - g.bh * .1 + sh * k / 2 + P.foy; P.horizon = Math.max(0, Math.min(100, (g.by + g.bh * P.fitPop / 100) / H * 100)); }   // pop-out: smaller than the letter, head rises above it
    }
    c.save(); c.scale(s, s);
    if (!P.transparent) { if (IM.bg) cover(c, IM.bg, 0, 0, W, H, 0); else { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, P.bg1); gr.addColorStop(1, P.bg2); c.fillStyle = gr; c.fillRect(0, 0, W, H); } }
    const blend = () => { if (!IM.blend) return; c.save(); c.globalCompositeOperation = P.bmode; c.translate(T.bx, T.by); c.scale(T.bs, T.bs); c.drawImage(IM.blend, -IM.blend.width / 2, -IM.blend.height / 2); c.restore(); };
    if (!P.blendTop) blend();
    c.save(); c.lineJoin = "round"; const sh = () => { c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = P.shadow * s; c.shadowOffsetY = P.shadow * .35 * s; };
    if (P.stroke > 0) { sh(); c.strokeStyle = P.strokeC; c.lineWidth = P.fillOn ? P.stroke * 2 : P.stroke; g.stroke(c); c.shadowColor = "transparent"; }
    if (P.fillOn) { if (P.stroke <= 0 && P.shadow > 0) sh(); c.fillStyle = fillPaint(c, g); g.fill(c); }
    if (IM.art && P.artFill) {
      const [ak, ax] = lay(); ax.fillStyle = "#000"; g.fill(ax); ax.globalCompositeOperation = "source-in"; const im = IM.art; ax.imageSmoothingQuality = "high";
      const boxes = P.artEach && g.chars && g.chars.length > 1 ? g.chars.map(ch => ({ x: ch.x, y: g.by, w: ch.w, h: g.bh })) : [{ x: g.bx, y: g.by, w: g.bw, h: g.bh }];
      boxes.forEach(b => { const k = Math.max(b.w / im.width, b.h / im.height) * P.artScale / 100, w = im.width * k, h = im.height * k; ax.save(); ax.beginPath(); ax.rect(b.x, b.y - 4, b.w, b.h + 8); ax.clip(); ax.drawImage(im, b.x + b.w / 2 - w / 2 + P.artX, b.y + b.h / 2 - h / 2 + P.artY, w, h); ax.restore(); }); if (P.artDim > 0) { ax.globalCompositeOperation = "source-atop"; ax.fillStyle = `rgba(0,0,0,${P.artDim / 100})`; ax.fillRect(0, 0, W, H); }
      c.drawImage(ak, 0, 0, W, H); if (P.stroke > 0) { c.lineWidth = P.fillOn ? P.stroke * 2 : P.stroke; c.strokeStyle = P.strokeC; g.stroke(c); }
    }
    c.restore();
    let popK = null;
    if (IM.subj) {
      const u = IM.subj._up || 1, sw = IM.subj.width * u, sh2 = IM.subj.height * u;
      const subj = x => { x.save(); if (P.contrast !== 100 || P.bright !== 100 || P.sat !== 100 || P.hue !== 0) x.filter = `brightness(${P.bright}%) contrast(${P.contrast}%) saturate(${P.sat}%) hue-rotate(${P.hue}deg)`; x.translate(T.sx, T.sy); x.scale(T.ss, T.ss); x.drawImage(IM.subj, -sw / 2, -sh2 / 2, sw, sh2); x.restore(); };
      if (P.mask === "none") { const [k0, x0] = lay(); subj(x0); c.drawImage(k0, 0, 0, W, H); }
      else {
        const [mk1, mx] = lay(); mx.fillStyle = "#000"; g.fill(mx);
        if (P.shadowOn) { const [shk, shx] = lay(), off = W * 3; shx.shadowColor = "rgba(0,0,0,.55)"; shx.shadowBlur = 26 * s; shx.shadowOffsetX = off * s; shx.shadowOffsetY = 12 * s; shx.save(); shx.translate(-off, 0); subj(shx); shx.restore(); shx.globalCompositeOperation = "destination-in"; shx.drawImage(mk1, 0, 0, W, H); c.drawImage(shk, 0, 0, W, H); }
        const [k1, x1] = lay(); subj(x1); x1.globalCompositeOperation = "destination-in"; x1.drawImage(mk1, 0, 0, W, H); c.drawImage(k1, 0, 0, W, H);
        if (P.edgeShade) { const [ek, ex] = lay(); ex.shadowColor = "rgba(0,0,0,.65)"; ex.shadowBlur = 30 * s; ex.lineJoin = "round"; ex.strokeStyle = "#000"; ex.lineWidth = 14; ex.save(); ex.translate(-W * 3, 0); ex.shadowOffsetX = W * 3 * s; g.stroke(ex); ex.restore(); ex.globalCompositeOperation = "destination-in"; ex.drawImage(k1, 0, 0, W, H); c.globalAlpha = .75; c.drawImage(ek, 0, 0, W, H); c.globalAlpha = 1; }
        if (P.mask === "popout") {
          const [k4, x4] = lay(); popK = k4; if (P.horizon > 0) horizonFill(x4, H); if (!thumb) x4.drawImage(pop, 0, 0, 1080 * PS, H * PS, 0, 0, W, H);
          if (P.keepCounters) { const cm = counterMask(g, H); x4.globalCompositeOperation = "destination-out"; [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].forEach(([dx, dy]) => x4.drawImage(cm, dx, dy, W, H)); x4.globalCompositeOperation = "source-over"; }
          const [k2, x2] = lay(); subj(x2); x2.globalCompositeOperation = "destination-in"; x2.drawImage(k4, 0, 0, W, H); c.drawImage(k2, 0, 0, W, H);
        }
      }
    }
    if (IM.subj && P.frontStroke && P.stroke > 0 && P.mask !== "none") { const [sk, sx] = lay(); sx.lineJoin = "round"; sx.strokeStyle = P.strokeC; sx.lineWidth = P.stroke * 2; g.stroke(sx); if (popK) { sx.globalCompositeOperation = "destination-out"; sx.drawImage(popK, 0, 0, W, H); } c.drawImage(sk, 0, 0, W, H); }
    if (P.blendTop) blend();
    if (preview && P.tool !== "move") { const [k3, x3] = lay(); if (P.mask === "popout" && P.horizon > 0) horizonFill(x3, H); x3.drawImage(pop, 0, 0, 1080 * PS, H * PS, 0, 0, W, H); x3.globalCompositeOperation = "source-in"; x3.fillStyle = "rgba(255,40,60,.5)"; x3.fillRect(0, 0, W, H); c.drawImage(k3, 0, 0, W, H); }
    c.restore();
  }
  let busy = 0;
  async function fonts() { await document.fonts.load(`${P.weight} 80px "${P.font}"`, P.ch || "A").catch(() => 0); }
  async function render() { const t = ++busy; await fonts(); if (t !== busy) return; if (cv.height !== P.H) { cv.height = P.H; wrap.style.aspectRatio = `${W}/${P.H}`; } wrap.style.background = P.transparent ? CHECK : "#fff"; sizeNote.textContent = `Export: ${P.expW} × ${Math.round(P.expW * P.H / W)} px = ${(P.expW / 300).toFixed(1)}″ × ${(P.expW * P.H / W / 300).toFixed(1)}″ at 300 DPI`; cv.getContext("2d").clearRect(0, 0, W, P.H); draw(cv.getContext("2d"), 1, true); }
  wrap.style.aspectRatio = `${W}/${P.H}`;
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * P.H }; };
  const paint = (a, b) => { pc.save(); pc.lineCap = pc.lineJoin = "round"; pc.lineWidth = P.brush; pc.strokeStyle = pc.shadowColor = "#000"; pc.shadowBlur = P.feather * PS; if (P.tool === "erase") pc.globalCompositeOperation = "destination-out"; pc.beginPath(); pc.moveTo(a.x, a.y); pc.lineTo(b.x, b.y); pc.stroke(); pc.restore(); render(); };
  let drag = null, last = null;
  cv.onpointerdown = e => { const p = pt(e); cv.setPointerCapture(e.pointerId); if (P.tool === "move") { const a = P.active === "blend" ? "b" : "s"; drag = P.autoFit && a === "s" ? { fo: true, dx: p.x - P.fox, dy: p.y - P.foy } : { a, dx: p.x - T[a + "x"], dy: p.y - T[a + "y"] }; } else { last = p; paint(p, p); } };
  cv.onpointermove = e => { const p = pt(e); if (drag) { if (drag.fo) { P.fox = p.x - drag.dx; P.foy = p.y - drag.dy; } else { T[drag.a + "x"] = p.x - drag.dx; T[drag.a + "y"] = p.y - drag.dy; } render(); } else if (last) { paint(last, p); last = p; } };
  cv.onpointerup = cv.onpointercancel = () => { drag = last = null; };
  cv.addEventListener("wheel", e => { e.preventDefault(); const k = P.active === "blend" ? "bs" : "ss", f = e.deltaY < 0 ? 1.04 : 1 / 1.04; if (P.autoFit && k === "ss") P.fitScale = Math.max(30, Math.min(260, P.fitScale * f)); else T[k] = Math.max(.02, T[k] * f); render(); }, { passive: false });

  const MODE_FIT = { clip: 100, popout: 84, none: 90 };
  function setMode(m) { P.fxMode = m; P.mask = m; P.fitScale = MODE_FIT[m]; P.fox = P.foy = 0; }
  function buildFxBar() {
    fxBar.innerHTML = ""; const d = sect("Effect"), row = el("div", { className: "btns" }); row.style.marginTop = "2px";
    [["clip", "Cutout", "Image shows only through the letter, like a window"], ["popout", "Pop-out", "Image sits in the letter and breaks out above it"], ["none", "Full image", "Image in front of the letter, no masking"]].forEach(([m, l, t]) => row.append(el("button", { textContent: l, title: t, className: P.fxMode === m ? "on" : "", onclick: () => { setMode(m); sync(); render(); thumbsLater(); } })));
    d.append(row, el("p", { className: "hint", textContent: P.fxMode === "clip" ? "Cutout: the image fills the letter shape. Drag to reposition, wheel to zoom." : P.fxMode === "popout" ? "Pop-out: the image stays smaller than the letter so it stays readable; the head rises above the edge." : "Full image: the image is drawn over the letter." }));
    const mt = el("input", { type: "checkbox", checked: P.useMyText }); mt.onchange = () => { P.useMyText = mt.checked; thumbsLater(); }; d.append(el("label", { className: "chk" }, mt, "Show the gallery with my text"));
    fxBar.append(d);
  }
  let thumbT2 = 0; function thumbsLater() { clearTimeout(thumbT2); thumbT2 = setTimeout(renderThumbs, 300); }
  function applyPreset(n) { Object.assign(P, POSTER_PRESETS[n]); P.mask = P.fxMode; IM.bg = null; sync(); render(); thumbsLater(); }
  function randomize() {
    const pal = [["#e2e8f0", "#0f172a", "#ef4444"], ["#18181b", "#dc2626", "#ffffff"], ["#fef3c7", "#78350f", "#f59e0b"], ["#0f172a", "#1d4ed8", "#38bdf8"], ["#27272a", "#10b981", "#ecfdf5"]],
      f = ["PrAjo Bubble", "PrAjo Round", "PrAjo Headline", "Anton", "Bebas Neue", "Cinzel", "Oswald"], p = pal[Math.random() * pal.length | 0];
    Object.assign(P, { bg1: p[0], bg2: shade(p[0], .85), fill: p[1], strokeC: p[2], font: f[Math.random() * f.length | 0], transparent: false }); IM.bg = null; sync(); render();
  }
  function sampleCorner() {
    const raw = IM.subjRaw; if (!raw) return api.status("Upload a subject first."); const c = mk(1, 1), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(raw, 0, 0, 1, 1, 0, 0, 1, 1);
    const d = x.getImageData(0, 0, 1, 1).data; P.koColor = "#" + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, "0")).join(""); P.ko = true; applyKO(); sync(); render();
  }
  /* ---- design gallery + photo subject library (real cut-out photos, no drawn art) ---- */
  const GALLERY = [{ n: "Skull + crown", p: "midnight", ch: "S", s: "sw:skull-crown", grp: "sw" }, { n: "Octopus DJ", p: "royal", ch: "D", s: "sw:octopus-dj", grp: "sw" }, { n: "Shark hoodie", p: "jade", ch: "H", s: "sw:shark-hoodie", grp: "sw" }, { n: "Taco lowrider", p: "temple", ch: "T", s: "sw:taco-lowrider", grp: "sw" }, { n: "Lion + chain", p: "marble", ch: "L", s: "sw:lion-chain", grp: "sw" }, { n: "Unicorn skater", p: "midnight", ch: "U", s: "sw:unicorn-skater", grp: "sw" }, { n: "Rocket sneaker", p: "royal", ch: "G", s: "sw:rocket-sneaker", grp: "sw" }, { n: "Boba cup", p: "temple", ch: "B", s: "sw:boba-cup", grp: "sw" },
    { n: "Bear Boombox", p: "royal", ch: "B", s: "sw:bear-boombox", grp: "sw" }, { n: "Burger Sneaker", p: "temple", ch: "S", s: "sw:burger-sneaker", grp: "sw" }, { n: "Astro Cat", p: "midnight", ch: "C", s: "sw:astro-cat", grp: "sw" }, { n: "Koi Dragon", p: "jade", ch: "K", s: "sw:koi-dragon", grp: "sw" }, { n: "Pizza Boombox", p: "marble", ch: "P", s: "sw:pizza-boombox", grp: "sw" }, { n: "Frog Skater", p: "midnight", ch: "F", s: "sw:frog-skater", grp: "sw" }, { n: "Robot Lowrider", p: "royal", ch: "R", s: "sw:robot-lowrider", grp: "sw" }, { n: "Panda Ramen", p: "temple", ch: "P", s: "sw:panda-ramen", grp: "sw" },
    { n: "Comic penguin", p: "comic", ch: "P", s: "penguin" }, { n: "Gold owl", p: "gold", ch: "O", s: "owl" }, { n: "Neon butterfly", p: "neon", ch: "B", s: "butterfly" }, { n: "Sunset whale", p: "sunset", ch: "W", s: "whale" },
    { n: "DTF clownfish star", p: "dtf", ch: "★", shape: "Star", s: "fish" }, { n: "Gold puppy heart", p: "gold", ch: "♥", shape: "Heart", s: "f_happy" }, { n: "Neon moon", p: "neon", ch: "O", shape: "Circle", s: "moon" }, { n: "Comic name", p: "comic", ch: "SUNNY", s: "sun" }];
  const libImg = n => LIB[n] || (LIB[n] = new Promise(res => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => { im._lib = true; im._name = (SUBJECTS.find(x => x[0] === n) || [n, n])[1]; res(im); }; im.onerror = () => res(null); im.src = assetUrl(n); }));
  const placeSubject = im => { T.ss = Math.min(5, (.92 * P.H) / im.height, (W * .95) / im.width); T.sx = W / 2; T.sy = P.H * .48; };
  async function useSubject(n) { const im = await libImg(n); if (!im) return api.status("Could not load the photo cut-outs — open the page over http(s) with the assets/ folder next to graphicforge.js."); IM.subjRaw = im; P.ko = false; P.autoFit = true; P.fox = P.foy = 0; placeSubject(im); applyKO(); sync(); render(); }
  async function applyGallery(g) {
    Object.assign(P, POSTER_PRESETS[g.p], { ch: P.useMyText ? P.ch : g.ch, shape: g.shape || "Letter", upper: false, tracking: 0 }); P.mask = P.fxMode; IM.bg = null;
    if (!IM.subjRaw || IM.subjRaw._lib) { const im = await libImg(g.s); if (im) { IM.subjRaw = im; P.ko = false; placeSubject(im); applyKO(); } }
    P.autoFit = true; P.fox = P.foy = 0; P.artFill = false; P.fitScale = MODE_FIT[P.fxMode]; sync(); render();
  }
  async function applyPool(g) {
    Object.assign(P, POSTER_PRESETS[g.p], { ch: P.useMyText ? P.ch : g.ch, shape: "Letter", upper: false, tracking: 0, artFill: true, artMode: "letter", artScale: 100, artX: 0, artY: 0, artDim: 0, fox: 0, foy: 0 }); IM.bg = null; if (IM.subjRaw && IM.subjRaw._lib) { IM.subjRaw = null; IM.subj = null; }
    P.mask = P.fxMode; IM.art = await poolImg(g.art); sync(); render();
  }
  async function usePool(id) {
    const im = await poolImg(id); if (!im) return api.status("Could not load that design — open over http(s) with the assets/pool folder next to graphicforge.js.");
    if (P.artMode === "bg") { IM.bg = im; P.transparent = false; } else if (P.artMode === "subject") { IM.subjRaw = im; P.ko = false; P.autoFit = true; P.fox = P.foy = 0; placeSubject(im); applyKO(); } else { IM.art = im; P.artFill = true; }
    sync(); render();
  }
  async function renderThumbs() {
    const pimgs = await Promise.all(POOL_DESIGNS.map(g => poolImg(g.art))); await Promise.all(POOL_DESIGNS.map(g => document.fonts.load(`800 40px "${POSTER_PRESETS[g.p].font}"`, "A").catch(() => 0)));
    const ims = await Promise.all(GALLERY.map(g => libImg(g.s))); await Promise.all(GALLERY.map(g => document.fonts.load(`800 40px "${POSTER_PRESETS[g.p].font}"`, "A").catch(() => 0)));
    const keep = { ...P }, kT = { ...T }, kS = IM.subj, kB = IM.bg, kL = IM.blend, kA = IM.art; thumb = true; const cells = [], pcells = [];
    try {
      POOL_DESIGNS.forEach((g, i) => { Object.assign(P, keep, POSTER_PRESETS[g.p], { ch: keep.useMyText ? keep.ch : g.ch, shape: "Letter", upper: false, tracking: 0, H: 1350, artFill: true, artScale: 100, artX: 0, artY: 0, artDim: 0 }); IM.art = pimgs[i]; IM.subj = null; IM.bg = null; IM.blend = null; const c = mk(216, 270); draw(c.getContext("2d"), .2, false); c.style.cssText = "position:static;inset:auto;width:100%;height:auto;display:block;border-radius:5px"; pcells.push([g, c]); });
      GALLERY.forEach((g, i) => {
        Object.assign(P, keep, POSTER_PRESETS[g.p], { ch: keep.useMyText ? keep.ch : g.ch, shape: g.shape || "Letter", upper: false, tracking: 0, H: 1350, ko: false, blendTop: false, bright: 100, sat: 100, hue: 0, contrast: 100, mask: keep.fxMode, fitScale: MODE_FIT[keep.fxMode], fox: 0, foy: 0 });
        IM.subj = ims[i]; IM.bg = null; IM.blend = null; if (ims[i]) Object.assign(T, { sx: 540, sy: 648, ss: Math.min(5, .92 * 1350 / ims[i].height, 1080 * .95 / ims[i].width) });
        const c = mk(216, 270); draw(c.getContext("2d"), .2, false); c.style.cssText = "position:static;inset:auto;width:100%;height:auto;display:block;border-radius:5px;" + (P.transparent ? "background:" + CHECK : ""); cells.push([g, c]);
      });
    } finally { Object.assign(P, keep); Object.assign(T, kT); IM.subj = kS; IM.bg = kB; IM.blend = kL; IM.art = kA; thumb = false; }
    gal.innerHTML = ""; const pd = sect("PrAjo design letters — pre-built"), pg = el("div", { className: "gal" }); pcells.forEach(([g, c]) => pg.append(el("button", { title: g.n, onclick: () => applyPool(g) }, c))); pd.append(pg); gal.append(pd);
    const mkGrid = list => { const gr = el("div", { className: "gal" }); list.forEach(([g, c]) => gr.append(el("button", { title: g.n, onclick: () => applyGallery(g) }, c))); return gr; };
    const sd = sect("Streetwear mashups — pre-built"); sd.append(mkGrid(cells.filter(([g]) => g.grp === "sw"))); gal.append(sd);
    const gd = sect("Photo-subject designs", false); gd.append(mkGrid(cells.filter(([g]) => g.grp !== "sw"))); gal.append(gd);
  }
  const poolBox = el("div"); { const pd = sect("PrAjo design pool", false), pg = el("div", { className: "gal" }); poolList().forEach(e => { const im = el("img", { src: e.thumb, alt: e.name }); im.style.cssText = "width:100%;aspect-ratio:3/4;object-fit:cover;display:block;border-radius:4px"; pg.append(el("button", { title: e.name, onclick: () => usePool(e.id) }, im)); }); pd.append(el("p", { className: "hint", textContent: "Pick a design, then choose below how to use it: fill the letters, background, or subject." }), pg); poolBox.append(pd); lib.append(poolBox); }
  const ld = sect("Photo subjects (real cut-outs)", false), lg = el("div", { className: "gal" });
  SUBJECTS.forEach(([n, l]) => { const im = el("img", { src: assetUrl(n), alt: l }); im.style.cssText = "width:100%;aspect-ratio:1;object-fit:contain;display:block"; lg.append(el("button", { title: l, onclick: () => useSubject(n) }, im)); }); ld.append(lg); lib.append(ld);
  let thumbT = 0; document.fonts && document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", () => { clearTimeout(thumbT); thumbT = setTimeout(renderThumbs, 400); });
  const FONTS = allowF([...PRAJO, "Oswald", "Anton", "Bebas Neue", "Poppins", "Cinzel", "Playfair Display", "Montserrat"]);
  const specs = [
    { h: "Art style presets" },
    { t: "btns", b: [["Comic pop-out", () => applyPreset("comic")], ["Gold foil", () => applyPreset("gold")], ["Cyber neon", () => applyPreset("neon")], ["Sunset blend", () => applyPreset("sunset")], ["UV DTF sticker", () => applyPreset("dtf")], ["Temple", () => applyPreset("temple")], ["Royal", () => applyPreset("royal")], ["Midnight", () => applyPreset("midnight")], ["Marble", () => applyPreset("marble")], ["Jade", () => applyPreset("jade")], ["🎲 Variation", randomize]] },
    { h: "PrAjo design pool (fill the letters)" },
    { l: "Use a picked design as", t: "select", k: "artMode", o: [["letter", "Letter fill (self-fits every letter)"], ["bg", "Background"], ["subject", "Subject"]] }, { l: "Fill letters with the design", t: "check", k: "artFill" },
    { l: "Repeat the design inside every letter of a name", t: "check", k: "artEach" }, { l: "Design size %", t: "range", k: "artScale", min: 40, max: 300 }, { l: "Design left / right", t: "range", k: "artX", min: -500, max: 500 }, { l: "Design up / down", t: "range", k: "artY", min: -500, max: 500 }, { l: "Darken design %", t: "range", k: "artDim", min: 0, max: 80 },
    { h: "Letter / name / shape" },
    { l: "Letter or full name", t: "text", k: "ch" }, { l: "Force UPPERCASE", t: "check", k: "upper" },
    { l: "Shape", t: "select", k: "shape", o: ["Letter", "Circle", "Rounded square", "Triangle", "Star", "Heart"] },
    { l: "Font", t: "select", k: "font", o: FONTS },
    { l: "Weight (non-PrAjo fonts)", t: "range", k: "weight", min: 100, max: 900, step: 100 },
    { l: "Letter spacing", t: "range", k: "tracking", min: -20, max: 120 },
    { l: "Scale % (auto-fits the width)", t: "range", k: "size", min: 30, max: 160 },
    { l: "Up / down", t: "range", k: "ly", min: -400, max: 400 },
    { l: "Fill the shape", t: "check", k: "fillOn" }, { l: "Fill style", t: "select", k: "fillStyle", o: [["solid", "Solid color"], ["gold", "Gold foil gradient"], ["rainbow", "Rainbow gradient"], ["chrome", "Chrome gradient"]] }, { l: "Fill color (solid)", t: "color", k: "fill" },
    { l: "Outer stroke width", t: "range", k: "stroke", min: 0, max: 80 }, { l: "Stroke color", t: "color", k: "strokeC" },
    { l: "Drop shadow", t: "range", k: "shadow", min: 0, max: 80 },
        { h: "Canvas & background", closed: true },
    { l: "Canvas", t: "select", k: "H", num: true, o: [[1080, "1:1 square (10×10 in)"], [1350, "4:5 post (8×10 in)"], [1375, "11×14 in print"], [1920, "9:16 story / reel"]] },
    { l: "Transparent background (UV DTF / sticker)", t: "check", k: "transparent" },
    { l: "Die-cut sticker contour (transparent bg only)", t: "range", k: "contour", min: 0, max: 60 }, { l: "Contour color", t: "color", k: "contourC" },
    { l: "Background top", t: "color", k: "bg1" }, { l: "Background bottom", t: "color", k: "bg2" },
    { l: "Background image (optional)", t: "img", k: "bg", store: IM },
    { h: "Subject (any photo / PNG)" },
    { l: "Subject", t: "img", k: "subjRaw", store: IM, on: onNewSubject },
    { l: "Magic background knockout (for JPG / non-transparent photos)", t: "check", k: "ko" }, { l: "Background color to remove", t: "color", k: "koColor" }, { l: "Removal method", t: "select", k: "koMode", o: [["flood", "Edge flood — keeps matching colours inside the art"], ["all", "Remove this colour everywhere"]] },
    { l: "Tolerance", t: "range", k: "koTol", min: 5, max: 120 },
    { t: "btns", b: [["Clear everything (subject, design fill, background)", () => { IM.subjRaw = IM.subj = IM.art = IM.bg = null; P.artFill = false; P.ko = false; sync(); render(); thumbsLater(); }]] },
    { t: "btns", b: [["Sample from top-left corner", sampleCorner], ["Upscale subject ×2", () => { const raw = IM.subjRaw; if (!raw) return api.status("Upload a subject first."); const u = upscale2(raw); if (!u) return api.status("Already large (max 4600 px)."); T.ss /= 2; IM.subjRaw = u; applyKO(); sync(); render(); api.status("Subject is now " + u.width + " × " + u.height); }]] },
    { l: "Subject contrast %", t: "range", k: "contrast", min: 50, max: 180 }, { l: "Subject brightness %", t: "range", k: "bright", min: 50, max: 160 }, { l: "Subject saturation %", t: "range", k: "sat", min: 0, max: 200 }, { l: "Subject hue shift (recolor)", t: "range", k: "hue", min: -180, max: 180 },
    { l: "Auto-fit the subject to the letter (re-adjusts when you change the letter)", t: "check", k: "autoFit" }, { l: "Subject size vs letter %", t: "range", k: "fitScale", min: 40, max: 260 }, { l: "Pop-out height (% down the letter)", t: "range", k: "fitPop", min: 0, max: 100 },
    { t: "btns", b: [["Re-centre subject", () => { P.fox = P.foy = 0; P.fitScale = 118; sync(); render(); }]] },
    { l: "Keep letter holes clear (keeps the letter readable)", t: "check", k: "keepCounters" }, { l: "Letter outline stays in front of the subject", t: "check", k: "frontStroke" }, { l: "Soft shadow where the subject meets the letter", t: "check", k: "shadowOn" }, { l: "Inner edge shading (window depth)", t: "check", k: "edgeShade" }, { l: "Close open letters (C, E, S, U…)", t: "range", k: "closeGap", min: 0, max: 60 },
    { l: "Masking mode", t: "select", k: "mask", o: [["popout", "Pop-out (inside shape + breakout)"], ["clip", "Clip to the shape only"], ["none", "No mask (subject on top)"]] },
    { l: "Pop-out horizon % (everything above it breaks out)", t: "range", k: "horizon", min: 0, max: 100 }, { l: "Pop-out edge softness", t: "range", k: "hsoft", min: 0, max: 30 },
    { t: "btns", b: [["Pop out the top", () => { const g = geo(P.H); pc.fillStyle = "#000"; pc.fillRect(0, 0, 1080, g.top + g.h * .36); render(); }], ["Pop out everything", () => { pc.fillStyle = "#000"; pc.fillRect(0, 0, 1080, 1920); render(); }], ["Clear brush", () => { pc.clearRect(0, 0, 1080, 1920); render(); }]] },
    { l: "Brush size", t: "range", k: "brush", min: 10, max: 260 }, { l: "Brush softness", t: "range", k: "feather", min: 0, max: 40 },
    { h: "Instant blend image", closed: true },
    { l: "Black- or white-background image", t: "img", k: "blend", store: IM, on: im => { T.bs = (W * .8) / im.width; T.bx = W / 2; T.by = P.H / 2; } },
    { t: "btns", b: [["Blend on Black (Screen)", () => { P.bmode = "screen"; sync(); render(); }], ["Blend on White (Multiply)", () => { P.bmode = "multiply"; sync(); render(); }]] },
    { l: "Blend mode", t: "select", k: "bmode", o: [["source-over", "Normal"], ["screen", "Screen — blend on black"], ["multiply", "Multiply — blend on white"], ["overlay", "Overlay"], ["lighten", "Lighten"], ["darken", "Darken"]] },
    { l: "Blend above the shape", t: "check", k: "blendTop" },
    { l: "Move / resize which image?", t: "select", k: "active", o: [["subj", "Subject"], ["blend", "Blend image"]] },
    { h: "Export", closed: true },
    { l: "Export width (300 DPI)", t: "select", k: "expW", num: true, o: [[2160, "2160 px  (2× preview)"], [2400, "2400 px  (8 in)"], [3000, "3000 px  (10 in)"], [3300, "3300 px  (11 in)"], [4000, "4000 px  (13 in · needs lots of memory)"]] },
  ];
  function sync() {
    buildFxBar();
    buildForm(form, P, specs, k => { if (k === "subjRaw" || k === "ko" || k === "koColor" || k === "koTol") applyKO(); if (k === "subjRaw") { sync(); thumbsLater(); } if (k === "mask") { setMode(P.mask); sync(); thumbsLater(); } if (["ch", "upper", "font", "shape", "tracking", "fillStyle", "fill", "strokeC", "stroke", "weight"].includes(k)) thumbsLater(); render(); });
  }
  sync(); renderThumbs().then(() => applyGallery(GALLERY[0]));
  const dims = () => { const w = P.expW, h = Math.round(P.expW * P.H / W); return [w, h]; };
  const modal = el("div", { className: "modal" }), mta = el("textarea", { placeholder: "One name or letter per line…" });
  async function runBatch() {
    const names = mta.value.split("\n").map(s => s.trim()).filter(Boolean); if (!names.length) return; const keep = P.ch, files = [];
    try { for (let i = 0; i < names.length; i++) { api.status(`Rendering ${i + 1} of ${names.length}…`); P.ch = names[i]; const b = await exportBlob(P.expW / W); files.push({ name: `${String(i + 1).padStart(2, "0")}_${slug(names[i])}.png`, data: new Uint8Array(await b.arrayBuffer()) }); await new Promise(r => setTimeout(r)); } }
    finally { P.ch = keep; render(); }
    modal.classList.remove("show"); api.emit(Promise.resolve(makeZip(files)), `poster_batch_${files.length}.zip`, { tool: "poster", count: files.length });
  }
  modal.append(el("div", { className: "box" }, el("h2", { textContent: "Batch names → ZIP" }), el("p", { className: "hint", textContent: "One name or letter per line. Each is rendered with the current look, subject, pop-out mask and export size." }), mta,
    el("div", { className: "btns" }, el("button", { className: "primary", textContent: "Render ZIP", onclick: runBatch }), el("button", { className: "sm", textContent: "Close", onclick: () => modal.classList.remove("show") }))));
  extra.append(el("div", { className: "btns" },
    el("button", { className: "primary", textContent: "Export PNG", onclick: () => { const [w, h] = dims(); api.emit(exportBlob(P.expW / W), `poster_${slug(P.ch)}_${w}x${h}.png`, { tool: "poster", w, h }); } }),
    el("button", { textContent: "Batch names (ZIP)…", onclick: () => modal.classList.add("show") })));
  extra.append(sizeNote);
  extra.append(el("p", { className: "hint", textContent: "Tip: for a photo with a plain background, tick “Magic background knockout” and use “Sample from top-left corner”. Black silhouette → Screen; white silhouette → Multiply." }));
  async function exportBlob(s) { await fonts(); const k = mk(W * s, P.H * s); draw(k.getContext("2d"), s, false); return withDpi(await toBlob(k), 300); }
  const print = () => { const [w, h] = dims(); return { blob: exportBlob(P.expW / W), base: `poster_${slug(P.ch)}_${w}x${h}` }; };
  return { id: "poster", label: "Letter Poster", panel, main: [bar, el("div", { className: "stage" }, wrap)], extraNodes: [modal], render, exportBlob, print, state: () => ({ ...P }) };
}

/* ═════════════════════════ INFOGRAPHIC CARDS ═════════════════════════ */
const THEMES = {
  forest: { n: "Forest Green & Gold", bg1: "#0d3b29", bg2: "#1f5f43", acc: "#e2b94a", acc2: "#fff0b0", card: "#f6ecd2", ink: "#1b2b21", ribbon: "#a7252b" },
  saffron: { n: "Warm Saffron & Red", bg1: "#b43a0b", bg2: "#f08c26", acc: "#ffd54a", acc2: "#fff3bf", card: "#fff5de", ink: "#4a1b0a", ribbon: "#8d1b1b" },
  royal: { n: "Royal Blue", bg1: "#0e2362", bg2: "#2b52bd", acc: "#f2c94c", acc2: "#ffe9a0", card: "#eef3ff", ink: "#10224f", ribbon: "#c0392b" },
};
const SCHEMA = {
  mantra: (s) => [
    { h: "Content" },
    { l: "Website badge (top-left)", t: "text", k: "site" }, { l: "Logo text (used if no logo image)", t: "text", k: "logoText" }, { l: "Logo image", t: "img", k: "logoImg", store: s },
    { l: "Title (ribbon)", t: "text", k: "title" },
    { l: "Mantra (Devanagari / Hindi)", t: "area", k: "mantra" }, { l: "Transliteration (English)", t: "area", k: "translit" },
    { l: "Meaning", t: "area", k: "meaning" }, { l: "Benefits — one per line, optional  icon|text  (use *word* to highlight)", t: "area", k: "benefits" },
    { l: "Hero illustration", t: "img", k: "heroImg", store: s }, { l: "Footer / contact / handle", t: "text", k: "footer" }],
  grid: (s) => [
    { h: "Content" }, { l: "Title", t: "text", k: "title" }, { l: "Subtitle", t: "text", k: "subtitle" }, { l: "Hero image (top-right)", t: "img", k: "heroImg", store: s }, { l: "Bottom banner", t: "text", k: "banner" },
    ...[1, 2, 3, 4, 5, 6].flatMap(i => [{ h: "Card " + i, closed: i > 1 }, { l: "Title", t: "text", k: `c${i}t` }, { l: "Text  (*highlight* keywords)", t: "area", k: `c${i}b` }, { l: "Thumbnail", t: "img", k: `c${i}i`, store: s }])],
};
const DEFAULTS = {
  mantra: { site: "www.yoursite.com", logoText: "PA", title: "Om Namah Shivaya", mantra: "ॐ नमः शिवाय", translit: "Om Namah Shivaya", meaning: "I bow to *Shiva*, the inner Self — the pure, unchanging consciousness within every being.",
    benefits: "☀|Brings *calm* and inner peace\n❂|Reduces stress and *anxiety*\n✦|Improves *focus* and clarity\n♥|Cultivates *gratitude* and balance", footer: "@yourhandle  •  Share with someone who needs this" },
  grid: { title: "6 Simple Daily Habits", subtitle: "Small steps, big change", banner: "Save this post and try one today!",
    c1t: "Wake early", c1b: "Rise before the world and enjoy *quiet time* for yourself.", c2t: "Drink water", c2b: "Start with a glass of *warm water* to refresh the body.",
    c3t: "Move daily", c3b: "Even *10 minutes* of stretching lifts your mood.", c4t: "Breathe deeply", c4b: "Five slow breaths calm the *mind* instantly.",
    c5t: "Eat fresh", c5b: "Choose *home-cooked* seasonal food when you can.", c6t: "Sleep on time", c6b: "A steady *bedtime* is the best medicine." },
};
function bgFrame(c, W, H, th) {
  const g = c.createLinearGradient(0, 0, W * .3, H); g.addColorStop(0, th.bg1); g.addColorStop(1, th.bg2); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = c.createRadialGradient(W * .5, H * .3, 40, W * .5, H * .3, W); r.addColorStop(0, "rgba(255,255,255,.16)"); r.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = r; c.fillRect(0, 0, W, H);
  c.strokeStyle = th.acc; c.lineWidth = 5; rr(c, 14, 14, W - 28, H - 28, 30); c.stroke(); c.lineWidth = 1.5; rr(c, 26, 26, W - 52, H - 52, 22); c.stroke();
}
function pill(c, x, y, w, h, fill, text, col, font, stroke) {
  c.fillStyle = fill; rr(c, x, y, w, h, h / 2); c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3; c.stroke(); }
  block(c, { text, x: x + 18, y: y + 4, w: w - 36, h: h - 8, max: 30, min: 12, lh: 1.1, font, color: col, align: "c", v: "m" });
}
function heroSlot(c, img, x, y, w, h, th, label) {
  c.save(); c.shadowColor = "rgba(0,0,0,.4)"; c.shadowBlur = 24; c.fillStyle = th.card; rr(c, x, y, w, h, 28); c.fill(); c.restore();
  if (img) cover(c, img, x, y, w, h, 28);
  else { c.save(); rr(c, x, y, w, h, 28); c.clip(); const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, shade(th.card, .96)); g.addColorStop(1, shade(th.acc, 1.2)); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = th.acc; c.globalAlpha = .55; c.lineWidth = 3; for (let i = 1; i <= 5; i++) { c.beginPath(); c.arc(x + w / 2, y + h / 2, i * Math.min(w, h) * .09, 0, 7); c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = th.ink; c.globalAlpha = .55; c.font = `600 ${Math.max(14, w * .06)}px sans-serif`; c.textAlign = "center"; c.fillText(label, x + w / 2, y + h - 22); c.restore(); }
  c.strokeStyle = th.acc; c.lineWidth = 6; rr(c, x, y, w, h, 28); c.stroke();
}
function drawMantra(c, W, H, d, th, im, F) {
  const HF = (px) => `800 ${px}px "${F.hf}","Noto Sans Devanagari",serif`, BF = (px, b) => `${b ? 700 : 400} ${px}px "${F.bf}","Noto Sans Devanagari",sans-serif`,
    BI = (px) => `italic 500 ${px}px "${F.bf}","Noto Sans Devanagari",sans-serif`, DV = (px) => `700 ${px}px "Noto Sans Devanagari","${F.bf}",sans-serif`;
  bgFrame(c, W, H, th);
  pill(c, 44, 46, 330, 58, th.acc, d.site, th.ink, (p) => BF(p, true));
  c.fillStyle = th.card; c.strokeStyle = th.acc; c.lineWidth = 5; c.beginPath(); c.arc(W - 100, 100, 58, 0, 7); c.fill(); c.stroke();
  if (im.logoImg) { c.save(); c.beginPath(); c.arc(W - 100, 100, 52, 0, 7); c.clip(); cover(c, im.logoImg, W - 152, 48, 104, 104, 0); c.restore(); }
  else block(c, { text: d.logoText, x: W - 146, y: 70, w: 92, h: 60, max: 40, min: 14, lh: 1, font: HF, color: th.ink, align: "c", v: "m" });
  const rx = 150, ry = 150, rw = W - 300, rh = 110, dk = shade(th.ribbon, .65);
  c.fillStyle = dk; [[rx - 48, 1], [rx + rw + 48, -1]].forEach(([ex, dir]) => { c.beginPath(); c.moveTo(ex, ry + 24); c.lineTo(ex - dir * -80, ry + 24); c.lineTo(ex - dir * -80, ry + rh + 24); c.lineTo(ex, ry + rh + 24); c.lineTo(ex - dir * -22, ry + rh / 2 + 24); c.closePath(); c.fill(); });
  const rg = c.createLinearGradient(0, ry, 0, ry + rh); rg.addColorStop(0, shade(th.ribbon, 1.15)); rg.addColorStop(1, shade(th.ribbon, .85)); c.fillStyle = rg; c.fillRect(rx, ry, rw, rh);
  c.strokeStyle = th.acc; c.lineWidth = 3; c.beginPath(); c.moveTo(rx, ry + 8); c.lineTo(rx + rw, ry + 8); c.moveTo(rx, ry + rh - 8); c.lineTo(rx + rw, ry + rh - 8); c.stroke();
  block(c, { text: d.title, x: rx + 30, y: ry + 12, w: rw - 60, h: rh - 24, max: 64, min: 20, lh: 1.05, font: HF, color: "#fff", hl: th.acc2, align: "c", v: "m" });
  const lx = 44, lw = 616, y1 = 320, bot = H - 125;
  // scroll
  const sy = y1, sh = 270; c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 18; c.fillStyle = th.card; rr(c, lx + 18, sy, lw - 36, sh, 14); c.fill(); c.restore();
  c.setLineDash([10, 7]); c.strokeStyle = th.acc; c.lineWidth = 2.5; rr(c, lx + 60, sy + 14, lw - 120, sh - 28, 10); c.stroke(); c.setLineDash([]);
  [lx, lx + lw - 44].forEach(x => { const g = c.createLinearGradient(x, 0, x + 44, 0); g.addColorStop(0, shade(th.card, .78)); g.addColorStop(.5, shade(th.card, 1.05)); g.addColorStop(1, shade(th.card, .78)); c.fillStyle = g; rr(c, x, sy - 10, 44, sh + 20, 22); c.fill(); c.strokeStyle = th.acc; c.lineWidth = 3; c.stroke(); });
  block(c, { text: d.mantra, x: lx + 80, y: sy + 28, w: lw - 160, h: sh * .5, max: 92, min: 28, lh: 1.5, font: DV, color: th.ribbon, align: "c", v: "m" });
  block(c, { text: d.translit, x: lx + 80, y: sy + sh * .62, w: lw - 160, h: sh * .3, max: 38, min: 16, lh: 1.25, font: BI, color: th.ink, align: "c", v: "m" });
  // meaning
  const my = y1 + sh + 46, mh = 200; c.fillStyle = th.card; rr(c, lx, my, lw, mh, 22); c.fill(); c.strokeStyle = th.acc; c.lineWidth = 4; c.stroke();
  pill(c, lx + 26, my - 20, 170, 40, th.ribbon, "MEANING", "#fff", (p) => BF(p, true), th.acc);
  block(c, { text: d.meaning, x: lx + 28, y: my + 28, w: lw - 56, h: mh - 40, max: 34, min: 15, lh: 1.3, font: BF, color: th.ink, hl: th.ribbon, align: "l", v: "m" });
  // benefits
  const by = my + mh + 46, bh = bot - by; c.fillStyle = th.card; rr(c, lx, by, lw, bh, 22); c.fill(); c.strokeStyle = th.acc; c.lineWidth = 4; c.stroke();
  pill(c, lx + 26, by - 20, 190, 40, th.ribbon, "BENEFITS", "#fff", (p) => BF(p, true), th.acc);
  const rows = String(d.benefits || "").split("\n").map(s => s.trim()).filter(Boolean).slice(0, 6), icons = ["✦", "❂", "☀", "♥", "✿", "☯"], rh2 = Math.min(84, (bh - 44) / Math.max(rows.length, 1));
  rows.forEach((r, i) => { let ic = icons[i % icons.length], tx = r; const m = r.match(/^(.{1,3}?)\s*\|\s*(.*)$/); if (m) { ic = m[1]; tx = m[2]; }
    const cy = by + 32 + rh2 * i + rh2 / 2; c.fillStyle = th.acc; c.beginPath(); c.arc(lx + 50, cy, Math.min(26, rh2 * .38), 0, 7); c.fill();
    block(c, { text: ic, x: lx + 24, y: cy - 20, w: 52, h: 40, max: 28, min: 12, lh: 1, font: (p) => `700 ${p}px "Noto Sans Devanagari",sans-serif`, color: th.ink, align: "c", v: "m" });
    block(c, { text: tx, x: lx + 92, y: cy - rh2 / 2 + 4, w: lw - 120, h: rh2 - 8, max: 30, min: 13, lh: 1.2, font: BF, color: th.ink, hl: th.ribbon, align: "l", v: "m" }); });
  // hero + footer
  heroSlot(c, im.heroImg, 690, y1, 346, bot - y1, th, "Hero illustration");
  pill(c, 44, H - 100, W - 88, 62, th.acc, d.footer, th.ink, (p) => BF(p, true));
}
function drawGrid(c, W, H, d, th, im, F) {
  const HF = (px) => `800 ${px}px "${F.hf}","Noto Sans Devanagari",serif`, BF = (px, b) => `${b ? 700 : 400} ${px}px "${F.bf}","Noto Sans Devanagari",sans-serif`;
  bgFrame(c, W, H, th);
  block(c, { text: String(d.title || "").toUpperCase(), x: 56, y: 64, w: 600, h: 180, max: 96, min: 28, lh: 1.02, font: HF, color: th.acc2, align: "l", v: "m", ext: { n: 9, color: shade(th.acc, .45) } });
  const sub = String(d.subtitle || ""); c.font = BF(30, true); const sw = Math.min(600, c.measureText(sub).width + 70);
  if (sub) pill(c, 56, 256, sw, 54, th.ribbon, sub, "#fff", (p) => BF(p, true), th.acc);
  heroSlot(c, im.heroImg, 690, 46, 346, 264, th, "Hero image");
  const gy = 336, gb = H - 128, gap = 20, cw = (W - 80 - gap) / 2, ch = (gb - gy - gap * 2) / 3;
  for (let i = 0; i < 6; i++) {
    const n = i + 1, x = 40 + (i % 2) * (cw + gap), y = gy + Math.floor(i / 2) * (ch + gap);
    c.save(); c.shadowColor = "rgba(0,0,0,.3)"; c.shadowBlur = 14; c.shadowOffsetY = 5; c.fillStyle = th.card; rr(c, x, y, cw, ch, 22); c.fill(); c.restore();
    c.strokeStyle = th.acc; c.lineWidth = 3; rr(c, x, y, cw, ch, 22); c.stroke();
    c.fillStyle = th.ribbon; c.beginPath(); c.arc(x + 46, y + 46, 30, 0, 7); c.fill(); c.strokeStyle = th.acc; c.lineWidth = 4; c.stroke();
    block(c, { text: String(n), x: x + 16, y: y + 22, w: 60, h: 48, max: 36, min: 14, lh: 1, font: HF, color: "#fff", align: "c", v: "m" });
    block(c, { text: String(d[`c${n}t`] || "").toUpperCase(), x: x + 92, y: y + 14, w: cw - 112, h: 64, max: 30, min: 14, lh: 1.1, font: HF, color: th.ink, align: "l", v: "m" });
    const ts = Math.min(150, ch - 100), tx = x + cw - 18 - ts, ty = y + ch - 16 - ts;
    if (im[`c${n}i`]) { cover(c, im[`c${n}i`], tx, ty, ts, ts, 20); } else { c.fillStyle = shade(th.card, .92); rr(c, tx, ty, ts, ts, 20); c.fill(); c.fillStyle = th.acc; c.globalAlpha = .5; c.font = `800 ${ts * .5}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(n), tx + ts / 2, ty + ts / 2); c.globalAlpha = 1; }
    c.strokeStyle = th.acc; c.lineWidth = 3; rr(c, tx, ty, ts, ts, 20); c.stroke();
    block(c, { text: d[`c${n}b`], x: x + 20, y: y + 88, w: cw - ts - 62, h: ch - 104, max: 26, min: 12, lh: 1.28, font: BF, color: th.ink, hl: th.ribbon, align: "l", v: "t" });
  }
  pill(c, 40, H - 110, W - 80, 70, th.acc, d.banner, th.ink, (p) => BF(p, true));
}
function norm(o) {
  const r = {};
  for (const [k, v] of Object.entries(o || {})) {
    if (k === "cards" && Array.isArray(v)) v.forEach((c, i) => { if (c.title != null) r[`c${i + 1}t`] = c.title; const b = c.body ?? c.text; if (b != null) r[`c${i + 1}b`] = b; });
    else if (k === "benefits" && Array.isArray(v)) r.benefits = v.join("\n");
    else r[k] = String(v).replace(/\\n/g, "\n");
  }
  return r;
}

function InfoTool(api, store) {
  const W = 1080;
  const S = Object.assign({ tpl: "mantra", theme: "forest", hf: "PrAjo Bubble", bf: "Poppins", H: 1350, x2: true, data: { mantra: { ...DEFAULTS.mantra }, grid: { ...DEFAULTS.grid } } }, store.get("info") || {});
  { const ok = f => !FONT_ALLOW || /^PrAjo /.test(f) || FONT_ALLOW.includes(f); if (!ok(S.hf)) S.hf = "PrAjo Bubble"; if (!ok(S.bf)) S.bf = FONT_ALLOW[0] || "PrAjo Round"; }
  S.data = { mantra: { ...DEFAULTS.mantra, ...(S.data.mantra || {}) }, grid: { ...DEFAULTS.grid, ...(S.data.grid || {}) } };
  const IMS = { mantra: {}, grid: {} };
  let batch = [];
  const cv = el("canvas", { width: W, height: S.H }), wrap = el("div", { className: "wrap" }, cv); wrap.style.aspectRatio = `${W}/${S.H}`;
  const panel = el("div"), look = el("div"), fields = el("div"), presetBox = el("div");
  panel.append(look, fields, presetBox);
  const bar = el("div", { className: "bar" }), tb = {};
  [["mantra", "A · Mantra & Benefits"], ["grid", "B · Numbered Grid 1–6"]].forEach(([k, l]) => { tb[k] = el("button", { textContent: l, className: k === S.tpl ? "on" : "", onclick: () => { S.tpl = k; Object.entries(tb).forEach(([kk, b]) => b.classList.toggle("on", kk === k)); buildFields(); render(); persist(); } }); bar.append(tb[k]); });
  const modal = el("div", { className: "modal" }), mta = el("textarea", { placeholder: "Paste a JSON array or CSV…" }), mmsg = el("p", { className: "hint" });
  modal.append(el("div", { className: "box" }, el("h2", { textContent: "Bulk import" }),
    el("p", { className: "hint", textContent: "Paste a JSON array (or CSV with a header row). Each item is one card. Use the field names of the current template (e.g. title, mantra, c1t, c1b …) or cards:[{title,body}]." }), mta, mmsg,
    el("div", { className: "btns" },
      el("button", { className: "sm", textContent: "Insert sample", onclick: () => { mta.value = JSON.stringify(S.tpl === "grid" ? [{ title: "6 Tips for Calm", subtitle: "Try one today", banner: "Save & share", cards: [{ title: "Breathe", body: "Slow *deep* breaths." }, { title: "Walk", body: "A *10 min* stroll." }] }, { title: "6 Tips for Focus", cards: [{ title: "Plan", body: "Write *3 goals*." }] }] : [{ title: "Om Namah Shivaya", mantra: "ॐ नमः शिवाय", translit: "Om Namah Shivaya", meaning: "I bow to *Shiva*." }, { title: "Gayatri Mantra", mantra: "ॐ भूर्भुवः स्वः", translit: "Om Bhur Bhuvah Svaha", meaning: "We meditate on *divine light*." }], null, 1); } }),
      el("button", { className: "primary", textContent: "Load", onclick: () => { try { loadBatch(mta.value); modal.classList.remove("show"); } catch (e) { mmsg.textContent = "Could not read that: " + e.message; } } }),
      el("button", { className: "sm", textContent: "Close", onclick: () => modal.classList.remove("show") }))));
  function loadBatch(txt) {
    const t = txt.trim(); let arr = t[0] === "[" || t[0] === "{" ? JSON.parse(t) : parseCSV(t); if (!Array.isArray(arr)) arr = [arr];
    batch = arr.map(norm); if (!batch.length) throw new Error("nothing found");
    Object.assign(S.data[S.tpl], batch[0]); buildFields(); render(); persist(); status(`${batch.length} card${batch.length > 1 ? "s" : ""} loaded. First one is in the form; "Batch export" downloads all.`);
  }
  bar.append(el("span", { className: "sp" }), el("button", { className: "sm", textContent: "Bulk import…", onclick: () => modal.classList.add("show") }),
    el("button", { className: "sm", textContent: "Batch export ZIP", onclick: () => batchExport() }), el("button", { className: "primary", textContent: "Export PNG", onclick: () => exportOne() }));
  let status = t => api.status(t);
  const lookSpecs = [{ h: "Look" },
    { l: "Color theme", t: "select", k: "theme", o: Object.entries(THEMES).map(([k, v]) => [k, v.n]) },
    { l: "Heading font", t: "select", k: "hf", o: allowF([...PRAJO, "Cinzel", "Oswald", "Poppins", "Playfair Display", "Anton"]) },
    { l: "Body font", t: "select", k: "bf", o: allowF(["Poppins", "PrAjo Round", "PrAjo Kids", "Noto Sans Devanagari", "Playfair Display", "Oswald", "Manrope", "Fraunces"]) },
    { l: "Canvas size", t: "select", k: "H", num: true, o: [[1350, "1080 × 1350  (4:5 post)"], [1920, "1080 × 1920  (story / reel)"]] },
    { l: "Export at 2× pixel density", t: "check", k: "x2" }];
  buildForm(look, S, lookSpecs, k => { if (k === "H") { cv.height = S.H; wrap.style.aspectRatio = `${W}/${S.H}`; } render(); persist(); });
  function buildFields() { buildForm(fields, S.data[S.tpl], SCHEMA[S.tpl](IMS[S.tpl]), () => { render(); persist(); }); }
  buildFields();
  // presets
  const PK = "presets", pname = el("input", { type: "text", placeholder: "Preset name (e.g. My brand)" }), psel = el("select");
  function refPresets() { const p = store.get(PK) || {}; psel.innerHTML = ""; Object.keys(p).forEach(n => psel.append(el("option", { value: n, textContent: n }))); }
  presetBox.append(el("h2", { textContent: "Saved presets (brand, theme, text, logos)" }), pname,
    el("div", { className: "btns" }, el("button", { className: "sm", textContent: "Save preset", onclick: () => { const n = pname.value.trim(); if (!n) return status("Give the preset a name."); const p = store.get(PK) || {}, logos = {};
      for (const t of ["mantra", "grid"]) for (const k in IMS[t]) { const im = IMS[t][k]; if (im && im._src && im._src.length < 700000) logos[t + "." + k] = im._src; }
      p[n] = { S: { ...S, data: JSON.parse(JSON.stringify(S.data)) }, logos }; if (!store.set(PK, p)) status("Browser storage is full — preset too large."); else { refPresets(); psel.value = n; status("Preset saved."); } } })), psel,
    el("div", { className: "btns" }, el("button", { className: "sm", textContent: "Load", onclick: async () => { const p = (store.get(PK) || {})[psel.value]; if (!p) return; Object.assign(S, p.S); IMS.mantra = {}; IMS.grid = {};
      for (const [k, src] of Object.entries(p.logos || {})) { const [t, kk] = k.split("."); IMS[t][kk] = await dataImg(src); }
      buildForm(look, S, lookSpecs, k => { if (k === "H") { cv.height = S.H; wrap.style.aspectRatio = `${W}/${S.H}`; } render(); persist(); }); cv.height = S.H; wrap.style.aspectRatio = `${W}/${S.H}`;
      Object.entries(tb).forEach(([kk, b]) => b.classList.toggle("on", kk === S.tpl)); buildFields(); render(); persist(); status("Preset loaded."); } }),
      el("button", { className: "sm", textContent: "Delete", onclick: () => { const p = store.get(PK) || {}; delete p[psel.value]; store.set(PK, p); refPresets(); } })));
  refPresets();
  const persist = () => store.set("info", S);
  async function fontsReady() { await Promise.all([`800 40px "${S.hf}"`, `700 40px "${S.bf}"`, `400 40px "${S.bf}"`, `italic 500 40px "${S.bf}"`, `700 40px "Noto Sans Devanagari"`, `400 40px "Noto Sans Devanagari"`].map(f => document.fonts.load(f, "Aa अ").catch(() => 0))); }
  async function paintCard(data, tpl, s) {
    await fontsReady(); const k = mk(W * s, S.H * s), c = k.getContext("2d"); c.scale(s, s);
    (tpl === "mantra" ? drawMantra : drawGrid)(c, W, S.H, data, THEMES[S.theme], IMS[tpl], { hf: S.hf, bf: S.bf }); return k;
  }
  let busy = 0;
  async function render() { const t = ++busy; const k = await paintCard(S.data[S.tpl], S.tpl, 1); if (t !== busy) return; const c = cv.getContext("2d"); c.clearRect(0, 0, W, S.H); c.drawImage(k, 0, 0); }
  const exportOne = async () => { const s = S.x2 ? 2 : 1, b = await withDpi(await toBlob(await paintCard(S.data[S.tpl], S.tpl, s)), 300); api.emit(Promise.resolve(b), `${S.tpl}_${slug(S.data[S.tpl].title)}_${W * s}x${S.H * s}.png`, { tool: "infographic", template: S.tpl }); };
  async function batchExport() {
    if (!batch.length) return status("Use “Bulk import…” first to load several cards.");
    const s = S.x2 ? 2 : 1, files = [];
    for (let i = 0; i < batch.length; i++) { status(`Rendering ${i + 1} of ${batch.length}…`); const d = { ...S.data[S.tpl], ...batch[i] }, b = await withDpi(await toBlob(await paintCard(d, S.tpl, s)), 300);
      files.push({ name: `${String(i + 1).padStart(2, "0")}_${slug(d.title)}.png`, data: new Uint8Array(await b.arrayBuffer()) }); await new Promise(r => setTimeout(r)); }
    api.emit(Promise.resolve(makeZip(files)), `${S.tpl}_batch_${files.length}.zip`, { tool: "infographic", template: S.tpl, count: files.length }); status(`Zipped ${files.length} cards.`);
  }
  const print = () => { const s = S.x2 ? 2 : 1; return { blob: (async () => withDpi(await toBlob(await paintCard(S.data[S.tpl], S.tpl, s)), 300))(), base: `${S.tpl}_${slug(S.data[S.tpl].title)}_${W * s}x${S.H * s}` }; };
  return { id: "info", label: "Infographic Cards", panel, main: [bar, el("div", { className: "stage" }, wrap)], extraNodes: [modal], render, exportBlob: async (s = 2) => withDpi(await toBlob(await paintCard(S.data[S.tpl], S.tpl, s)), 300), print, state: () => JSON.parse(JSON.stringify(S)) };
}

/* ═════════════════════════ DUAL-LIGHT PHOTO FX ═════════════════════════ */
const FX_DEF = { style: "blend", mode: "color", ang: 0, int: 100, use3: false, c3: "#a020f0", acc: "#7a2cff", accA: 25, ax: 75, ay: 25, mono: false, glow: 30, glowR: 26, vig: 60, grain: 20, bright: 78, cont: 140 };
const FX_PRESETS = [
  { n: "Crimson ▸ Indigo", c1: "#ff1744", c2: "#3d2bff" },
  { n: "Pink ▸ Cyan", c1: "#ff2d95", c2: "#18e0ff", acc: "#18e0ff" },
  { n: "Orange ▸ Teal", c1: "#ff7a18", c2: "#0aa6a6", ang: 20, acc: "#0aa6a6" },
  { n: "Gold ▸ Violet", c1: "#ffc13b", c2: "#7a2cff", ang: 160 },
  { n: "Magenta ▸ Blue (vertical)", c1: "#ff1fd2", c2: "#1f4bff", ang: 90 },
  { n: "Lime ▸ Purple", c1: "#b6ff1f", c2: "#8a1fff", acc: "#b6ff1f" },
  { n: "Fire", c1: "#ff2a00", c2: "#ffd000", ang: 90, use3: true, c3: "#ff7a00", acc: "#ff2a00" },
  { n: "Ice", c1: "#9be8ff", c2: "#2b46ff", ang: 180 },
  { n: "Sunset", c1: "#ff6b2b", c2: "#d61fff", ang: 45, use3: true, c3: "#ff2d6a" },
  { n: "Emerald ▸ Gold", c1: "#00e08a", c2: "#ffd24a", acc: "#00e08a" },
  { n: "Red ▸ Blue soft", c1: "#ff1a3c", c2: "#2a2aff", mode: "soft-light", mono: true, vig: 70, glow: 45 },
  { n: "Neon tri-colour", c1: "#ff2d95", c2: "#18e0ff", use3: true, c3: "#7a2cff", glow: 45 },
  { n: "Cyber overlay", c1: "#00f0ff", c2: "#ff00aa", mode: "overlay", mono: true, ang: 30, glow: 50, acc: "#ff00aa" },
  { n: "Map · Magenta/Cyan", style: "map", c1: "#ff1fd2", c2: "#18e0ff", glow: 30 },
  { n: "Map · Fire", style: "map", c1: "#ff2a00", c2: "#ffd000", glow: 30 },
  { n: "Map · Ocean", style: "map", c1: "#0a3cff", c2: "#18e0ff", glow: 30 },
];
const hexRGB = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
let NOISE = null;
const noise = () => NOISE || (NOISE = (() => { const k = mk(160, 160), x = k.getContext("2d"), d = x.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return k; })());
function PhotoFx(api) {
  const W = 1080, P = { ...FX_DEF, ...FX_PRESETS[0], bgC: "#05030a", H: 1350, expW: 2160, lights: [], lightMode: "color" };
  const IM = { photo: null }, T = { x: 0, y: 0, s: 1 }, SAMPLES = [["sw:bear-boombox", "Bear + boombox"], ["sw:koi-dragon", "Koi dragon"], ["f_happy", "Golden retriever"], ["owl", "Snowy owl"], ["penguin", "Penguin"], ["rabbit", "Rabbit"], ["butterfly", "Monarch"], ["sun", "Sunflower"]];
  const cv = el("canvas", { width: W, height: P.H }), wrap = el("div", { className: "wrap" }, cv); wrap.style.aspectRatio = `${W}/${P.H}`; wrap.style.background = "#000";
  const panel = el("div"), gal = el("div"), lightBox = el("div"), smp = el("div"), form = el("div"), extra = el("div"); panel.append(gal, lightBox, smp, form, extra);
  const bar = el("div", { className: "bar" }, el("span", { className: "st", textContent: "Drag the photo to reposition, mouse wheel zooms. Pick a look in the Variations grid, then fine-tune on the left." }));
  function lut() {
    const st = P.use3 ? [[0, [0, 0, 0]], [.3, hexRGB(P.c1)], [.6, hexRGB(P.c3)], [.85, hexRGB(P.c2)], [1, hexRGB(P.c2).map(v => (v + 255) / 2)]] : [[0, [0, 0, 0]], [.4, hexRGB(P.c1)], [.8, hexRGB(P.c2)], [1, hexRGB(P.c2).map(v => (v + 255) / 2)]], L = new Uint8ClampedArray(768);
    for (let i = 0; i < 256; i++) { const t = i / 255; let j = 1; while (j < st.length - 1 && t > st[j][0]) j++; const [t0, a] = st[j - 1], [t1, b] = st[j], f = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); for (let k = 0; k < 3; k++) L[i * 3 + k] = a[k] + (b[k] - a[k]) * f; }
    return L;
  }
  function compose(c, s) {
    const H = P.H, k = mk(W * s, H * s), b = k.getContext("2d"); b.scale(s, s);
    b.fillStyle = P.bgC; b.fillRect(0, 0, W, H);
    if (IM.photo) { const im = IM.photo, kk = Math.max(W / im.width, H / im.height) * T.s, w = im.width * kk, h = im.height * kk; b.save(); b.imageSmoothingQuality = "high"; b.filter = `${P.mono ? "grayscale(1) " : ""}brightness(${P.bright}%) contrast(${P.cont}%)`; b.drawImage(im, W / 2 + T.x - w / 2, H / 2 + T.y - h / 2, w, h); b.restore(); }
    if (P.style === "map") {
      const d = b.getImageData(0, 0, k.width, k.height), a = d.data, L = lut(), m = P.int / 100;
      for (let i = 0; i < a.length; i += 4) { const y = (a[i] * .299 + a[i + 1] * .587 + a[i + 2] * .114) | 0; for (let q = 0; q < 3; q++) a[i + q] += (L[y * 3 + q] - a[i + q]) * m; }
      b.putImageData(d, 0, 0);
    } else if (P.int > 0) {
      const r = P.ang * Math.PI / 180, dx = Math.cos(r), dy = Math.sin(r), Ln = Math.abs(W * dx) + Math.abs(H * dy), cx = W / 2, cy = H / 2;
      const gr = b.createLinearGradient(cx - dx * Ln / 2, cy - dy * Ln / 2, cx + dx * Ln / 2, cy + dy * Ln / 2); gr.addColorStop(0, P.c1); if (P.use3) gr.addColorStop(.5, P.c3); gr.addColorStop(1, P.c2);
      b.save(); b.globalCompositeOperation = P.mode; b.globalAlpha = P.int / 100; b.fillStyle = gr; b.fillRect(0, 0, W, H); b.restore();
    }
    for (const L of P.lights) { const [r, g, bl] = hexRGB(L.c), rg = b.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r); rg.addColorStop(0, `rgba(${r},${g},${bl},${L.a / 100})`); rg.addColorStop(.6, `rgba(${r},${g},${bl},${L.a / 200})`); rg.addColorStop(1, `rgba(${r},${g},${bl},0)`); b.save(); b.globalCompositeOperation = P.lightMode; b.fillStyle = rg; b.fillRect(0, 0, W, H); b.restore(); }
    if (P.accA > 0) { const rg = b.createRadialGradient(W * P.ax / 100, H * P.ay / 100, 0, W * P.ax / 100, H * P.ay / 100, W * .7), [r, g, bl] = hexRGB(P.acc); rg.addColorStop(0, `rgba(${r},${g},${bl},${P.accA / 100})`); rg.addColorStop(1, `rgba(${r},${g},${bl},0)`); b.save(); b.globalCompositeOperation = "screen"; b.fillStyle = rg; b.fillRect(0, 0, W, H); b.restore(); }
    if (P.vig > 0) { const rg = b.createRadialGradient(W / 2, H * .45, W * .25, W / 2, H * .5, Math.max(W, H) * .75); rg.addColorStop(0, "rgba(0,0,0,0)"); rg.addColorStop(1, `rgba(0,0,0,${P.vig / 100})`); b.fillStyle = rg; b.fillRect(0, 0, W, H); }
    c.drawImage(k, 0, 0);
    if (P.glow > 0) { c.save(); c.filter = `blur(${P.glowR * s}px)`; c.globalCompositeOperation = "screen"; c.globalAlpha = P.glow / 100; c.drawImage(k, 0, 0); c.restore(); }
    if (P.grain > 0) { c.save(); c.scale(s, s); c.globalCompositeOperation = "overlay"; c.globalAlpha = P.grain / 100 * .4; c.fillStyle = c.createPattern(noise(), "repeat"); c.fillRect(0, 0, W, H); c.restore(); }
  }
  let busy = 0;
  function render() { const t = ++busy; requestAnimationFrame(() => { if (t !== busy) return; if (cv.height !== P.H) { cv.height = P.H; wrap.style.aspectRatio = `${W}/${P.H}`; } const c = cv.getContext("2d"); c.clearRect(0, 0, W, P.H); compose(c, 1); P.lights.forEach((L, i) => { c.save(); c.strokeStyle = i === sel ? "#fff" : "rgba(255,255,255,.55)"; c.lineWidth = i === sel ? 3 : 2; c.beginPath(); c.arc(L.x, L.y, 16, 0, 7); c.stroke(); c.fillStyle = L.c; c.beginPath(); c.arc(L.x, L.y, 9, 0, 7); c.fill(); c.restore(); }); }); }
  let thT = 0; const thumbsLater = () => { clearTimeout(thT); thT = setTimeout(thumbs, 250); };
  function thumbs() {
    const keep = { ...P }, cells = [];
    try { FX_PRESETS.forEach((p, i) => { Object.assign(P, keep, FX_DEF, p, { bgC: keep.bgC }); const c = mk(194, 243); compose(c.getContext("2d"), .18); c.style.cssText = "position:static;inset:auto;width:100%;height:auto;display:block;border-radius:5px"; cells.push([p, c]); }); } finally { Object.assign(P, keep); }
    gal.innerHTML = ""; const gd = sect("Variations — click one"), g = el("div", { className: "gal" }); g.style.gridTemplateColumns = "repeat(4,1fr)";
    cells.forEach(([p, c]) => g.append(el("button", { title: p.n, onclick: () => { Object.assign(P, FX_DEF, p); sync(); render(); } }, c))); gd.append(g);
    gd.append(el("div", { className: "btns" }, el("button", { className: "sm", textContent: "🎲 Random look", onclick: randomize }), el("button", { className: "sm", textContent: "Export all variations (ZIP)", onclick: exportAll }))); gal.append(gd);
  }
  function randomize() {
    const h = () => Math.floor(Math.random() * 360), hsl = (a, l = 55) => { const c = mk(1, 1).getContext("2d"); c.fillStyle = `hsl(${a} 100% ${l}%)`; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return "#" + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, "0")).join(""); };
    const a = h(); Object.assign(P, FX_DEF, { c1: hsl(a), c2: hsl((a + 120 + Math.random() * 120) % 360), acc: hsl((a + 200) % 360), ang: [0, 20, 45, 90, 135, 160, 180][Math.random() * 7 | 0], mode: ["color", "color", "soft-light", "overlay"][Math.random() * 4 | 0], mono: Math.random() < .4, glow: 25 + Math.random() * 30 | 0 }); sync(); render();
  }
  async function exportAll() {
    if (!IM.photo) return api.status("Load a photo first."); const keep = { ...P }, files = [], s = P.expW / W;
    try { for (let i = 0; i < FX_PRESETS.length; i++) { api.status(`Rendering ${i + 1} of ${FX_PRESETS.length}…`); Object.assign(P, keep, FX_DEF, FX_PRESETS[i], { bgC: keep.bgC }); const b = await exportBlob(s); files.push({ name: `${String(i + 1).padStart(2, "0")}_${slug(FX_PRESETS[i].n)}.png`, data: new Uint8Array(await b.arrayBuffer()) }); await new Promise(r => setTimeout(r)); } } finally { Object.assign(P, keep); render(); }
    api.emit(Promise.resolve(makeZip(files)), `dual-light_variations_${files.length}.zip`, { tool: "fx", count: files.length });
  }
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * P.H }; };
  let drag = null, sel = -1, armed = null, moved = false;
  const PALETTE = ["#ff1744", "#ff2d95", "#ff7a18", "#ffc13b", "#b6ff1f", "#00e08a", "#18e0ff", "#2b6bff", "#3d2bff", "#7a2cff", "#ff1fd2", "#ffffff"];
  function addLight(c, x, y) { P.lights.push({ x, y, c, r: W * .38, a: 90 }); sel = P.lights.length - 1; armed = null; buildLights(); render(); thumbsLater(); }
  function buildLights() {
    lightBox.innerHTML = ""; const lb = sect("Drag a colour onto the photo");
    const row = el("div", { className: "btns" }); row.style.gap = "6px";
    const chip = (c) => { const d = el("div", { title: c + " — drag onto the photo, or click then click the photo", draggable: true }); d.style.cssText = `width:26px;height:26px;border-radius:50%;background:${c};border:2px solid ${armed === c ? "#fff" : "var(--gf-line)"};cursor:grab`; d.ondragstart = e => { e.dataTransfer.setData("text/plain", c); e.dataTransfer.effectAllowed = "copy"; }; d.onclick = () => { armed = armed === c ? null : c; api.status(armed ? "Now click the photo to drop " + c : "Cancelled"); buildLights(); }; return d; };
    PALETTE.forEach(c => row.append(chip(c))); lb.append(row);
    const pick = el("input", { type: "color", value: P.pick || "#ff1744" }), cr = el("div", { className: "row" }); cr.style.marginTop = "8px"; const holder = el("div"); holder.append(chip(pick.value));
    pick.oninput = () => { P.pick = pick.value; holder.innerHTML = ""; holder.append(chip(pick.value)); }; cr.append(pick, holder, el("span", { className: "st", textContent: "← pick any colour, then drag the dot" })); lb.append(cr);
    lb.append(el("p", { className: "hint", textContent: "Drop as many as you like. Drag a dropped light to move it; Shift + wheel resizes the selected one." }));
    P.lights.forEach((L, i) => {
      const r = el("div", { className: "row" }); r.style.cssText = "margin:4px 0;padding:4px;border:1px solid " + (i === sel ? "var(--gf-accent)" : "var(--gf-line)") + ";border-radius:7px";
      const col = el("input", { type: "color", value: L.c }); col.oninput = () => { L.c = col.value; render(); thumbsLater(); };
      const sz = el("input", { type: "range", min: 80, max: 1000, value: L.r, title: "size" }); sz.oninput = () => { L.r = +sz.value; render(); };
      const st = el("input", { type: "range", min: 5, max: 100, value: L.a, title: "strength" }); st.oninput = () => { L.a = +st.value; render(); };
      const del = el("button", { className: "sm", textContent: "✕", onclick: () => { P.lights.splice(i, 1); sel = -1; buildLights(); render(); thumbsLater(); } });
      r.onclick = e => { if (e.target.tagName !== "INPUT" && e.target.tagName !== "BUTTON") { sel = i; buildLights(); render(); } }; r.append(col, sz, st, del); lb.append(r);
    });
    if (P.lights.length) lb.append(el("div", { className: "btns" }, el("button", { className: "sm", textContent: "Clear dropped colours", onclick: () => { P.lights = []; sel = -1; buildLights(); render(); thumbsLater(); } })));
    lightBox.append(lb);
  }
  buildLights();
  wrap.addEventListener("dragover", e => e.preventDefault());
  wrap.addEventListener("drop", e => { e.preventDefault(); const c = e.dataTransfer.getData("text/plain"); if (/^#[0-9a-f]{6}$/i.test(c)) { const p = pt(e); addLight(c, p.x, p.y); } });
  cv.onpointerdown = e => {
    const p = pt(e); cv.setPointerCapture(e.pointerId); moved = false;
    if (armed) { addLight(armed, p.x, p.y); return; }
    const hit = P.lights.map((L, i) => [Math.hypot(L.x - p.x, L.y - p.y), i]).filter(([d, i]) => d < Math.max(40, P.lights[i].r * .25)).sort((a, b) => a[0] - b[0])[0];
    if (hit) { sel = hit[1]; const L = P.lights[sel]; drag = { light: sel, dx: p.x - L.x, dy: p.y - L.y }; buildLights(); render(); } else drag = { dx: p.x - T.x, dy: p.y - T.y };
  };
  cv.onpointermove = e => { if (!drag) return; const p = pt(e); moved = true; if (drag.light != null) { const L = P.lights[drag.light]; L.x = p.x - drag.dx; L.y = p.y - drag.dy; } else { T.x = p.x - drag.dx; T.y = p.y - drag.dy; } render(); };
  cv.onpointerup = cv.onpointercancel = () => { if (drag) { drag = null; thumbsLater(); } };
  cv.addEventListener("wheel", e => { e.preventDefault(); const f = e.deltaY < 0 ? 1.05 : 1 / 1.05; if (e.shiftKey && sel >= 0 && P.lights[sel]) { P.lights[sel].r = Math.max(60, Math.min(1400, P.lights[sel].r * f)); buildLights(); } else T.s = Math.max(.3, Math.min(6, T.s * f)); render(); thumbsLater(); }, { passive: false });
  const specs = [
    { h: "Your photo" }, { l: "Upload a photo (portraits work best)", t: "img", k: "photo", store: IM, on: () => { T.x = T.y = 0; T.s = 1; } },
    { h: "Light style" },
    { l: "Style", t: "select", k: "style", o: [["blend", "Dual-colour light (blend)"], ["map", "Gradient map (duotone)"]] },
    { l: "Blend mode (dual-colour)", t: "select", k: "mode", o: [["color", "Color — keeps the photo's light & shadow"], ["soft-light", "Soft light"], ["overlay", "Overlay"], ["hard-light", "Hard light"], ["screen", "Screen (glow)"], ["multiply", "Multiply"], ["hue", "Hue"]] },
    { l: "Colour 1 (start)", t: "color", k: "c1" }, { l: "Colour 2 (end)", t: "color", k: "c2" }, { l: "Add a middle colour", t: "check", k: "use3" }, { l: "Middle colour", t: "color", k: "c3" },
    { t: "btns", b: [["Swap colours", () => { [P.c1, P.c2] = [P.c2, P.c1]; sync(); render(); thumbsLater(); }]] },
    { l: "Light direction (angle °)", t: "range", k: "ang", min: -180, max: 180 }, { l: "Strength %", t: "range", k: "int", min: 0, max: 100 },
    { l: "Accent glow colour", t: "color", k: "acc" }, { l: "Accent glow %", t: "range", k: "accA", min: 0, max: 100 }, { l: "Accent position X %", t: "range", k: "ax", min: 0, max: 100 }, { l: "Accent position Y %", t: "range", k: "ay", min: 0, max: 100 }, { l: "Dropped-colour blend", t: "select", k: "lightMode", o: [["color", "Color"], ["soft-light", "Soft light"], ["overlay", "Overlay"], ["screen", "Screen (glow)"], ["hard-light", "Hard light"]] },
    { h: "Photo tone", closed: true }, { l: "Black & white base", t: "check", k: "mono" }, { l: "Brightness %", t: "range", k: "bright", min: 40, max: 180 }, { l: "Contrast %", t: "range", k: "cont", min: 60, max: 220 },
    { h: "Finish", closed: true }, { l: "Neon glow %", t: "range", k: "glow", min: 0, max: 100 }, { l: "Glow radius", t: "range", k: "glowR", min: 4, max: 80 }, { l: "Vignette %", t: "range", k: "vig", min: 0, max: 100 }, { l: "Film grain %", t: "range", k: "grain", min: 0, max: 100 }, { l: "Backdrop colour", t: "color", k: "bgC" },
    { h: "Canvas & export", closed: true },
    { l: "Canvas", t: "select", k: "H", num: true, o: [[1080, "1:1 square"], [1350, "4:5 post"], [1375, "11×14 in print"], [1920, "9:16 story / reel"]] },
    { l: "Export width (300 DPI)", t: "select", k: "expW", num: true, o: [[1080, "1080 px"], [2160, "2160 px (2×)"], [3000, "3000 px"], [3300, "3300 px"]] },
  ];
  function sync() { buildForm(form, P, specs, k => { render(); if (["photo", "H", "mono", "bright", "cont", "bgC", "style"].includes(k)) thumbsLater(); }); }
  sync();
  const sd = sect("Or try a sample photo", false), sg = el("div", { className: "gal" });
  SAMPLES.forEach(([n, l]) => { const im = el("img", { src: assetUrl(n), alt: l }); im.style.cssText = "width:100%;aspect-ratio:1;object-fit:contain;display:block"; sg.append(el("button", { title: l, onclick: async () => { const i = await assetImg(n); if (!i) return api.status("Could not load the sample — serve over http(s)."); IM.photo = i; T.x = T.y = 0; T.s = 1; sync(); render(); thumbs(); } }, im)); }); sd.append(sg); smp.append(sd);
  const dims = () => [P.expW, Math.round(P.expW * P.H / W)];
  extra.append(el("div", { className: "btns" }, el("button", { className: "primary", textContent: "Export PNG", onclick: () => { const [w, h] = dims(); api.emit(exportBlob(P.expW / W), `dual-light_${w}x${h}.png`, { tool: "fx", w, h }); } })));
  extra.append(el("p", { className: "hint", textContent: "Same idea as Photoshop's Gradient tool in Color / Soft-light mode over a dark portrait. For a plain dark studio look, use a photo with a dark background (or a transparent cut-out)." }));
  async function exportBlob(s) { const k = mk(W * s, P.H * s); compose(k.getContext("2d"), s); return withDpi(await toBlob(k), 300); }
  (async () => { const i = await assetImg("f_happy"); if (i) { IM.photo = i; } sync(); render(); thumbs(); })();
  const print = () => { const [w, h] = dims(); return { blob: exportBlob(P.expW / W), base: `dual-light_${w}x${h}` }; };
  return { id: "fx", label: "Dual-Light FX", panel, main: [bar, el("div", { className: "stage" }, wrap)], render, exportBlob, print, state: () => ({ ...P }) };
}
const ASSET_CACHE = {};
const assetImg = n => ASSET_CACHE[n] || (ASSET_CACHE[n] = new Promise(res => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = () => res(null); im.src = assetUrl(n); }));

/* ═════════════════════════ STICKER STUDIO (UV DTF prep) ═════════════════════════ */
function rgb2hsv(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { if (mx === r) h = ((g - b) / d + 6) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; } return [h, mx ? d / mx : 0, mx]; }
function hsv2rgb(h, s, v) { const i = Math.floor(h / 60) % 6, f = h / 60 - Math.floor(h / 60), p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s); return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i].map(z => z * 255); }
/* background removal: "flood" = only background connected to the edges (keeps matching colours inside the art); "all" = colour key everywhere */
function removeBg(img, rgb, tol, mode, maxDim) {
  const k = Math.min(1, maxDim / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k)), c = mk(w, h), x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(img, 0, 0, w, h); const d = x.getImageData(0, 0, w, h), a = d.data, rem = new Uint8Array(w * h);
  const dist = p => Math.hypot(a[p * 4] - rgb[0], a[p * 4 + 1] - rgb[1], a[p * 4 + 2] - rgb[2]), match = p => a[p * 4 + 3] === 0 || dist(p) < tol;
  if (mode === "all") { for (let p = 0; p < w * h; p++) if (match(p)) rem[p] = 1; }
  else { const st = new Int32Array(w * h); let sp = 0; const push = p => { if (!rem[p] && match(p)) { rem[p] = 1; st[sp++] = p; } };
    for (let i = 0; i < w; i++) { push(i); push((h - 1) * w + i); } for (let j = 0; j < h; j++) { push(j * w); push(j * w + w - 1); }
    while (sp) { const p = st[--sp], px = p % w, py = (p / w) | 0; if (px > 0) push(p - 1); if (px < w - 1) push(p + 1); if (py > 0) push(p - w); if (py < h - 1) push(p + w); } }
  for (let p = 0; p < w * h; p++) { if (rem[p]) continue; const px = p % w, py = (p / w) | 0; if ((px > 0 && rem[p - 1]) || (px < w - 1 && rem[p + 1]) || (py > 0 && rem[p - w]) || (py < h - 1 && rem[p + w])) { const dd = dist(p); if (dd < tol + 18) a[p * 4 + 3] = a[p * 4 + 3] * Math.max(0, (dd - tol) / 18); } }
  for (let p = 0; p < w * h; p++) if (rem[p]) a[p * 4 + 3] = 0;
  x.putImageData(d, 0, 0); c._up = img.width / w; return c;
}
function swapColors(c, from, to, tol) {
  const x = c.getContext("2d", { willReadFrequently: true }), d = x.getImageData(0, 0, c.width, c.height), a = d.data, F = rgb2hsv(...hexRGB(from)), Tt = rgb2hsv(...hexRGB(to));
  const sr = Math.min(3, Math.max(.2, Tt[1] / Math.max(.15, F[1]))), vr = Math.min(2.2, Math.max(.3, Tt[2] / Math.max(.15, F[2])));
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue; const [h, s, v] = rgb2hsv(a[i], a[i + 1], a[i + 2]); if (s < .15 || v < .1) continue;
    let dh = h - F[0]; if (dh > 180) dh -= 360; if (dh < -180) dh += 360; const ad = Math.abs(dh); if (ad > tol) continue;
    const wt = ad < tol * .6 ? 1 : (tol - ad) / (tol * .4), nh = (Tt[0] + dh + 360) % 360, ns = Math.min(1, s * sr), nv = Math.min(1, v * vr), [r, g, b] = hsv2rgb(nh, ns, nv);
    a[i] += (r - a[i]) * wt; a[i + 1] += (g - a[i + 1]) * wt; a[i + 2] += (b - a[i + 2]) * wt;
  }
  x.putImageData(d, 0, 0);
}
function upscale2(src) {
  const w = src.width * 2, h = src.height * 2; if (Math.max(w, h) > 4600) return null;
  const c = mk(w, h), x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(src, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h), a = d.data, o = new Uint8ClampedArray(a), amt = .6;
  for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) { const i = (y * w + xx) * 4; if (!o[i + 3]) continue; for (let q = 0; q < 3; q++) { const v = o[i + q] * 5 - o[i - 4 + q] - o[i + 4 + q] - o[i - w * 4 + q] - o[i + w * 4 + q]; a[i + q] = o[i + q] + (v - o[i + q]) * amt; } }
  x.putImageData(d, 0, 0); return c;
}
function alphaBox(k, st = 2) {
  const w = k.width, h = k.height, d = k.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) if (d[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}
const ST_SIZES = [["1800x1800", "6 × 6 in  (1800²)"], ["1200x1200", "4 × 4 in  (1200²)"], ["900x900", "3 × 3 in  (900²)"], ["2400x3000", "8 × 10 in"], ["3000x3000", "10 × 10 in"], ["3300x4200", "11 × 14 in"]];
function StickerTool(api) {
  const S = { sz: "1800x1800", w: 1800, h: 1800, bgRemove: false, bgC: "#ffffff", bgMode: "flood", tol: 34, swapOn: false, from: "#dc2626", to: "#2563eb", swapTol: 40,
    bright: 100, cont: 105, sat: 110, hue: 0, outline: true, osize: 22, ocolor: "#ffffff",
    showText: true, text: "BLOOM", tmode: "hollow", font: "PrAjo Bubble", tfill: "rainbow", tsolid: "#0ea5e9", tc1: "#ff2d95", tc2: "#18e0ff", tstroke: "#ffffff", tsw: 8, tw: 86, ty: 50,
    frame: "none", fborder: 0, fcolor: "#ffffff", ffillOn: false, ffill: "#111827", trim: true, rulers: true, tool: "move", esize: 70, ax: 900, ay: 900, as: 1 };
  const IM = { raw: null, proc: null }; let erase = mk(S.w, S.h), pickFor = null, lastComp = null, sec = "bg", bgPrev = "checker";
  const resetErase = () => { erase = mk(S.w, S.h); const e = erase.getContext("2d"); e.fillStyle = "#000"; e.fillRect(0, 0, S.w, S.h); };
  resetErase();
  const cv = el("canvas", { width: 900, height: 900 }), wrap = el("div", { className: "wrap" }, cv); wrap.style.aspectRatio = "1/1";
  const CHECK = "conic-gradient(#cfcfcf 25%,#fff 0 50%,#cfcfcf 0 75%,#fff 0) 0 0/20px 20px";
  const setBg = v => { bgPrev = v; wrap.style.background = v === "checker" ? CHECK : v === "rainbow" ? "conic-gradient(red,yellow,lime,aqua,blue,magenta,red)" : v; };
  setBg("checker");
  const bar = el("div", { className: "bar" }, el("strong", { textContent: "Step 1: Customize your image" }), el("span", { className: "sp" }), el("span", { className: "st", textContent: "Background preview" }));
  [["checker", "Transparent"], ["#000000", "Black"], ["#ffffff", "White"], ["#5bff5b", "Green"], ["rainbow", "Rainbow"]].forEach(([v, l]) => { const b = el("button", { title: l, onclick: () => setBg(v) }); b.style.cssText = `width:26px;height:26px;padding:0;border-radius:50%;background:${v === "checker" ? CHECK : v === "rainbow" ? "conic-gradient(red,yellow,lime,aqua,blue,magenta,red)" : v}`; bar.append(b); });
  const cpick = el("input", { type: "color", value: "#fce7f3" }); cpick.oninput = () => setBg(cpick.value); bar.append(cpick);
  const sizeNote = el("span", { className: "st" }); bar.append(sizeNote);
  const optRow = el("div", { className: "bar" }); const stage = el("div", { className: "stage" }, wrap);
  const panel = el("div"), top = el("div"), rail = el("div"), box = el("div"); panel.append(top, rail, box);
  const fonts = async () => { await document.fonts.load(`900 80px "${S.font}"`, S.text || "A").catch(() => 0); };
  function rebuild() {
    const raw = IM.raw; if (!raw) { IM.proc = null; return; } let c;
    if (S.bgRemove) c = removeBg(raw, hexRGB(S.bgC), S.tol, S.bgMode, 2400);
    else { const k = Math.min(1, 2400 / Math.max(raw.width, raw.height)); c = mk(raw.width * k, raw.height * k); c.getContext("2d").drawImage(raw, 0, 0, c.width, c.height); c._up = raw.width / c.width; }
    if (S.swapOn) swapColors(c, S.from, S.to, S.swapTol); IM.proc = c;
  }
  function tfill(x, cy, fs) {
    if (S.tfill === "solid") return S.tsolid; const g = x.createLinearGradient(0, cy - fs * .4, 0, cy + fs * .4);
    (S.tfill === "rainbow" ? [[0, "#c026d3"], [.25, "#3b82f6"], [.5, "#10b981"], [.75, "#facc15"], [1, "#ef4444"]] : S.tfill === "gold" ? [[0, "#fef08a"], [.5, "#d97706"], [1, "#78350f"]] : S.tfill === "chrome" ? [[0, "#f8fafc"], [.45, "#94a3b8"], [.5, "#1e293b"], [1, "#cbd5e1"]] : [[0, S.tc1], [1, S.tc2]]).forEach(([o, c]) => g.addColorStop(o, c)); return g;
  }
  function drawText(x, hollow) {
    const W = S.w, H = S.h; let fs = H * .42; x.save(); x.font = `900 ${fs}px "${S.font}",sans-serif`; const m = x.measureText(S.text).width, mw = W * S.tw / 100; if (m > mw) fs *= mw / m;
    x.font = `900 ${fs}px "${S.font}",sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; const cy = H * S.ty / 100;
    if (!hollow) { x.fillStyle = tfill(x, cy, fs); x.fillText(S.text, W / 2, cy); }
    if (S.tsw > 0 || hollow) { x.lineWidth = Math.max(3, S.tsw * 2); x.strokeStyle = S.tstroke; x.strokeText(S.text, W / 2, cy); } x.restore();
  }
  function framePath(x) {
    const W = S.w, H = S.h, cx = W / 2, cy = H / 2, m = Math.min(W, H); x.beginPath();
    if (S.frame === "circle") x.arc(cx, cy, m * .47, 0, 7); else if (S.frame === "rounded") x.roundRect(cx - m * .46, cy - m * .46, m * .92, m * .92, m * .14);
    else for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 6; x[i ? "lineTo" : "moveTo"](cx + m * .47 * Math.cos(a), cy + m * .47 * Math.sin(a)); } if (S.frame === "hex") x.closePath();
  }
  function compose(c, s) {
    const W = S.w, H = S.h, lay = () => { const k = mk(W * s, H * s), x = k.getContext("2d"); x.scale(s, s); return [k, x]; };
    const [ak, a] = lay();
    if (IM.proc) { const u = IM.proc._up || 1, w = IM.proc.width * u, h = IM.proc.height * u; a.save(); a.imageSmoothingQuality = "high"; a.filter = `brightness(${S.bright}%) contrast(${S.cont}%) saturate(${S.sat}%) hue-rotate(${S.hue}deg)`; a.translate(S.ax, S.ay); a.scale(S.as, S.as); a.drawImage(IM.proc, -w / 2, -h / 2, w, h); a.restore(); a.save(); a.globalCompositeOperation = "destination-in"; a.drawImage(erase, 0, 0, W, H); a.restore(); }
    let [ck, x] = lay(); const hasT = S.showText && S.text;
    if (S.frame !== "none" && S.ffillOn) { x.fillStyle = S.ffill; framePath(x); x.fill(); }
    if (hasT && S.tmode !== "front") drawText(x, false);
    x.drawImage(ak, 0, 0, W, H);
    if (hasT && S.tmode === "front") drawText(x, false);
    if (hasT && S.tmode === "hollow" && IM.proc) { const [hk, h] = lay(); drawText(h, true); h.globalCompositeOperation = "destination-in"; h.drawImage(ak, 0, 0, W, H); x.drawImage(hk, 0, 0, W, H); }
    if (S.frame !== "none") { const [fk, f] = lay(); f.fillStyle = "#000"; framePath(f); f.fill(); x.globalCompositeOperation = "destination-in"; x.drawImage(fk, 0, 0, W, H); x.globalCompositeOperation = "source-over"; if (S.fborder > 0) { framePath(x); x.lineWidth = S.fborder; x.strokeStyle = S.fcolor; x.stroke(); } }
    if (S.outline && S.osize > 0) {
      const [dk, d] = lay(), r = S.osize * s, n = 28; d.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2; d.drawImage(ck, Math.cos(an) * r, Math.sin(an) * r); }
      d.globalCompositeOperation = "source-in"; d.fillStyle = S.ocolor; d.fillRect(0, 0, dk.width, dk.height); d.globalCompositeOperation = "source-over"; d.drawImage(ck, 0, 0); ck = dk;
    }
    c.drawImage(ck, 0, 0, Math.round(W * s), Math.round(H * s));
  }
  function drawRulers(c, b, s) {
    const col = "#0284c7", pad = 26, wIn = ((b.x1 - b.x0) / s / 300).toFixed(2), hIn = ((b.y1 - b.y0) / s / 300).toFixed(2); c.save(); c.strokeStyle = col; c.lineWidth = 2.5; c.font = "bold 17px system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    const ty = Math.max(14, b.y0 - pad); c.beginPath(); c.moveTo(b.x0, ty); c.lineTo(b.x1, ty); c.moveTo(b.x0, ty - 9); c.lineTo(b.x0, ty + 9); c.moveTo(b.x1, ty - 9); c.lineTo(b.x1, ty + 9); c.stroke();
    const pill = (t, x, y, rot) => { c.save(); c.translate(x, y); c.rotate(rot); const w = c.measureText(t).width + 22; c.fillStyle = "#fff"; c.beginPath(); c.roundRect(-w / 2, -15, w, 30, 9); c.fill(); c.stroke(); c.fillStyle = "#0f172a"; c.fillText(t, 0, 1); c.restore(); };
    pill(`${wIn}"`, (b.x0 + b.x1) / 2, ty, 0); const lx = Math.max(14, b.x0 - pad); c.beginPath(); c.moveTo(lx, b.y0); c.lineTo(lx, b.y1); c.moveTo(lx - 9, b.y0); c.lineTo(lx + 9, b.y0); c.moveTo(lx - 9, b.y1); c.lineTo(lx + 9, b.y1); c.stroke(); pill(`${hIn}"`, lx, (b.y0 + b.y1) / 2, -Math.PI / 2); c.restore();
    sizeNote.textContent = `Print size: ${wIn}" × ${hIn}" @ 300 DPI`;
  }
  let busy = 0;
  async function render() {
    const t = ++busy; await fonts(); if (t !== busy) return; const s = Math.min(1, 1100 / Math.max(S.w, S.h)), pw = Math.round(S.w * s), ph = Math.round(S.h * s);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; wrap.style.aspectRatio = `${S.w}/${S.h}`; }
    const cmp = mk(pw, ph); compose(cmp.getContext("2d"), s); lastComp = cmp; const c = cv.getContext("2d"); c.clearRect(0, 0, pw, ph); c.drawImage(cmp, 0, 0);
    const b = alphaBox(cmp, 2); if (b) { if (S.rulers) drawRulers(c, b, s); else sizeNote.textContent = `Print size: ${((b.x1 - b.x0) / s / 300).toFixed(2)}" × ${((b.y1 - b.y0) / s / 300).toFixed(2)}"`; } else sizeNote.textContent = "";
  }
  /* --- remove-background options row --- */
  let optT = 0; const optLater = () => { clearTimeout(optT); optT = setTimeout(buildOpts, 250); };
  function buildOpts() {
    optRow.innerHTML = ""; const tg = el("label", { className: "chk" }), cb = el("input", { type: "checkbox", checked: S.bgRemove }); cb.onchange = () => { S.bgRemove = cb.checked; rebuild(); render(); sectionUI(); optLater(); }; tg.append(cb, "Remove background"); optRow.append(tg);
    if (!IM.raw) return;
    [[20, "Option 1"], [36, "Option 2"], [60, "Option 3"]].forEach(([tol, l]) => {
      const k = removeBg(IM.raw, hexRGB(S.bgC), tol, S.bgMode, 200), im = el("img", { src: k.toDataURL() }); im.style.cssText = `width:76px;height:76px;object-fit:contain;display:block;border-radius:6px;background:${CHECK}`;
      optRow.append(el("button", { title: l, onclick: () => { S.bgRemove = true; S.tol = tol; rebuild(); render(); sectionUI(); buildOpts(); } }, im, el("small", { textContent: l + (S.bgRemove && S.tol === tol ? " ✓" : "") })));
    });
    optRow.append(el("span", { className: "st", textContent: "None look right? Clean it up yourself with the Eraser tool." }));
  }
  /* --- interaction --- */
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * S.w, y: (e.clientY - r.top) / r.height * S.h }; };
  let drag = null, last = null;
  function paintLine(a, b) { const e = erase.getContext("2d"); e.save(); e.lineCap = e.lineJoin = "round"; e.lineWidth = S.esize; e.strokeStyle = "#000"; if (S.tool === "erase") e.globalCompositeOperation = "destination-out"; e.beginPath(); e.moveTo(a.x, a.y); e.lineTo(b.x, b.y); e.stroke(); e.restore(); render(); }
  cv.onpointerdown = e => {
    const p = pt(e); cv.setPointerCapture(e.pointerId);
    if (pickFor && lastComp) { const s = lastComp.width / S.w, d = lastComp.getContext("2d").getImageData(Math.round(p.x * s), Math.round(p.y * s), 1, 1).data, hx = "#" + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, "0")).join(""); if (pickFor === "bg") S.bgC = hx; else { S.from = hx; S.swapOn = true; } pickFor = null; cv.style.cursor = ""; rebuild(); render(); sectionUI(); optLater(); return; }
    if (S.tool === "move") drag = { dx: p.x - S.ax, dy: p.y - S.ay }; else { last = p; paintLine(p, p); }
  };
  cv.onpointermove = e => { const p = pt(e); if (drag) { S.ax = p.x - drag.dx; S.ay = p.y - drag.dy; render(); } else if (last) { paintLine(last, p); last = p; } };
  cv.onpointerup = cv.onpointercancel = () => { drag = last = null; };
  cv.addEventListener("wheel", e => { e.preventDefault(); S.as = Math.max(.05, Math.min(8, S.as * (e.deltaY < 0 ? 1.05 : 1 / 1.05))); render(); }, { passive: false });
  /* --- left panel --- */
  function placeNew(im) { S.as = .56 * Math.min(S.w, S.h) / Math.max(im.width, im.height); S.ax = S.w / 2; S.ay = S.h / 2; resetErase(); }
  const SAMPLES = [["sw:bear-boombox", "Bear + boombox"], ["sw:burger-sneaker", "Burger sneaker"], ["sw:astro-cat", "Astro cat"], ["sw:panda-ramen", "Panda ramen"], ["flower", "Hibiscus"], ["sun", "Sunflower"], ["owl", "Snowy owl"], ["butterfly", "Monarch"], ["penguin", "Penguin"], ["f_happy", "Puppy"]];
  function buildTop() {
    buildForm(top, S, [{ h: "Your image" }, { l: "Upload a PNG / JPG", t: "img", k: "raw", store: IM, on: im => { S.bgRemove = false; placeNew(im); } }], k => { if (k === "raw") { rebuild(); render(); buildOpts(); sectionUI(); } });
    const g = el("div", { className: "gal" }); SAMPLES.forEach(([n, l]) => { const im = el("img", { src: assetUrl(n), alt: l }); im.style.cssText = "width:100%;aspect-ratio:1;object-fit:contain;display:block"; g.append(el("button", { title: l, onclick: async () => { const i = await assetImg(n); if (!i) return api.status("Could not load the sample — serve over http(s)."); IM.raw = i; S.bgRemove = false; placeNew(i); rebuild(); render(); buildOpts(); sectionUI(); } }, im)); });
    const sd = sect("…or start from a photo cut-out", false); sd.append(g); top.append(sd);
  }
  const SECS = [["bg", "Remove Background"], ["swap", "Swap Colors"], ["outline", "Outline"], ["text", "Add Text"], ["upscale", "Upscale"], ["crop", "Crop & Frames"], ["filter", "Filters & Adjustments"], ["eraser", "Eraser"]];
  const FONTS = allowF([...PRAJO, "Anton", "Bebas Neue", "Oswald", "Cinzel", "Playfair Display", "Montserrat"]);
  const SPEC = {
    bg: () => [{ h: "Remove Background" }, { l: "Remove background", t: "check", k: "bgRemove" }, { l: "Background colour to remove", t: "color", k: "bgC" },
      { t: "btns", b: [["Pick from the image", () => { pickFor = "bg"; cv.style.cursor = "crosshair"; api.status("Click the background colour on the image"); }], ["Sample top-left corner", () => { if (!IM.raw) return; const c = mk(1, 1), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(IM.raw, 0, 0, 1, 1, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; S.bgC = "#" + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, "0")).join(""); S.bgRemove = true; rebuild(); render(); sectionUI(); optLater(); }]] },
      { l: "Method", t: "select", k: "bgMode", o: [["flood", "Edge flood — keeps matching colours inside the art"], ["all", "Remove this colour everywhere"]] }, { l: "Tolerance", t: "range", k: "tol", min: 5, max: 120 }, { t: "note", l: "Use Option 1 / 2 / 3 under the picture for quick presets." }],
    swap: () => [{ h: "Swap Colors" }, { l: "Swap colours", t: "check", k: "swapOn" }, { l: "Replace this colour", t: "color", k: "from" }, { t: "btns", b: [["Pick from the image", () => { pickFor = "from"; cv.style.cursor = "crosshair"; api.status("Click the colour to replace on the image"); }]] }, { l: "With this colour", t: "color", k: "to" }, { l: "Range (hue °)", t: "range", k: "swapTol", min: 8, max: 120 }],
    outline: () => [{ h: "Die-cut outline" }, { l: "Outline", t: "check", k: "outline" }, { l: "Thickness", t: "range", k: "osize", min: 0, max: 80 }, { l: "Colour", t: "color", k: "ocolor" }, { t: "btns", b: [["White", () => { S.ocolor = "#ffffff"; sectionUI(); render(); }], ["Black", () => { S.ocolor = "#000000"; sectionUI(); render(); }], ["Gold", () => { S.ocolor = "#f5b301"; sectionUI(); render(); }], ["Red", () => { S.ocolor = "#dc2626"; sectionUI(); render(); }]] }],
    text: () => [{ h: "Add Text" }, { l: "Show text", t: "check", k: "showText" }, { l: "Text", t: "text", k: "text" },
      { l: "Layout", t: "select", k: "tmode", o: [["hollow", "Behind + hollow outline through the art (LIQUID look)"], ["behind", "Behind the art"], ["front", "In front of the art"]] }, { l: "Font", t: "select", k: "font", o: FONTS },
      { l: "Fill", t: "select", k: "tfill", o: [["rainbow", "Rainbow"], ["gold", "Gold foil"], ["chrome", "Chrome"], ["duo", "Two-colour gradient"], ["solid", "Solid colour"]] }, { l: "Solid colour", t: "color", k: "tsolid" }, { l: "Gradient colour 1", t: "color", k: "tc1" }, { l: "Gradient colour 2", t: "color", k: "tc2" },
      { l: "Outline colour", t: "color", k: "tstroke" }, { l: "Outline width", t: "range", k: "tsw", min: 0, max: 40 }, { l: "Text width %", t: "range", k: "tw", min: 20, max: 100 }, { l: "Vertical position %", t: "range", k: "ty", min: 10, max: 90 }],
    upscale: () => [{ h: "Upscale" }, { t: "note", l: IM.raw ? `Current image: ${IM.raw.width} × ${IM.raw.height} px` : "Load an image first." }, { t: "btns", b: [["Upscale ×2 (smooth + sharpen)", () => { if (!IM.raw) return; const u = upscale2(IM.raw); if (!u) return api.status("Image is already large (max 4600 px)."); S.as /= 2; IM.raw = u; rebuild(); render(); buildOpts(); sectionUI(); api.status("Upscaled to " + u.width + " × " + u.height); }]] }, { t: "note", l: "Runs on your computer (high-quality resampling + sharpening). It adds crispness, not new detail — for print, start from the largest image you have." }],
    crop: () => [{ h: "Crop & Frames" }, { l: "Canvas size (300 DPI)", t: "select", k: "sz", o: ST_SIZES }, { l: "Crop the download tightly to the design", t: "check", k: "trim" }, { l: "Show size rulers", t: "check", k: "rulers" },
      { l: "Frame shape", t: "select", k: "frame", o: [["none", "None"], ["circle", "Circle"], ["rounded", "Rounded square"], ["hex", "Hexagon"]] }, { l: "Frame border width", t: "range", k: "fborder", min: 0, max: 60 }, { l: "Border colour", t: "color", k: "fcolor" }, { l: "Fill inside the frame", t: "check", k: "ffillOn" }, { l: "Fill colour", t: "color", k: "ffill" },
      { t: "btns", b: [["Centre the artwork", () => { S.ax = S.w / 2; S.ay = S.h / 2; render(); }]] }],
    filter: () => [{ h: "Filters & Adjustments" }, { l: "Brightness %", t: "range", k: "bright", min: 40, max: 180 }, { l: "Contrast %", t: "range", k: "cont", min: 50, max: 200 }, { l: "Saturation %", t: "range", k: "sat", min: 0, max: 220 }, { l: "Hue shift °", t: "range", k: "hue", min: -180, max: 180 },
      { t: "btns", b: [["Reset", () => { Object.assign(S, { bright: 100, cont: 105, sat: 110, hue: 0 }); sectionUI(); render(); }]] }],
    eraser: () => [{ h: "Eraser" }, { l: "Tool", t: "select", k: "tool", o: [["move", "Move / resize artwork"], ["erase", "Erase"], ["restore", "Restore"]] }, { l: "Brush size", t: "range", k: "esize", min: 10, max: 300 }, { t: "btns", b: [["Restore everything", () => { resetErase(); render(); }]] }, { t: "note", l: "Choose Erase, then paint over leftover background; Restore brings it back." }],
  };
  function sectionUI() {
    rail.innerHTML = ""; const g = el("div", { className: "gal" }); g.style.gridTemplateColumns = "1fr 1fr"; SECS.forEach(([k, l]) => { const b = el("button", { textContent: l, className: k === sec ? "on" : "", onclick: () => { sec = k; sectionUI(); } }); b.style.cssText = "line-height:1.2;padding:7px 6px;font-size:12px"; g.append(b); }); rail.append(el("h2", { textContent: "Edit tools" }), g);
    buildForm(box, S, SPEC[sec](), k => {
      if (k === "sz") { const [w, h] = S.sz.split("x").map(Number), old = erase, rw = w / S.w; S.w = w; S.h = h; S.ax *= rw; S.ay *= h / old.height; S.as *= rw; erase = mk(w, h); erase.getContext("2d").drawImage(old, 0, 0, w, h); }
      if (["bgRemove", "bgC", "bgMode", "tol", "swapOn", "from", "to", "swapTol"].includes(k)) { rebuild(); optLater(); }
      render();
    });
  }
  async function exportBlob() {
    await fonts(); let k = mk(S.w, S.h); compose(k.getContext("2d"), 1);
    if (S.trim) { const sm = mk(k.width / 4, k.height / 4); sm.getContext("2d").drawImage(k, 0, 0, sm.width, sm.height); const b = alphaBox(sm, 1); if (b) { const pad = 12, x0 = Math.max(0, b.x0 * 4 - pad), y0 = Math.max(0, b.y0 * 4 - pad), x1 = Math.min(k.width, (b.x1 + 1) * 4 + pad), y1 = Math.min(k.height, (b.y1 + 1) * 4 + pad), t = mk(x1 - x0, y1 - y0); t.getContext("2d").drawImage(k, x0, y0, t.width, t.height, 0, 0, t.width, t.height); k = t; } }
    return withDpi(await toBlob(k), 300);
  }
  const nameOf = () => `${slug(S.showText && S.text ? S.text : "sticker")}-300dpi`;
  const actions = el("div", { className: "btns" },
    el("button", { className: "primary", textContent: "Download PNG", onclick: () => api.emit(exportBlob(), nameOf() + ".png", { tool: "sticker" }) }),
    el("button", { textContent: "Share", onclick: async () => { const b = await exportBlob(), f = new File([b], nameOf() + ".png", { type: "image/png" }); if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: S.text }); } catch (e) { } } else api.emit(Promise.resolve(b), nameOf() + ".png", { tool: "sticker" }); } }));
  buildTop(); sectionUI(); buildOpts(); panel.append(actions);
  (async () => { const i = await assetImg("flower"); if (i) { IM.raw = i; placeNew(i); rebuild(); } sectionUI(); buildOpts(); render(); })();
  return { id: "sticker", label: "Sticker Studio", panel, main: [bar, stage, optRow], render, exportBlob, print: () => ({ blob: exportBlob(), base: nameOf() }), state: () => ({ ...S }) };
}

/* ═════════════════════════ XMAS LETTER ORNAMENTS ═════════════════════════ */
let ORN_BASE = SCRIPT_BASE + "assets/ornaments/", ORN_HIRES = SCRIPT_BASE + "assets/ornaments/hires/";
const ORN_KEYS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", ..."0123456789"];
const ORN_PLAQUE = {"A":{"cx":2306,"cy":2708,"w":1980,"h":605},"B":{"cx":2358,"cy":2408,"w":2031,"h":547},"C":{"cx":2232,"cy":2480,"w":1985,"h":541},"D":{"cx":2425,"cy":2430,"w":2136,"h":552},"E":{"cx":2386,"cy":2387,"w":1875,"h":470},"F":{"cx":2398,"cy":2336,"w":1945,"h":505},"G":{"cx":2876,"cy":2454,"w":1549,"h":431},"H":{"cx":2340,"cy":2274,"w":2278,"h":522},"I":{"cx":2290,"cy":2156,"w":1632,"h":513},"J":{"cx":2642,"cy":2202,"w":1853,"h":519},"K":{"cx":2267,"cy":2368,"w":1930,"h":463},"L":{"cx":2017,"cy":2238,"w":1480,"h":409},"M":{"cx":2346,"cy":2243,"w":1965,"h":490},"N":{"cx":2484,"cy":2154,"w":1971,"h":527},"O":{"cx":2295,"cy":1840,"w":1946,"h":461},"P":{"cx":2308,"cy":2212,"w":1677,"h":430},"Q":{"cx":2574,"cy":2780,"w":1627,"h":471},"R":{"cx":2407,"cy":2364,"w":1578,"h":395},"S":{"cx":2343,"cy":2220,"w":1724,"h":421},"T":{"cx":2258,"cy":1972,"w":1975,"h":437},"U":{"cx":2556,"cy":2570,"w":1924,"h":451},"V":{"cx":2402,"cy":2501,"w":1763,"h":418},"W":{"cx":2500,"cy":2435,"w":2043,"h":418},"X":{"cx":2492,"cy":2284,"w":1837,"h":406},"Y":{"cx":2522,"cy":2408,"w":1832,"h":397},"Z":{"cx":2646,"cy":2431,"w":1725,"h":436},"0":{"cx":2692,"cy":3370,"w":1534,"h":335},"1":{"cx":2602,"cy":2634,"w":1401,"h":364},"2":{"cx":2691,"cy":2685,"w":1416,"h":426},"3":{"cx":2634,"cy":2586,"w":1392,"h":439},"4":{"cx":2646,"cy":2784,"w":1741,"h":409},"5":{"cx":2560,"cy":2352,"w":1617,"h":385},"6":{"cx":2662,"cy":3275,"w":1975,"h":746},"7":{"cx":2440,"cy":2114,"w":2047,"h":866},"8":{"cx":2277,"cy":2567,"w":2102,"h":600},"9":{"cx":2643,"cy":3334,"w":1732,"h":739}};
const ORN_VARIANTS = [["Classic", 0, 100, 100], ["Ocean", 200, 100, 100], ["Forest", 110, 90, 95], ["Violet", 270, 100, 100], ["Rose", 330, 100, 105], ["Gold", 45, 110, 110], ["Mint", 150, 80, 110], ["Ice", 190, 60, 120], ["Mono", 0, 0, 100]];
const ORN_NAMES = { A: "Ava", B: "Ben", C: "Chloe", D: "Dylan", E: "Emma", F: "Finn", G: "Grace", H: "Henry", I: "Isla", J: "Jack", K: "Kai", L: "Lily", M: "Mia", N: "Noah", O: "Olivia", P: "Piper", Q: "Quinn", R: "Ruby", S: "Sophie", T: "Theo", U: "Uma", V: "Violet", W: "Willow", X: "Xavier", Y: "Yara", Z: "Zoe" };
function OrnamentTool(api) {
  const W = 1200, K0 = W / 4500;
  const O = { key: "E", name: "Emma", font: "PrAjo Signature", size: 100, color: "#5A3320", stroke: 0, strokeC: "#ffffff", raised: false, opacity: 100, spacing: 0, rot: 0, ox: 0, oy: 0, hue: 0, sat: 100, bri: 100, bg: "checker", exp: 1200 };
  const IMG = {}; const load = k => IMG[k] || (IMG[k] = new Promise(res => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = () => res(null); im.src = ORN_BASE + k + ".webp"; }));
  const cv = el("canvas", { width: W, height: W }), wrap = el("div", { className: "wrap" }, cv); wrap.style.aspectRatio = "1/1";
  const CHECK = "conic-gradient(#cfcfcf 25%,#fff 0 50%,#cfcfcf 0 75%,#fff 0) 0 0/24px 24px", BGS = { checker: CHECK, dark: "#1c1d20", cream: "#f4efe6", white: "#fff", green: "#1d4a35", red: "#7a1620" };
  const panel = el("div"), grid = el("div"), vars = el("div"), form = el("div"), extra = el("div"); panel.append(grid, vars, form, extra);
  const bar = el("div", { className: "bar" }, el("span", { className: "st", textContent: "Drag the name to move it · mouse wheel resizes · Shift + wheel rotates" }));
  const mctx = mk(4, 4).getContext("2d");
  const fontStr = px => `${px}px "${O.font}", cursive`;
  function nameLayout(k) {
    const p = ORN_PLAQUE[k], txt = O.name || " "; mctx.font = fontStr(100); if ("letterSpacing" in mctx) mctx.letterSpacing = O.spacing + "px"; const m = mctx.measureText(txt), w100 = m.width || 1, h100 = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) || 100;
    const px = Math.min(p.w * K0 * .8 / (w100 / 100), p.h * K0 * .8 / (h100 / 100)) * O.size / 100; return { p, px, cx: p.cx * K0 + O.ox, cy: p.cy * K0 + O.oy, txt };
  }
  function drawName(c, k, s) {
    if (!O.name) return; const L = nameLayout(k); c.save(); c.scale(s, s); c.textAlign = "center"; c.textBaseline = "alphabetic"; if ("letterSpacing" in c) c.letterSpacing = O.spacing + "px"; c.font = fontStr(L.px);
    const m = c.measureText(L.txt), y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; c.translate(L.cx, L.cy); c.rotate(O.rot * Math.PI / 180); c.globalAlpha = O.opacity / 100;
    if (O.raised) { const e = Math.max(1, L.px * .018); c.fillStyle = "rgba(255,255,255,.7)"; c.fillText(L.txt, -e, y - e); c.fillStyle = "rgba(0,0,0,.3)"; c.fillText(L.txt, e * 1.2, y + e * 1.2); }
    if (O.stroke > 0) { c.lineJoin = "round"; c.lineWidth = O.stroke * 2; c.strokeStyle = O.strokeC; c.strokeText(L.txt, 0, y); }
    c.fillStyle = O.color; c.fillText(L.txt, 0, y); c.restore();
  }
  const filt = () => `hue-rotate(${O.hue}deg) saturate(${O.sat}%) brightness(${O.bri}%)`;
  async function compose(c, k, s, hi) {
    await document.fonts.load(fontStr(40), O.name || "Aa").catch(() => 0); const im = hi || await load(k); if (!im) return false;
    c.save(); c.imageSmoothingQuality = "high"; c.filter = filt(); c.drawImage(im, 0, 0, W * s, W * s); c.restore(); drawName(c, k, s); return true;
  }
  let busy = 0;
  async function render() { const t = ++busy; wrap.style.background = BGS[O.bg] || CHECK; const c = cv.getContext("2d"), tmp = mk(W, W); const ok = await compose(tmp.getContext("2d"), O.key, 1); if (t !== busy) return; c.clearRect(0, 0, W, W); if (ok) c.drawImage(tmp, 0, 0); else { c.fillStyle = "#888"; c.font = "40px sans-serif"; c.fillText("Could not load the ornament images (serve over http).", 40, 80); } }
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * W }; };
  let drag = null; cv.onpointerdown = e => { const p = pt(e); cv.setPointerCapture(e.pointerId); drag = { dx: p.x - O.ox, dy: p.y - O.oy }; };
  cv.onpointermove = e => { if (!drag) return; const p = pt(e); O.ox = p.x - drag.dx; O.oy = p.y - drag.dy; render(); }; cv.onpointerup = cv.onpointercancel = () => { drag = null; };
  cv.addEventListener("wheel", e => { e.preventDefault(); if (e.shiftKey) O.rot = Math.max(-180, Math.min(180, O.rot + (e.deltaY < 0 ? 2 : -2))); else O.size = Math.max(20, Math.min(260, O.size * (e.deltaY < 0 ? 1.04 : 1 / 1.04))); sync(); render(); }, { passive: false });
  function buildGrid() {
    grid.innerHTML = ""; const d = sect("Pick a letter or number"), g = el("div", { className: "gal" }); g.style.gridTemplateColumns = "repeat(6,1fr)";
    ORN_KEYS.forEach(k => { const im = el("img", { src: ORN_BASE + "t_" + k + ".webp", alt: k }); im.style.cssText = "width:100%;aspect-ratio:1;object-fit:contain;display:block"; g.append(el("button", { title: k, className: k === O.key ? "on" : "", onclick: () => { O.key = k; if (ORN_NAMES[k] && !O._custom) O.name = ORN_NAMES[k]; O.ox = O.oy = 0; sync(); buildGrid(); render(); thumbsLater(); } }, im)); }); d.append(g); grid.append(d);
  }
  let thT = 0; const thumbsLater = () => { clearTimeout(thT); thT = setTimeout(buildVars, 250); };
  async function buildVars() {
    const im = await load(O.key); if (!im) return; const cells = [];
    for (const [n, h, s, b] of ORN_VARIANTS) { const c = mk(200, 200), x = c.getContext("2d"); x.filter = `hue-rotate(${h}deg) saturate(${s}%) brightness(${b}%)`; x.drawImage(im, 0, 0, 200, 200); c.style.cssText = "position:static;inset:auto;width:100%;height:auto;display:block;border-radius:5px;background:#222"; cells.push([n, h, s, b, c]); }
    vars.innerHTML = ""; const d = sect("Colour variations — click one"), g = el("div", { className: "gal" }); g.style.gridTemplateColumns = "repeat(3,1fr)";
    cells.forEach(([n, h, s, b, c]) => g.append(el("button", { title: n, onclick: () => { Object.assign(O, { hue: h, sat: s, bri: b }); sync(); render(); } }, c))); d.append(g); vars.append(d);
  }
  const FONTS = allowF([...PRAJO, "Great Vibes", "Dancing Script", "Pacifico", "Satisfy", "Lobster", "Caveat", "Permanent Marker", "Cinzel", "Fraunces", "Playfair Display", "Pinyon Script", "Allura", "Alex Brush", "Parisienne", "Sacramento", "Playball", "Cookie", "Kaushan Script", "Yellowtail", "Snell Roundhand", "Apple Chancery", "Zapfino", "Brush Script MT"]);
  const specs = [
    { h: "Name on the plaque" },
    { l: "Name", t: "text", k: "name" }, { l: "Font", t: "select", k: "font", o: FONTS }, { l: "Size % (100 fits the plaque)", t: "range", k: "size", min: 20, max: 260 },
    { l: "Colour", t: "color", k: "color" }, { l: "Letter spacing", t: "range", k: "spacing", min: -10, max: 40 }, { l: "Rotation °", t: "range", k: "rot", min: -180, max: 180 },
    { l: "Outline width", t: "range", k: "stroke", min: 0, max: 30 }, { l: "Outline colour", t: "color", k: "strokeC" }, { l: "Raised icing look", t: "check", k: "raised" }, { l: "Opacity %", t: "range", k: "opacity", min: 10, max: 100 },
    { t: "btns", b: [["Re-centre name", () => { O.ox = O.oy = 0; render(); }]] },
    { h: "Ornament colour", closed: true }, { l: "Hue shift °", t: "range", k: "hue", min: -180, max: 180 }, { l: "Saturation %", t: "range", k: "sat", min: 0, max: 200 }, { l: "Brightness %", t: "range", k: "bri", min: 60, max: 150 },
    { t: "btns", b: [["Reset colours", () => { Object.assign(O, { hue: 0, sat: 100, bri: 100 }); sync(); render(); }]] },
    { h: "Preview background & export", closed: true },
    { l: "Preview background (export is always transparent)", t: "select", k: "bg", o: [["checker", "Transparent"], ["dark", "Dark"], ["cream", "Cream"], ["white", "White"], ["green", "Green"], ["red", "Red"]] },
    { l: "Export size", t: "select", k: "exp", num: true, o: [[1200, "1200 px (web)"], [2400, "2400 px"], [4500, "4500 px — full print resolution (needs the full PNGs)"]] },
  ];
  function sync() { buildForm(form, O, specs, k => { if (k === "name") O._custom = true; render(); }); }
  const noFullSize = () => { const sp = specs.find(x => x.k === "exp"); sp.o = sp.o.filter(o => o[0] !== 4500); if (O.exp === 4500) O.exp = 2400; sync(); };
  // Host passes ornamentHires:false when the 4500 px PNGs are not uploaded, so the page skips a probe that would log a 404 on every load.
  if (!ORN_HIRES) noFullSize(); else fetch(ORN_HIRES + "Ornament_E_4500x4500.png", { method: "HEAD" }).then(r => { if (!r.ok) throw 0; }).catch(noFullSize);
  async function exportBlob(k, s, name) {
    const prevN = O.name; if (name != null) O.name = name; let hi = null;
    try {
      if (s >= 3.5) { if (!ORN_HIRES) throw new Error("The full 4500 px PNGs are not uploaded yet. Pick 2400 px."); hi = await new Promise(res => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = () => res(null); im.src = ORN_HIRES + `Ornament_${k}_4500x4500.png`; }); if (!hi) throw new Error("The full 4500 px PNGs are not available here. Pick 2400 px, or run the studio next to the Xmas_Letter_Ornaments folder."); }
      const sc = Math.max(1, s), out = mk(W * sc, W * sc), x = out.getContext("2d"); x.imageSmoothingQuality = "high";
      if (hi) { x.save(); x.filter = filt(); x.drawImage(hi, 0, 0, out.width, out.height); x.restore(); await document.fonts.load(fontStr(40), O.name || "Aa").catch(() => 0); drawName(x, k, sc); } else await compose(x, k, sc);
      return withDpi(await toBlob(out), 300);
    } finally { O.name = prevN; }
  }
  const sc = () => O.exp / W;
  const modal = el("div", { className: "modal" }), mta = el("textarea", { placeholder: "One name per line, e.g.\nEmma\nNoah\nAva" });
  async function runBatch() {
    const names = mta.value.split("\n").map(s => s.trim()).filter(Boolean), files = []; if (!names.length) return;
    try { for (let i = 0; i < names.length; i++) { const k = names[i][0].toUpperCase(); if (!ORN_PLAQUE[k]) continue; api.status(`Rendering ${i + 1} of ${names.length}…`); const b = await exportBlob(k, sc(), names[i]); files.push({ name: `${k}_${slug(names[i])}_${O.exp}.png`, data: new Uint8Array(await b.arrayBuffer()) }); await new Promise(r => setTimeout(r)); } }
    catch (e) { return api.status(e.message); }
    if (!files.length) return api.status("No usable names (each must start with A–Z or 0–9)."); modal.classList.remove("show"); api.emit(Promise.resolve(makeZip(files)), `ornaments_${files.length}.zip`, { tool: "ornaments", count: files.length });
  }
  modal.append(el("div", { className: "box" }, el("h2", { textContent: "Batch names → ZIP" }), el("p", { className: "hint", textContent: "One name per line. Each uses the ornament for its first letter (Emma → E) with the current font, colour and export size." }), mta,
    el("div", { className: "btns" }, el("button", { className: "primary", textContent: "Render ZIP", onclick: runBatch }), el("button", { className: "sm", textContent: "Close", onclick: () => modal.classList.remove("show") }))));
  extra.append(el("div", { className: "btns" }, el("button", { className: "primary", textContent: "Export PNG", onclick: () => { const p = exportBlob(O.key, sc()); p.catch(e => api.status(e.message)); api.emit(p, `Ornament_${O.key}_${slug(O.name)}_${O.exp}.png`, { tool: "ornaments" }).catch(() => 0); } }), el("button", { textContent: "Batch names (ZIP)…", onclick: () => modal.classList.add("show") })));
  extra.append(el("p", { className: "hint", textContent: "Transparent PNG at 300 DPI. Full print size (4500 px) uses the original high-resolution ornaments." }));
  buildGrid(); sync(); buildVars();
  return { id: "ornaments", label: "Xmas Ornaments", panel, main: [bar, el("div", { className: "stage" }, wrap)], extraNodes: [modal], render, exportBlob: (s = 1) => exportBlob(O.key, s), print: () => ({ blob: exportBlob(O.key, sc()), base: `Ornament_${O.key}_${slug(O.name)}_${O.exp}` }), state: () => ({ ...O }) };
}

/* ═════════════════════════ UV PRINT LAYERS (colour + white + varnish) ═════════════════════════
   Builds the files a UV printer such as the xTool O1 Omni needs from whatever the current tool exports:
   the colour PNG, a white-ink mask and a varnish mask. All three share one size and 300 DPI, so they
   line up when placed at the same spot. A mask is white where ink goes and transparent elsewhere, so it
   prints the same whether or not the printer software reads it by greyscale or by transparency. */
const UV_DEF = { white: "full", dark: 18, choke: 1, varnish: "full", gloss: 70, vchoke: 2 };
/* grey-level erosion (running minimum, van Herk / Gil-Werman) — shrinks a mask by r px. Outside the image counts as covered,
   so designs that run to the edge keep their white there. */
function uvErode(a, w, h, r) {
  r = Math.round(r); if (r < 1) return a;
  const win = 2 * r + 1, m = Math.max(w, h) + 2 * r, p = new Uint8Array(m), g = new Uint8Array(m), hh = new Uint8Array(m), tmp = new Uint8Array(a.length), out = new Uint8Array(a.length);
  const pass = (src, dst, n, lines, lineStep, step) => {
    const len = n + 2 * r;
    for (let L = 0; L < lines; L++) {
      const base = L * lineStep; p.fill(255, 0, len);
      for (let i = 0; i < n; i++) p[i + r] = src[base + i * step];
      for (let i = 0; i < len; i++) g[i] = i % win === 0 ? p[i] : Math.min(g[i - 1], p[i]);
      for (let i = len - 1; i >= 0; i--) hh[i] = (i === len - 1 || (i + 1) % win === 0) ? p[i] : Math.min(hh[i + 1], p[i]);
      for (let i = 0; i < n; i++) dst[base + i * step] = Math.min(hh[i], g[i + win - 1]);
    }
  };
  pass(a, tmp, w, h, w, 1); pass(tmp, out, h, w, 1, w); return out;
}
/* colour ImageData → { white, varnish } as 0–255 coverage arrays (null when switched off) */
function uvMasks(img, o, k = 1) {
  const d = img.data, n = img.width * img.height, white = o.white === "none" ? null : new Uint8Array(n), varnish = o.varnish === "none" ? null : new Uint8Array(n);
  const ramp = (v, t) => Math.max(0, Math.min(1, (v - t) / 24 + .5));   // soft 24-level step around threshold t
  const dk = o.dark * 2.55, gl = o.gloss * 2.55;
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const a = d[j + 3]; if (!a) continue;
    const lum = .2126 * d[j] + .7152 * d[j + 1] + .0722 * d[j + 2];
    if (white) white[i] = o.white === "dark" ? Math.round(a * ramp(lum, dk)) : a;
    if (varnish && o.varnish !== "white") varnish[i] = o.varnish === "gloss" ? Math.round(a * ramp(lum, gl)) : a;
  }
  const W2 = white && uvErode(white, img.width, img.height, o.choke * k);
  let V2 = varnish; if (varnish) V2 = o.varnish === "white" ? (W2 ? W2.slice() : null) : varnish;
  if (V2) V2 = uvErode(V2, img.width, img.height, o.vchoke * k);
  return { white: W2, varnish: V2 };
}
function uvMaskCanvas(arr, w, h, rgb = [255, 255, 255]) {
  const c = mk(w, h), x = c.getContext("2d"), im = x.createImageData(w, h), d = im.data;
  for (let i = 0, j = 0; i < arr.length; i++, j += 4) { d[j] = rgb[0]; d[j + 1] = rgb[1]; d[j + 2] = rgb[2]; d[j + 3] = arr[i]; }
  x.putImageData(im, 0, 0); return c;
}
const uvCover = arr => { if (!arr) return 0; let s = 0; for (let i = 0; i < arr.length; i++) s += arr[i]; return s / (arr.length * 255); };
async function blobPixels(blob) {
  const bm = await createImageBitmap(blob), c = mk(bm.width, bm.height), x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(bm, 0, 0); if (bm.close) bm.close(); return x.getImageData(0, 0, c.width, c.height);
}
function UvLayers(api, store, getCur) {
  const U = { ...UV_DEF, ...(store.get("uv") || {}) };
  let src = null, srcBlob = null, base = "design", busy = false;
  const form = el("div"), info = el("p", { className: "hint" }), warn = el("p", { className: "hint uvwarn" });
  const pv = [["Colour", "checker"], ["White ink", "#3a3f4a"], ["Varnish", "#1d2a3a"]].map(([t, bg]) => { const c = mk(10, 10); c.className = "uvc"; return { t, bg, c, cap: el("span") }; });
  const grid = el("div", { className: "uvgrid" }, ...pv.map(p => el("figure", {}, p.c, el("figcaption", {}, el("b", { textContent: p.t }), p.cap))));
  const go = el("button", { className: "primary", textContent: "Download UV layers (ZIP)", onclick: () => download() });
  const modal = el("div", { className: "modal" }, el("div", { className: "box uvbox" },
    el("h2", { textContent: "UV print layers — colour, white ink, varnish" }),
    el("p", { className: "hint", textContent: "Makes three files the same size as your export, ready to stack in xTool Studio: the colour art, where white ink goes, and where clear varnish goes." }),
    el("div", { className: "uvcols" }, form, el("div", {}, grid, info, warn)),
    el("div", { className: "btns" }, go, el("button", { className: "sm", textContent: "Close", onclick: () => modal.classList.remove("show") }))));
  const pct = v => Math.round(v * 100) + "%", mm = px => (px / 300 * 25.4).toFixed(2);
  const specs = [
    { h: "White ink" },
    { l: "White layer", t: "select", k: "white", o: [["full", "Full underbase"], ["dark", "Skip dark areas"], ["none", "No white layer"]] },
    { t: "note", l: "Full underbase puts white under everything that prints. Skip dark areas leaves black parts unprinted so a black blank shows through." },
    { l: "Skip areas darker than (%)", t: "range", k: "dark", min: 2, max: 60 },
    { l: "Shrink white by (px at 300 DPI) — stops white showing at the edges", t: "range", k: "choke", min: 0, max: 12 },
    { h: "Varnish (clear gloss)" },
    { l: "Varnish layer", t: "select", k: "varnish", o: [["full", "Whole design"], ["gloss", "Highlights only"], ["white", "Same shape as the white"], ["none", "No varnish"]] },
    { t: "note", l: "Highlights only puts gloss on the bright parts, which makes them pop against the matte areas." },
    { l: "Highlights brighter than (%)", t: "range", k: "gloss", min: 20, max: 95 },
    { l: "Shrink varnish by (px at 300 DPI)", t: "range", k: "vchoke", min: 0, max: 12 },
    { t: "btns", b: [["Reset", () => { Object.assign(U, UV_DEF); store.set("uv", U); sync(); preview(); }]] },
  ];
  function sync() {
    const sp = specs.filter(x => (x.k === "dark" && U.white !== "dark") || (x.k === "gloss" && U.varnish !== "gloss") || (x.k === "choke" && U.white === "none") || (x.k === "vchoke" && U.varnish === "none"));
    buildForm(form, U, specs.filter(x => !sp.includes(x)), k => { store.set("uv", U); if (k === "white" || k === "varnish") sync(); preview(); });
  }
  function preview() {
    if (!src) return;
    const S = 300, k = Math.min(1, S / Math.max(src.width, src.height)), w = Math.max(1, Math.round(src.width * k)), h = Math.max(1, Math.round(src.height * k));
    const small = mk(w, h), sx = small.getContext("2d", { willReadFrequently: true }); sx.drawImage(src._canvas, 0, 0, w, h);
    const im = sx.getImageData(0, 0, w, h), m = uvMasks(im, U, k);
    const layers = [small, m.white && uvMaskCanvas(m.white, w, h), m.varnish && uvMaskCanvas(m.varnish, w, h, [150, 205, 255])];
    pv.forEach((p, i) => {
      p.c.width = w; p.c.height = h; const x = p.c.getContext("2d");
      if (p.bg === "checker") { for (let yy = 0; yy < h; yy += 10) for (let xx = 0; xx < w; xx += 10) { x.fillStyle = ((xx + yy) / 10) % 2 ? "#3a3f4a" : "#2c3038"; x.fillRect(xx, yy, 10, 10); } } else { x.fillStyle = p.bg; x.fillRect(0, 0, w, h); }
      if (layers[i]) x.drawImage(layers[i], 0, 0); else { x.fillStyle = "#9aa1ad"; x.font = "13px system-ui"; x.textAlign = "center"; x.fillText("Off", w / 2, h / 2); }
    });
    pv[0].cap.textContent = ""; pv[1].cap.textContent = m.white ? pct(uvCover(m.white)) + " of the area" : "off"; pv[2].cap.textContent = m.varnish ? pct(uvCover(m.varnish)) + " of the area" : "off";
    const solid = uvCover(m.white) > .985 && U.white === "full";
    warn.textContent = solid ? "Your design has a solid background, so white covers the whole print area. Turn on a transparent background in the tool if you only want white under the art." : "";
  }
  async function open() {
    const cur = getCur(); if (!cur || !cur.print) return api.status("This tool can't make UV layers yet.");
    if (busy) return; busy = true; api.status("Rendering at print size…"); modal.classList.add("show"); go.disabled = true; info.textContent = "Rendering your design at print size…";
    try {
      const pr = cur.print(); srcBlob = await pr.blob; base = pr.base || "design";
      const im = await blobPixels(srcBlob), c = mk(im.width, im.height); c.getContext("2d").putImageData(im, 0, 0); src = im; src._canvas = c;
      info.textContent = `${im.width} × ${im.height} px = ${(im.width / 300).toFixed(2)} × ${(im.height / 300).toFixed(2)} in at 300 DPI. Shrink of 1 px = ${mm(1)} mm.`;
      sync(); preview(); go.disabled = false; api.status("Ready");
    } catch (e) { info.textContent = "Could not render this design: " + (e && e.message || e); api.status("UV layers failed"); }
    finally { busy = false; }
  }
  async function download() {
    if (!src || busy) return; busy = true; go.disabled = true; api.status("Building white and varnish layers…");
    try {
      await new Promise(r => setTimeout(r, 30));
      const m = uvMasks(src, U, 1), w = src.width, h = src.height, files = [];
      const add = async (name, blob) => files.push({ name, data: new Uint8Array(await blob.arrayBuffer()) });
      await add(`${base}_1-color.png`, srcBlob);
      if (m.white) await add(`${base}_2-white.png`, await withDpi(await toBlob(uvMaskCanvas(m.white, w, h)), 300));
      if (m.varnish) await add(`${base}_3-varnish.png`, await withDpi(await toBlob(uvMaskCanvas(m.varnish, w, h)), 300));
      files.push({ name: "HOW-TO-PRINT.txt", data: new TextEncoder().encode(howTo(w, h, m)) });
      await api.emit(Promise.resolve(makeZip(files)), `${base}_uv-layers.zip`, { tool: "uv", white: U.white, varnish: U.varnish });
    } catch (e) { api.status("UV layers failed: " + (e && e.message || e)); }
    finally { busy = false; go.disabled = false; }
  }
  function howTo(w, h, m) {
    const L = [
      `UV print layers made in PrAjo Create: ${base}`,
      `Every file is ${w} x ${h} px at 300 DPI (${(w / 300).toFixed(2)} x ${(h / 300).toFixed(2)} in). Keep them the same size and place them exactly on top of each other.`,
      "",
      `1-color.png: the colour artwork. Print it with colour ink only. If xTool Studio also adds white under this layer by itself, turn that off or reduce it for this layer, so white is not printed twice.`,
    ];
    if (m.white) L.push(`2-white.png: where white ink goes (white = ink, transparent = none). Set this layer to white ink only. Soft edges carry partial ink.`);
    if (m.varnish) L.push(`3-varnish.png: where clear varnish goes. Set this layer to varnish only. More varnish passes give more gloss.`);
    L.push("", "xTool Studio 1.11 and later can print a picture with white ink, varnish or fluorescent ink only, and can print by greyscale so brighter areas get more ink. These masks are pure white with transparency, so they work either way.",
      "If you'd rather keep it simple, print 1-color.png alone in White + Color mode and xTool Studio makes the white from the transparency.",
      "Run a small test piece first: blanks and ink settings vary.",
      "", "Settings used:",
      `- White: ${U.white}${U.white === "dark" ? ` (skip darker than ${U.dark}%)` : ""}, shrink ${U.choke} px (${mm(U.choke)} mm)`,
      `- Varnish: ${U.varnish}${U.varnish === "gloss" ? ` (brighter than ${U.gloss}%)` : ""}, shrink ${U.vchoke} px (${mm(U.vchoke)} mm)`);
    return L.join("\r\n");
  }
  sync();
  return { open, modal };
}

/* ═════════════════════════ mount ═════════════════════════ */
function mount(host, opts) {
  opts = Object.assign({ onExport: null, download: true, loadFonts: true, storageKey: "graphicforge.v1", fontBase: SCRIPT_BASE + "fonts/", assetBase: SCRIPT_BASE + "assets/subjects/", title: "GraphicForge Studio", mode: "poster" }, opts);
  registerPrajoFonts(opts.fontBase); ASSET_BASE = opts.assetBase || ASSET_BASE; POOL_BASE = opts.poolBase || POOL_BASE; ORN_BASE = opts.ornamentBase || ORN_BASE; ORN_HIRES = opts.ornamentHires === false ? null : opts.ornamentHires || (opts.ornamentBase ? opts.ornamentBase + "hires/" : ORN_HIRES); FONT_ALLOW = opts.fontFamilies || null; STREET_BASE = opts.streetBase || STREET_BASE; POOL_OVERRIDE = opts.pool || null;
  if (opts.loadFonts && !document.getElementById("gf-fonts")) document.head.append(el("link", { id: "gf-fonts", rel: "stylesheet", href: FONT_URL }));
  const root = host.attachShadow ? (host.shadowRoot || host.attachShadow({ mode: "open" })) : host;
  root.innerHTML = ""; root.append(el("style", { textContent: CSS }));
  const store = { get: k => { try { return JSON.parse(localStorage.getItem(opts.storageKey + "." + k) || "null"); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(opts.storageKey + "." + k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
  const stEl = el("span", { className: "st", textContent: "Ready" }), top = el("div", { className: "top" }, el("b", { textContent: opts.title }));
  const asideBox = el("aside"), mainBox = el("main"), body = el("div", { className: "body" }, asideBox, mainBox), shell = el("div", { className: "gf" }, top, body);
  const api = {
    status: t => { stEl.textContent = t; },
    async emit(blobP, name, meta) {
      const blob = await blobP; if (opts.onExport) { try { await opts.onExport(blob, name, meta); } catch (e) { console.error(e); } }
      if (opts.download) { const a = el("a", { href: URL.createObjectURL(blob), download: name }); root.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); }
      api.status("Exported " + name);
    },
  };
  const tools = { poster: PosterTool(api), fx: PhotoFx(api), sticker: StickerTool(api), ornaments: OrnamentTool(api), info: InfoTool(api, store) }; let cur = null; const btns = {};
  // tools added by other scripts (forge/layers.js) through GraphicForge.addTool
  for (const make of EXTRA_TOOLS) { try { const t = make(api, { store, util: UTIL, root, show: id => show(id) }); if (t && t.id) { tools[t.id] = t; if (t.css) root.append(el("style", { textContent: t.css })); } } catch (e) { console.error("GraphicForge tool failed to load", e); } }
  function show(id) {
    if (cur && cur.hide) cur.hide();
    cur = tools[id]; Object.entries(btns).forEach(([k, b]) => b.classList.toggle("on", k === id));
    asideBox.replaceChildren(cur.panel); mainBox.replaceChildren(...cur.main); if (toLayers) toLayers.hidden = cur === tools.layers; if (cur.shown) cur.shown(); cur.render();
  }
  Object.entries(tools).forEach(([id, t]) => { btns[id] = el("button", { textContent: t.label, onclick: () => show(id) }); top.append(btns[id]); if (t.extraNodes) t.extraNodes.forEach(n => shell.append(n)); });
  const uv = UvLayers(api, store, () => cur); shell.append(uv.modal);
  const toLayers = tools.layers && el("button", { textContent: "Send to Layers", title: "Open this design as a layer in the Layer Editor", onclick: async () => {
    if (!cur || cur === tools.layers || !cur.print) return; api.status("Rendering…");
    try { const pr = cur.print(); await tools.layers.addImageBlob(await pr.blob, pr.base); show("layers"); } catch (e) { api.status("Could not send: " + (e && e.message || e)); }
  } });
  top.append(el("span", { className: "sp" }), ...(toLayers ? [toLayers] : []), el("button", { textContent: "UV layers…", title: "Export colour, white ink and varnish files for UV printing", onclick: () => uv.open() }), stEl); root.append(shell);
  document.fonts && document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", () => cur && cur.render());
  show(tools[opts.mode] ? opts.mode : "poster");
  return { show, render: () => cur.render(), exportPNG: (scale = 2) => cur.exportBlob(scale), uvLayers: () => uv.open(), getState: () => cur.state(), tools };
}
/* other scripts can add a tool: GraphicForge.addTool((api, ctx) => ({ id, label, panel, main, render, exportBlob, print, css })) before mount() */
const EXTRA_TOOLS = [];
const UTIL = { el, mk, sect, buildForm, readImg, dataImg, toBlob, withDpi, slug, hexOk, makeZip, poolList, fonts: () => allowF([...PRAJO, "Bebas Neue", "Anton", "Oswald", "Montserrat", "Poppins", "Cinzel", "Fraunces", "Playfair Display", "Great Vibes", "Dancing Script", "Pacifico", "Lobster", "Satisfy", "Caveat", "Permanent Marker", "Archivo Black", "Rubik Mono One", "Zilla Slab", "Lilita One", "Fredoka", "Manrope"]) };
window.GraphicForge = { mount, version: "1.2.0", addTool: f => { EXTRA_TOOLS.push(f); }, util: UTIL };
})();
