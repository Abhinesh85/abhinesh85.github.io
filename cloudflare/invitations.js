/* Couples' own invitations.
   /i/<names>            the invitation, with its own title and picture for WhatsApp and texts
   /i/<names>?g=<code>   the same, for one household
   /i/<names>?preview=…  before it is live, for the couple
   /invitations/status   whether orders are open, for the shop's links
   /invitations/         hidden from Google until orders are open; /sitemap.xml lists it from then on
   /invitations/api      passes the order page's and guests' requests to the store's database function */
const SUPABASE = 'https://mrnnrmyvjkyjcjnfomna.supabase.co', KEY = 'sb_publishable_yRYTwn_RktQUGMaqwiQVAA_Gb1ei78b'; // the public key the shop pages already carry
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ask = (env, body, request) => fetch(`${env.INVITE_API || SUPABASE}/functions/v1/invitations`, { method: 'POST', body, headers: { 'content-type': 'application/json', apikey: KEY,
  authorization: request.headers.get('authorization') || 'Bearer ' + KEY, 'x-guest-ip': request.headers.get('cf-connecting-ip') || '' } });

export async function api(request, env) {
  if (request.method !== 'POST') return new Response('POST only', { status: 405 });
  const from = request.headers.get('origin');
  if (from && new URL(from).host !== new URL(request.url).host) return new Response('Not allowed', { status: 403 });
  if (+request.headers.get('content-length') > 120000) return new Response('Too large', { status: 413 });
  try { const r = await ask(env, await request.text(), request); return new Response(r.body, { status: r.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } }) }
  catch { return Response.json({ error: 'We could not reach the store just now. Please try again in a minute.' }, { status: 502 }) }
}

/* true, false, or null when the store cannot be reached. Remembered for five minutes, so opening or closing orders shows within that time. */
async function isOpen(request, env) {
  const key = new Request(new URL('/invitations/status?kept', request.url)), kept = await caches.default.match(key).catch(() => null);
  if (kept) return (await kept.json()).open;
  try {
    const r = await fetch(`${env.INVITE_API || SUPABASE}/functions/v1/invitations`, { method: 'POST', body: '{"action":"settings"}', signal: AbortSignal.timeout(4000),
      headers: { 'content-type': 'application/json', apikey: KEY, authorization: 'Bearer ' + KEY } });
    if (!r.ok) return null;
    const open = (await r.json()).open === true;
    await caches.default.put(key, Response.json({ open }, { headers: { 'cache-control': 'max-age=300' } })).catch(() => {});
    return open;
  } catch { return null }
}
export async function status(request, env) {
  const open = await isOpen(request, env);
  return Response.json({ open: open === true }, { headers: { 'cache-control': open === null ? 'no-store' : 'public, max-age=300' } });
}
export async function salesPage(request, env) {
  const [open, page] = await Promise.all([isOpen(request, env), env.ASSETS.fetch(new Request(new URL('/invitations/', request.url), request))]);
  if (open !== false) return page; // when unsure say nothing, so a short outage never takes the page out of Google
  const out = new Response(page.body, page);
  out.headers.set('x-robots-tag', 'noindex');
  return out;
}
export async function sitemap(request, env) {
  const headers = new Headers(request.headers);
  headers.delete('if-none-match'); headers.delete('if-modified-since');
  const [open, file] = await Promise.all([isOpen(request, env), env.ASSETS.fetch(new Request(request.url, { headers }))]);
  if (!open || !file.ok) return file;
  const line = '  <url><loc>https://prajocustomstudio.com/invitations/</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>\n';
  return new Response((await file.text()).replace('</urlset>', line + '</urlset>'), { headers: { 'content-type': 'application/xml', 'cache-control': 'public, max-age=300' } });
}

const note = (title, text, status) => new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px;background:#0a1220;color:#f5ecdc;font:19px/1.6 Georgia,serif}h1{font-weight:400;font-size:34px;line-height:1.2;margin:0 0 10px}p{margin:0 auto;max-width:30em}</style></head><body><h1>${esc(title)}</h1><p>${esc(text)}</p></body></html>`, { status, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });

export async function invitation(request, env) {
  const url = new URL(request.url), slug = url.pathname.slice(3).replace(/\/$/, '').toLowerCase();
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return note('We could not find this invitation', 'Please check the link with the family who sent it.', 404);
  let d;
  try { const r = await ask(env, JSON.stringify({ action: 'view', slug, guest: url.searchParams.get('g') || '', preview: url.searchParams.get('preview') || '' }), request); if (!r.ok) throw 0; d = await r.json() }
  catch { return note('One moment', 'The invitation could not open just now. Please try again in a minute.', 503) }
  if (d.state === 'missing') return note('We could not find this invitation', 'Please check the link with the family who sent it.', 404);
  if (d.state === 'early') return note('Not open yet', 'This invitation is still being prepared. Please come back soon.', 404);
  if (d.state === 'over') return note(d.title, 'This invitation has closed. Thank you for celebrating.', 410);
  if (d.state === 'own') return note(d.title, 'Please open the link the family sent to you. Each household has its own.', 403);
  const home = '/invitations/design/' + (d.invite.kind === 'hindu-grand' ? 'grand/' : ''), page = await env.ASSETS.fetch(new Request(new URL(home, url)));
  if (!page.ok) return note('One moment', 'The invitation could not open just now. Please try again in a minute.', 503);
  const here = url.origin + '/i/' + slug, line = d.line || 'Tap to open your invitation.', pic = d.share || url.origin + '/invitations/img/share.jpg';
  const head = `<base href="${home}"><script>window.INVITE=${JSON.stringify(d.invite).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ')}</script>
<title>${esc(d.title)}</title><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta name="description" content="${esc(line)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(d.title)}"><meta property="og:description" content="${esc(line)}"><meta property="og:url" content="${esc(here)}">
<meta property="og:image" content="${esc(pic)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`;
  // the sample's own title and link picture sit between these two marks; the couple's take their place
  const html = (await page.text()).replace(/<!--about-->[\s\S]*?<!--\/about-->/, () => head);
  return new Response(html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });
}
