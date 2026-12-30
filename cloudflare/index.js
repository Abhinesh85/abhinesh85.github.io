import { api, invitation, salesPage, sitemap, status } from './invitations.js';
/* 0. Couples' invitations: see invitations.js.
   1. Keeps today's addresses (/tumbler.html) without redirecting them.
   2. iPhones play video and sound only when a server can send part of a file, which plain static files here cannot do. */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/invitations/api') return api(request, env);
    if (url.pathname === '/invitations/status') return status(request, env);
    if (url.pathname === '/invitations/' || url.pathname === '/invitations/index.html') return salesPage(request, env);
    if (url.pathname === '/sitemap.xml') return sitemap(request, env);
    if (url.pathname.startsWith('/i/')) return invitation(request, env);
    if (url.pathname.endsWith('.html')) {
      url.pathname = url.pathname.replace(/(index)?\.html$/, '');
      return env.ASSETS.fetch(new Request(url, request));
    }
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
    const headers = new Headers(request.headers);
    headers.delete('range');
    const file = await env.ASSETS.fetch(new Request(url, { method: request.method, headers }));
    const out = new Headers(file.headers);
    out.set('accept-ranges', 'bytes');
    if (!range || file.status !== 200 || (!range[1] && !range[2])) return new Response(file.body, { status: file.status, headers: out });
    const data = await file.arrayBuffer(), size = data.byteLength;
    const from = range[1] ? +range[1] : Math.max(0, size - +range[2]);
    const to = range[1] && range[2] ? Math.min(+range[2], size - 1) : size - 1;
    if (from > to) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    out.set('content-range', `bytes ${from}-${to}/${size}`);
    out.set('content-length', String(to - from + 1));
    return new Response(request.method === 'HEAD' ? null : data.slice(from, to + 1), { status: 206, headers: out });
  },
};
