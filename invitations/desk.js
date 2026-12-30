/* Shared by the order page, the couple's page and the owner's page. */
export const $ = i => document.getElementById(i);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const usd = c => '$' + (c / 100).toFixed(c % 100 ? 2 : 0);
export async function api(action, body = {}, headers = {}) {
  let r; try { r = await fetch('/invitations/api', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ action, ...body }) }) } catch { throw new Error('We could not reach the store. Check your connection and try again.') }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Please try again.'), { code: d.code }); return d;
}
let t; export const toast = m => { let e = $('toast'); if (!e) { e = document.createElement('div'); e.id = 'toast'; e.setAttribute('role', 'status'); document.body.append(e) } e.textContent = m; e.hidden = false; clearTimeout(t); t = setTimeout(() => e.hidden = true, 3200) };
/* photos wait in this browser (put there by the design page) until an order is sent */
export const shelf = fn => new Promise((ok, no) => { const r = indexedDB.open('invitation-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onerror = no; r.onsuccess = () => { const db = r.result, q = fn(db.transaction('p', 'readwrite').objectStore('p')); q.onsuccess = () => { ok(q.result); db.close() }; q.onerror = () => { no(); db.close() } } });
export const chosen = () => { try { return JSON.parse(localStorage.getItem('invitation-order-1')) } catch { return null } };
export async function pictures(o) {
  const P = await shelf(s => s.get('all')).catch(() => null) || {}, share = await shelf(s => s.get('share')).catch(() => ''), out = {}, film = o.design.kind === 'hindu-grand';
  if (P.our && !film) out.our = P.our; if (!film) (P.reel || []).slice(0, 6).forEach((p, i) => out['r' + i] = p);
  for (const k of o.design.S.events) if (P.events?.[k]) out['e-' + k] = P.events[k];
  if (share) out.share = { src: share, x: 50, y: 50 }; return out;
}
export const listed = pics => Object.entries(pics).map(([slot, p]) => ({ slot, x: p.x, y: p.y, path: p.path || '' }));
const blob = async u => { const [h, d] = u.split(','), b = atob(d), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: /data:([^;]+)/.exec(h)[1] }) };
/* returns the slots that did not make it */
export async function send(pics, uploads, tell) {
  const all = Object.entries(uploads), bad = []; let n = 0;
  for (const [slot, url] of all) { tell?.(`Sending photo ${++n} of ${all.length}…`); let ok = false; for (let i = 0; i < 3 && !ok; i++) { try { const r = await fetch(url, { method: 'PUT', headers: { 'content-type': 'image/jpeg' }, body: await blob(pics[slot].src) }); ok = r.ok || r.status === 409 } catch {} if (!ok) await new Promise(r => setTimeout(r, 900 * (i + 1))) } if (!ok) bad.push(slot) }
  return bad;
}
/* The sign-in of the store admin, kept in this browser by the admin and orders pages. The database checks it every time. */
export const ownerPass = () => { try { return { authorization: 'Bearer ' + JSON.parse(localStorage.getItem('sb-mrnnrmyvjkyjcjnfomna-auth-token')).access_token } } catch { return {} } };
const KEYS = 'invitation-links'; // the private links of orders made in this browser, so coming back from the payment page works
export const links = () => { try { return JSON.parse(localStorage.getItem(KEYS)) || {} } catch { return {} } };
export const keepLink = (code, token) => { const l = links(); l[code] = token; try { localStorage.setItem(KEYS, JSON.stringify(l)) } catch {} };
export async function copy(text, done = 'Copied') { try { await navigator.clipboard.writeText(text); toast(done) } catch { prompt('Copy this:', text) } }
