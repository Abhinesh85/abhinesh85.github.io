// PrAjo invitations: orders, the couple's private page, guests' replies, and the owner's list.
// Deploy with verify_jwt off: customers and guests have no account. Owner actions check the store sign-in and authenticator code here.
//
// Anyone:       settings · create
// The couple:   mine · save_design · pay · approve · guests_add · guest_set · guest_del · open_link · ask · reply_del     (body.token, their private link)
// Guests:       view (called by the website, not by phones) · reply · claim · release · vote
// The owner:    owner_list · owner_set · owner_delete
// Packages and the open/closed switch are plain tables (invite_packages, invite_config) that the store admin edits directly.
//
// Secrets, all shared with the store's checkout: STRIPE_SECRET_KEY, TELEGRAM_BOT_TOKEN, RESEND_API_KEY, RESEND_FROM.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const env = (k: string, d = "") => Deno.env.get(k) ?? d;
const URL_ = env("SUPABASE_URL"), SHOP = env("SHOP_URL", "https://prajocustomstudio.com");
const OWNER = env("OWNER_EMAIL", "abhi.prasad85@gmail.com").toLowerCase();
const STRIPE = env("STRIPE_SECRET_KEY"), TG = env("TELEGRAM_BOT_TOKEN"), RESEND = env("RESEND_API_KEY"), FROM = env("RESEND_FROM");
const BUCKET = "invite-photos";
function serviceKey(): string {
  const k = env("SUPABASE_SERVICE_ROLE_KEY");
  if (k) return k;
  try { return Object.values(JSON.parse(env("SUPABASE_SECRET_KEYS", "{}")))[0] as string; } catch { return ""; }
}
const db = createClient(URL_, serviceKey(), { auth: { persistSession: false } });

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
class Stop extends Error { constructor(message: string, public status = 400, public code = "") { super(message); } }
// deno-lint-ignore no-explicit-any
type Row = Record<string, any>;
const text = (s: unknown, max: number) => (typeof s === "string" || typeof s === "number" ? String(s) : "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, max);
const whole = (n: unknown, lo: number, hi: number, d = lo) => { const x = Math.round(Number(n)); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
const LET = "abcdefghjkmnpqrstuvwxyz23456789";
const rand = (n: number) => { let s = ""; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 248 && s.length < n) s += LET[b % 31]; return s; };
const sha = async (t: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const must = <T>(r: { data: T; error: { message: string; code?: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };
const usd = (c: number) => "$" + (c / 100).toFixed(c % 100 ? 2 : 0);

async function limit(key: string, n: number, every: string) {
  const { data, error } = await db.rpc("rate_ok", { p_key: "inv:" + key, p_limit: n, p_window: every });
  if (error) { console.error("rate_ok:", error.message); return; }
  if (data === false) throw new Stop("Too many tries just now. Please wait a few minutes and try again.", 429);
}
async function visitor(req: Request) { return (await sha("inv:" + (req.headers.get("x-guest-ip") || req.headers.get("x-forwarded-for") || "").split(",")[0].trim())).slice(0, 16); }

/* ---------- what a design may hold: plain words and choices only ---------- */
const KINDS = ["nikkah", "hindu-grand", "hindu", "christian", "hmong", "filipino", "mexican", "debut", "quinceanera", "birthday", "kids", "baby-shower", "housewarming"];
const FILM = ["hindu-grand"];
function plain(v: unknown, depth = 0): unknown {
  if (depth > 5) return null;
  if (typeof v === "string") return text(v, 600);
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "boolean" || v === null) return v;
  if (Array.isArray(v)) return v.slice(0, 20).map((x) => plain(x, depth + 1));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).slice(0, 40).filter(([k]) => /^[A-Za-z0-9_-]{1,24}$/.test(k) && k !== "__proto__").map(([k, x]) => [k, plain(x, depth + 1)]));
  return null;
}
function readDesign(d: Row) {
  const kind = text(d?.kind, 30);
  if (!KINDS.includes(kind)) throw new Stop("Please choose a design first.");
  const S = plain(d.S) as Row, film = plain(d.film ?? null) as Row | null, date = text(S?.date, 10), title = text(d.title, 120), link = text(d.link, 80);
  if (!S || !/^20\d\d-\d\d-\d\d$/.test(date) || Number.isNaN(Date.parse(date)) || !Array.isArray(S.events) || !S.events.length || !title) throw new Stop("Something in the design is missing. Please open it again and check the names, date and events.");
  const events = Object.fromEntries(Object.entries((plain(d.events) ?? {}) as Row).slice(0, 8).map(([k, v]) => [k, text(v, 60)]));
  if (JSON.stringify({ S, film }).length > 40000) throw new Stop("That is more text than an invitation can hold. Please shorten it a little.");
  return { kind, title, date, link, design: { S, events, line: text(d.line, 200), ...(film ? { film } : {}) } };
}
const SLOT = /^(our|r[0-5]|e-[a-z]{1,20}|share)$/;
type Photo = { path: string; x: number; y: number };
/* keeps photos already uploaded for this invitation, and hands out one-time upload links for new ones */
async function readPhotos(id: string, list: unknown, old: Row, allowed: boolean) {
  const photos: Record<string, Photo> = {}, uploads: Record<string, string> = {}, had = new Set(Object.values(old).map((p) => (p as Photo).path));
  for (const p of (Array.isArray(list) ? list : []).slice(0, 14) as Row[]) {
    const slot = text(p?.slot, 24);
    if (!SLOT.test(slot) || (!allowed && slot !== "share")) continue;
    let path = text(p.path, 120);
    if (!had.has(path)) {
      path = `${id}/${rand(20)}.jpg`;
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path);
      if (error || !data) throw new Error("upload link: " + error?.message);
      uploads[slot] = data.signedUrl;
    }
    photos[slot] = { path, x: whole(p.x, 0, 100, 50), y: whole(p.y, 0, 100, 35) };
  }
  if (!photos.share && old.share) photos.share = old.share;
  return { photos, uploads };
}
const photoUrl = (p: string) => `${URL_}/storage/v1/object/public/${BUCKET}/${p}`;
async function sweep(old: Row, now: Row) {
  const keep = new Set(Object.values(now).map((p) => (p as Photo).path)), gone = Object.values(old).map((p) => (p as Photo).path).filter((p) => !keep.has(p));
  if (gone.length) await db.storage.from(BUCKET).remove(gone);
}

/* ---------- telling people ---------- */
async function telegram(msg: string) {
  try {
    const { data } = await db.from("app_kv").select("value").eq("key", "tg_chat_id").maybeSingle();
    if (!TG || !data?.value) return;
    const r = await fetch(`https://api.telegram.org/bot${TG}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: data.value, text: msg.slice(0, 3500), parse_mode: "HTML", disable_web_page_preview: true }) });
    if (!r.ok) console.error("telegram:", r.status);
  } catch (e) { console.error("telegram:", (e as Error).message); }
}
async function email(to: string, subject: string, title: string, body: string) {
  if (!RESEND || !FROM) return false;
  const html = `<!doctype html><html><body style="margin:0;background:#f4efe6;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#1f2430"><div style="max-width:560px;margin:0 auto;padding:20px 14px"><div style="background:#0d1526;color:#f5ecdc;padding:18px 22px;border-radius:14px 14px 0 0;font-size:20px;font-weight:700">PrAjo Custom Studio</div><div style="background:#fff;padding:22px;border-radius:0 0 14px 14px;line-height:1.55;font-size:16px"><h2 style="margin:0 0 12px;font-size:21px">${esc(title)}</h2>${body}<p style="margin:22px 0 0;font-size:14px;color:#556">Questions? Just reply to this email.</p></div></div></body></html>`;
  try {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: FROM, to: [to], reply_to: env("REPLY_TO", OWNER), subject, html }) });
    if (!r.ok) console.error("email:", r.status, (await r.text()).slice(0, 200));
    return r.ok;
  } catch (e) { console.error("email:", (e as Error).message); return false; }
}
const button = (href: string, label: string) => `<p style="margin:18px 0"><a href="${esc(href)}" style="display:inline-block;background:#0f1b2e;color:#fff;text-decoration:none;font-weight:700;padding:13px 24px;border-radius:24px">${esc(label)}</a></p>`;
const yours = (token: string) => `${SHOP}/invitations/yours/#${token}`;

/* ---------- Stripe ---------- */
function form(o: unknown, at = "", out = new URLSearchParams()) {
  if (o === undefined || o === null) return out;
  if (typeof o === "object") for (const [k, v] of Object.entries(o as Row)) form(v, at ? `${at}[${k}]` : k, out);
  else out.append(at, String(o));
  return out;
}
async function stripe(method: string, path: string, body?: Row, once = "") {
  const r = await fetch(`https://api.stripe.com/v1/${path}`, { method, headers: { Authorization: `Bearer ${STRIPE}`, "Content-Type": "application/x-www-form-urlencoded", ...(once ? { "Idempotency-Key": once } : {}) }, body: body && form(body).toString() });
  const d = await r.json();
  if (!r.ok) throw new Error(d?.error?.message ?? `Stripe ${r.status}`);
  return d;
}
async function openPayment(row: Row) {
  if (!STRIPE) throw new Stop("Card payment isn't available right now. Please email us.", 503);
  if (row.price_cents < 100) throw new Stop("This order has no price yet. We will write to you.", 409);
  if (row.stripe_session) {
    const s = await stripe("GET", `checkout/sessions/${row.stripe_session}`);
    if (s.payment_status === "paid") { await markPaid(row, "card"); return { paid: true }; }
    if (s.status === "open" && s.amount_total === row.price_cents && s.url) return { url: s.url };
    if (s.status === "open") await stripe("POST", `checkout/sessions/${row.stripe_session}/expire`).catch(() => {});
    if (s.status === "complete") return { waiting: true };   // a slow payment method is still clearing
  }
  const s = await stripe("POST", "checkout/sessions", {
    mode: "payment", customer_email: row.customer_email, client_reference_id: row.code,
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: row.price_cents, product_data: { name: `Invitation website, ${row.package_name}`, description: row.title } } }],
    success_url: `${SHOP}/invitations/yours/?paid=${row.code}`, cancel_url: `${SHOP}/invitations/yours/?order=${row.code}`,
    metadata: { source: "prajo-invitations", invitation: row.code }, payment_intent_data: { description: `PrAjo invitation ${row.code}` },
  });
  // The shop's checkout function hears about every Stripe payment. This note tells it that this one is not a shop order.
  const note = await db.from("app_kv").upsert({ key: `done_${s.id}`, value: "invitation" });
  if (note.error) throw new Error("app_kv: " + note.error.message);
  must(await db.from("invitations").update({ stripe_session: s.id }).eq("id", row.id));
  return { url: s.url };
}
async function markPaid(row: Row, by: string) {
  // only the first call changes the row, so the alert and the email go out once
  const done = must(await db.from("invitations").update({ status: "paid", paid_at: new Date().toISOString(), paid_by: by }).eq("id", row.id).eq("status", "new").select("id")) as Row[];
  if (!done.length) return;
  row.status = "paid"; row.paid_by = by;
  const test = by === "test";
  await telegram(`💌 <b>${test ? `Test order ${esc(row.code)}</b>, no money taken` : `Invitation ${esc(row.code)} is paid</b>, ${usd(row.price_cents)}`}\n${esc(row.title)}, ${esc(row.event_date)}\nCheck the wording, then press "Ready for the couple": ${SHOP}/invitations/orders/`);
  await email(row.customer_email, `Your invitation order ${row.code}`, "Thank you, we have your payment", `${test ? "<p><b>This is a test order. No money was taken.</b></p>" : ""}<p>We received ${usd(row.price_cents)} for <b>${esc(row.title)}</b>. We now read every word, then write to you when it is ready for you to approve. Nothing goes to guests before that.</p><p>Your private page is in the first email we sent you. You can add your guest list there while you wait.</p>`);
}
/* Stripe is asked again whenever the couple or the owner looks, so a closed tab never loses a payment */
async function refresh(row: Row) {
  if (row.status !== "new" || !row.stripe_session || !STRIPE) return;
  try { const s = await stripe("GET", `checkout/sessions/${row.stripe_session}`); if (s.payment_status === "paid") await markPaid(row, "card"); } catch (e) { console.error("payment check:", (e as Error).message); }
}

/* ---------- who is asking ---------- */
async function isOwner(req: Request) {
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (jwt.split(".").length !== 3) return false;
  const { data } = await db.auth.getUser(jwt);
  if ((data?.user?.email ?? "").toLowerCase() !== OWNER) return false;
  try { return JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).aal === "aal2"; } catch { return false; }
}
/* The owner may do everything a customer can, in the customer's place: the request then names the order instead of carrying the private link.
   Only handle() adds a request here, after isOwner() said yes, so nothing in the request itself can claim it. */
const asOwner = new WeakSet<Row>();
async function couple(b: Row) {
  if (asOwner.has(b)) {
    const row = must(await db.from("invitations").select("*").eq("id", text(b.order, 40)).maybeSingle()) as Row | null;
    if (!row) throw new Stop("That order is gone.", 404);
    return row;
  }
  const t = text(b.token, 60);
  if (!/^[a-z0-9]{32}$/.test(t)) throw new Stop("This link is not complete. Please open the one in our email.", 404);
  const row = must(await db.from("invitations").select("*").eq("token_hash", await sha(t)).maybeSingle()) as Row | null;
  if (!row) throw new Stop("We could not find this invitation. Please open the link in our email.", 404);
  if (row.status === "cancelled") throw new Stop("This order was cancelled. Please email us if that is a mistake.", 410);
  return row;
}
async function invite(slug: unknown) {
  const s = text(slug, 60);
  return /^[a-z0-9-]{3,60}$/.test(s) ? must(await db.from("invitations").select("*").eq("slug", s).maybeSingle()) as Row | null : null;
}
/* a guest who may answer: from their household's link, or the open link when the couple left it on */
async function guest(b: Row) {
  const row = await invite(b.slug);
  if (!row || row.status !== "live" || !row.allow_replies) throw new Stop("Replies are closed.", 409, "closed");
  if (Date.now() > Date.parse(row.event_date) + 60 * 864e5) throw new Stop("Replies are closed.", 409, "closed");
  const code = text(b.guest, 8), key = text(b.key, 40);
  if (code) {
    const g = must(await db.from("invite_guests").select("*").eq("invitation_id", row.id).eq("code", code).maybeSingle()) as Row | null;
    if (!g) throw new Stop("This link is no longer in use.", 409, "closed");
    return { row, g, who: "g:" + g.code, seats: g.seats as number, events: g.events as string[], name: g.name as string };
  }
  if (!row.open_link?.on) throw new Stop("Please use your own link.", 409, "closed");
  if (!/^[a-f0-9]{24}$/.test(key)) throw new Stop("Bad request");
  return { row, g: null, who: "k:" + key, seats: whole(row.open_link.seats, 1, 30, 4), events: (row.open_link.events ?? []) as string[], name: "" };
}
const offered = (row: Row, list: string[]) => (row.design.S.events as string[]).filter((k) => !list.length || list.includes(k));

/* ---------- lists for the couple and the owner ---------- */
const forCouple = async (row: Row) => {
  const [g, r, p, v] = await Promise.all([
    db.from("invite_guests").select("*").eq("invitation_id", row.id).order("created_at"),
    db.from("invite_replies").select("*").eq("invitation_id", row.id).order("updated_at", { ascending: false }),
    db.from("invite_parts").select("part, slot, name, wish").eq("invitation_id", row.id).order("slot"),
    db.from("invite_votes").select("vote").eq("invitation_id", row.id)]);
  const votes = { blue: 0, pink: 0 } as Record<string, number>;
  for (const x of must(v) as Row[]) votes[x.vote]++;
  return {
    code: row.code, slug: row.slug, status: row.status, kind: row.kind, title: row.title, date: row.event_date, design: row.design, preview: row.preview_key,
    photos: Object.fromEntries(Object.entries(row.photos).map(([k, x]) => [k, { ...(x as Photo), url: photoUrl((x as Photo).path) }])),
    package: row.package_name, price: row.price_cents, allowPhotos: row.allow_photos, allowReplies: row.allow_replies, open: row.open_link, notes: row.notes, email: row.customer_email,
    guests: (must(g) as Row[]).map((x) => ({ code: x.code, name: x.name, seats: x.seats, events: x.events, table: x.table_no })),
    replies: (must(r) as Row[]).map((x) => ({ id: x.id, guest: x.who.startsWith("g:") ? x.who.slice(2) : null, name: x.name, answers: x.answers, food: x.food, wish: x.wish, at: x.updated_at })),
    parts: must(p), votes };
};
const readEvents = (row: Row, v: unknown) => (Array.isArray(v) ? v : []).map((x) => text(x, 24)).filter((k) => (row.design.S.events as string[]).includes(k)).slice(0, 8);

const DO: Record<string, (b: Row, req: Request) => Promise<unknown>> = {
  async settings() {
    const [p, c] = await Promise.all([db.from("invite_packages").select("*").eq("visible", true).order("sort"), db.from("invite_config").select("*").eq("id", 1).maybeSingle()]);
    const packages = (must(p) as Row[]).filter((x) => x.price_cents).map((x) => ({ id: x.id, name: x.name, price: x.price_cents, includes: x.includes.split("\n").filter(Boolean), photos: x.photos, replies: x.replies, film: x.film }));
    return { open: !!(must(c) as Row | null)?.open && packages.length > 0, packages };
  },

  async create(b, req) {
    if (text(b.website, 100)) return { ok: true };   // a field people never see; only robots fill it in
    const me = await visitor(req);
    const shop = await DO.settings(b, req) as Row, test = b.test === "free" || b.test === "card", owner = (test || !shop.open) && await isOwner(req);
    if (test && !owner) throw new Stop("Please sign in to the store admin again, then place the test order.", 403);
    if (!owner) { await limit("new:" + me, 6, "1 hour"); await limit("new", 200, "1 day"); }
    if (!shop.open && !owner) throw new Stop("Orders are not open yet. Please email us your date and we will write back.", 409, "closed");
    const pack = must(await db.from("invite_packages").select("*").eq("id", text(b.package, 30)).maybeSingle()) as Row | null;
    if (!pack || !pack.visible || (!pack.price_cents && !owner)) throw new Stop("Please choose a package.");
    const d = readDesign(b.design as Row);
    if (FILM.includes(d.kind) && !pack.film) throw new Stop(`The film invitation is not part of ${pack.name}. Please choose another package or another design.`);
    if (Date.parse(d.date) < Date.now() - 864e5) throw new Stop("The date has already passed. Please change it in the design.");
    const name = text(b.name, 100), mail = text(b.email, 200).toLowerCase();
    if (!name) throw new Stop("Please add your name.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(mail)) throw new Stop("Please check your email address.");
    if (b.agree !== true) throw new Stop("Please confirm that you have read every line.");
    const id = crypto.randomUUID(), token = rand(32), code = "INV-" + rand(6).toUpperCase();
    const base = (d.link || d.title).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 44).replace(/-+$/, "") || "invitation";
    const { photos, uploads } = await readPhotos(id, b.photos, {}, pack.photos);
    must(await db.from("invitations").insert({ id, code, slug: `${base}-${rand(5)}`, token_hash: await sha(token), preview_key: rand(12), kind: d.kind, design: d.design, photos, title: d.title, event_date: d.date,
      package_id: pack.id, package_name: pack.name, price_cents: pack.price_cents ?? 0, allow_photos: pack.photos, allow_replies: pack.replies, customer_name: name, customer_email: mail, customer_phone: text(b.phone, 40), notes: text(b.notes, 3000) }));
    if (b.test !== "free") await telegram(`💌 <b>New invitation order ${esc(code)}</b>, not paid yet\n${esc(d.title)}, ${esc(d.date)}\n${esc(pack.name)}, ${pack.price_cents ? usd(pack.price_cents) : "no price set"}\n${esc(name)} · ${esc(mail)}\n${SHOP}/invitations/orders/`);
    const sent = await email(mail, `Your invitation ${code}: your private page`, "We saved your invitation", `<p>This is your private page for <b>${esc(d.title)}</b>. Use it to pay, see your invitation, add your guest list and read replies. Keep the link to yourselves: whoever has it can change your invitation.</p>${button(yours(token), "Open your page")}`);
    if (b.test === "free") await markPaid(must(await db.from("invitations").select("*").eq("id", id).maybeSingle()) as Row, "test");
    return { code, token, uploads, emailed: sent };
  },

  async mine(b) { const row = await couple(b); await refresh(row); return forCouple(row); },
  async pay(b) {
    const row = await couple(b);
    if (row.status !== "new") return { paid: true };
    await limit("pay:" + row.id, 20, "1 hour");
    return openPayment(row);
  },
  async save_design(b) {
    const row = await couple(b); await limit("save:" + row.id, 60, "1 hour");
    const d = readDesign(b.design as Row);
    const film = must(await db.from("invite_packages").select("film").eq("id", row.package_id).maybeSingle()) as Row | null;
    if (FILM.includes(d.kind) && !FILM.includes(row.kind) && !film?.film && !asOwner.has(b)) throw new Stop("The film invitation is not part of your package. Please email us to change it.");
    const { photos, uploads } = await readPhotos(row.id, b.photos, row.photos, row.allow_photos);
    must(await db.from("invitations").update({ kind: d.kind, design: d.design, photos, title: d.title, event_date: d.date, updated_at: new Date().toISOString() }).eq("id", row.id));
    await sweep(row.photos, photos);
    if (row.status !== "new") await telegram(`✏️ Invitation ${esc(row.code)} was changed by ${asOwner.has(b) ? "you, for the customer" : "the couple"}${row.status === "live" ? " and is already live" : ""}. ${esc(d.title)}\n${SHOP}/invitations/orders/`);
    return { uploads };
  },
  async approve(b) {
    const row = await couple(b);
    if (row.status === "live") return { ok: true };
    if (row.status !== "ready") throw new Stop(row.status === "new" ? "Please pay first." : "We are still reading every word. We will email you when it is ready to approve.", 409);
    const first = must(await db.from("invitations").update({ status: "live", updated_at: new Date().toISOString() }).eq("id", row.id).eq("status", "ready").select("id")) as Row[];
    if (!first.length) return { ok: true }; // pressed twice: the alert and the email go out once
    await telegram(`✅ <b>Invitation ${esc(row.code)} is live</b>: ${asOwner.has(b) ? "you approved it for the customer" : "the couple approved it"}.\n${SHOP}/i/${esc(row.slug)}`);
    const all = !!row.open_link?.on; // one address for everybody, or only a link for each household
    await email(row.customer_email, `Your invitation ${row.code} is live`, "Your invitation is live", `<p><b>${esc(row.title)}</b> is switched on, and guests can open it from now.</p>${all ? button(`${SHOP}/i/${row.slug}`, "Open the invitation") : ""}<p>${row.allow_replies ? `${all ? "You can send that address to everybody, or give each household its own link." : "Each household has its own link."} The links and the replies are on your private page, which is in our first email.` : "Send that address to your guests."}</p>`);
    return { ok: true };
  },
  async guests_add(b) {
    const row = await couple(b), have = must(await db.from("invite_guests").select("code").eq("invitation_id", row.id)) as Row[];
    if (!row.allow_replies) throw new Stop("Guest lists are not part of your package. Please email us to add them.");
    const add = (Array.isArray(b.guests) ? b.guests : []).map((g: Row) => ({ invitation_id: row.id, code: rand(8), name: text(g?.name, 80), seats: whole(g?.seats, 1, 30, 2), events: readEvents(row, g?.events), table_no: text(g?.table, 20) })).filter((g: Row) => g.name);
    if (!add.length) throw new Stop("Please add at least one name.");
    if (have.length + add.length > 600) throw new Stop("A guest list can hold 600 households. Please email us if you need more.");
    must(await db.from("invite_guests").insert(add));
    return forCouple(row);
  },
  async guest_set(b) {
    const row = await couple(b), name = text(b.name, 80);
    if (!name) throw new Stop("Please add a name.");
    must(await db.from("invite_guests").update({ name, seats: whole(b.seats, 1, 30, 2), events: readEvents(row, b.events), table_no: text(b.table, 20) }).eq("invitation_id", row.id).eq("code", text(b.guest, 8)));
    return forCouple(row);
  },
  async guest_del(b) {
    const row = await couple(b), code = text(b.guest, 8), who = "g:" + code;
    must(await db.from("invite_guests").delete().eq("invitation_id", row.id).eq("code", code));
    for (const t of ["invite_replies", "invite_parts", "invite_votes"]) must(await db.from(t).delete().eq("invitation_id", row.id).eq("who", who));
    return forCouple(row);
  },
  async reply_del(b) {
    const row = await couple(b);
    must(await db.from("invite_replies").delete().eq("invitation_id", row.id).eq("id", text(b.id, 40)));
    return forCouple(row);
  },
  async open_link(b) {
    const row = await couple(b), open_link = { on: b.on === true, seats: whole(b.seats, 1, 30, 4), events: readEvents(row, b.events) };
    must(await db.from("invitations").update({ open_link }).eq("id", row.id));
    return forCouple({ ...row, open_link });
  },
  async ask(b) {
    const row = await couple(b), t = text(b.text, 1000); await limit("ask:" + row.id, 10, "1 day");
    if (!t) throw new Stop("Please write what you would like changed.");
    const notes = `${row.notes}\n\n${new Date().toISOString().slice(0, 10)}: ${t}`.trim().slice(-4000);
    must(await db.from("invitations").update({ notes }).eq("id", row.id));
    await telegram(`💬 <b>${esc(row.code)}</b>, ${esc(row.title)}:\n${esc(t)}\n${esc(row.customer_email)}`);
    return forCouple({ ...row, notes });
  },

  /* everything the website needs to draw one invitation. Never holds the couple's email, phone or notes. */
  async view(b) {
    const row = await invite(b.slug), preview = !!row && text(b.preview, 20) === row.preview_key;
    if (!row || row.status === "cancelled") return { state: "missing" };
    if (row.status !== "live" && !preview) return { state: row.status === "off" ? "over" : "early", title: row.status === "off" ? row.title : "" };
    const code = text(b.guest, 8);
    let g: Row | null = null, reply: Row | null = null;
    if (code) g = must(await db.from("invite_guests").select("*").eq("invitation_id", row.id).eq("code", code).maybeSingle()) as Row | null;
    if (!g && !preview && !row.open_link?.on) return { state: "own", title: row.title };
    const [parts, votes] = await Promise.all([db.from("invite_parts").select("part, slot, name, wish").eq("invitation_id", row.id), db.from("invite_votes").select("vote").eq("invitation_id", row.id)]);
    if (g) reply = must(await db.from("invite_replies").select("*").eq("invitation_id", row.id).eq("who", "g:" + g.code).maybeSingle()) as Row | null;
    const taken: Row = {}, v: Record<string, number> = { blue: 0, pink: 0 }, ph = row.photos as Record<string, Photo>, pic = (p: Photo) => ({ src: photoUrl(p.path), x: p.x, y: p.y });
    for (const p of must(parts) as Row[]) (taken[p.part] ??= {})[p.slot] = { name: p.name, wish: p.wish };
    for (const x of must(votes) as Row[]) v[x.vote]++;
    const photos = row.allow_photos ? { our: ph.our ? pic(ph.our) : null, reel: Object.keys(ph).filter((k) => /^r\d$/.test(k)).sort().map((k) => pic(ph[k])), events: Object.fromEntries(Object.keys(ph).filter((k) => k.startsWith("e-")).map((k) => [k.slice(2), pic(ph[k])])) } : {};
    return { state: "ok", title: row.title, line: row.design.line ?? "", share: ph.share ? photoUrl(ph.share.path) : "", invite: {
      slug: row.slug, kind: row.kind, S: row.design.S, film: row.design.film ?? null, photos, taken, votes: v, preview, replies: row.allow_replies,
      open: { seats: whole(row.open_link?.seats, 1, 30, 4), events: row.open_link?.events ?? [] },
      guest: g && { code: g.code, name: g.name, seats: g.seats, events: g.events, table: g.table_no, reply: reply && { reply: reply.answers, food: reply.food, wish: reply.wish, name: reply.name } } } };
  },
  async reply(b, req) {
    await limit("reply:" + await visitor(req), 60, "1 hour");
    const { row, who, seats, events, name, g } = await guest(b), answers: Record<string, number> = {}, sent = (b.reply ?? {}) as Row;
    for (const k of offered(row, events)) { if (sent[k] === undefined) throw new Stop("Please answer for every event."); answers[k] = whole(sent[k], 0, seats, 0); }
    const n = name || text(b.name, 60);
    if (!n) throw new Stop("Please add your name.");
    const had = must(await db.from("invite_replies").select("id").eq("invitation_id", row.id).eq("who", who).maybeSingle()) as Row | null;
    if (!had && !g) { const { count } = await db.from("invite_replies").select("id", { count: "exact", head: true }).eq("invitation_id", row.id); if ((count ?? 0) >= 1500) throw new Stop("Replies are closed.", 409, "closed"); }
    must(await db.from("invite_replies").upsert({ invitation_id: row.id, who, name: n, answers, food: text(b.food, 300), wish: text(b.wish, 1000), updated_at: new Date().toISOString() }, { onConflict: "invitation_id,who" }));
    const c = must(await db.from("invite_config").select("reply_alerts").eq("id", 1).maybeSingle()) as Row | null;
    if (c?.reply_alerts) await telegram(`${had ? "✏️ Changed reply" : "📬 Reply"} for ${esc(row.code)}, ${esc(row.title)}\n<b>${esc(n)}</b>: ${Object.entries(answers).map(([k, x]) => `${esc(row.design.events?.[k] || k)} ${x || "no"}`).join(", ")}`);
    return { ok: true };
  },
  async claim(b, req) {
    await limit("part:" + await visitor(req), 60, "1 hour");
    const { row, who } = await guest(b), part = text(b.part, 20), slot = whole(b.slot, 0, 40, -1), name = text(b.name, 40);
    if (!/^[a-z-]{1,20}$/.test(part) || slot < 0 || !name) throw new Stop("Bad request");
    const mine = must(await db.from("invite_parts").select("slot").eq("invitation_id", row.id).eq("part", part).eq("who", who).maybeSingle()) as Row | null;
    const put = { invitation_id: row.id, part, slot, who, name, wish: text(b.wish, 160) };
    const r = mine ? await db.from("invite_parts").update(put).eq("invitation_id", row.id).eq("part", part).eq("who", who) : await db.from("invite_parts").insert(put);
    if (r.error?.code === "23505") {
      const t = must(await db.from("invite_parts").select("name").eq("invitation_id", row.id).eq("part", part).eq("slot", slot).maybeSingle()) as Row | null;
      throw new Stop(t?.name ?? "Taken", 409, "taken");
    }
    must(r as { data: unknown; error: null });
    return { ok: true };
  },
  async release(b) { const { row, who } = await guest(b); must(await db.from("invite_parts").delete().eq("invitation_id", row.id).eq("part", text(b.part, 20)).eq("who", who)); return { ok: true }; },
  async vote(b, req) {
    await limit("vote:" + await visitor(req), 60, "1 hour");
    const { row, who } = await guest(b), vote = text(b.vote, 5);
    if (vote !== "blue" && vote !== "pink") throw new Stop("Bad request");
    must(await db.from("invite_votes").upsert({ invitation_id: row.id, who, vote }, { onConflict: "invitation_id,who" }));
    return { ok: true };
  },

  async owner_list() {
    const rows = must(await db.from("invitations").select("*").order("created_at", { ascending: false }).limit(300)) as Row[];
    await Promise.all(rows.filter((r) => r.status === "new" && r.stripe_session && Date.now() - Date.parse(r.created_at) < 30 * 864e5).slice(0, 20).map(refresh));
    const replies = must(await db.from("invite_replies").select("invitation_id").limit(5000)) as Row[], n: Record<string, number> = {};
    for (const r of replies) n[r.invitation_id] = (n[r.invitation_id] ?? 0) + 1;
    return { orders: rows.map(({ token_hash: _t, ...r }) => ({ ...r, replies: n[r.id] ?? 0 })) };
  },
  /* for a test order: every package on show, also those without a price */
  async owner_packages() {
    const rows = must(await db.from("invite_packages").select("*").eq("visible", true).order("sort")) as Row[];
    return { packages: rows.map((x) => ({ id: x.id, name: x.name, price: x.price_cents ?? 0, includes: x.includes.split("\n").filter(Boolean), photos: x.photos, replies: x.replies, film: x.film })) };
  },
  async owner_set(b) {
    const row = must(await db.from("invitations").select("*").eq("id", text(b.id, 40)).maybeSingle()) as Row | null;
    if (!row) throw new Stop("That order is gone.", 404);
    const put: Row = {};
    if (typeof b.owner_notes === "string") put.owner_notes = text(b.owner_notes, 4000);
    if (b.price_cents !== undefined) { if (row.status !== "new") throw new Stop("It is already paid, so the price can't change."); put.price_cents = whole(b.price_cents, 100, 500000, row.price_cents); }
    if (b.customer) {   // a mistyped email address means the customer never got their link
      const name = text(b.customer.name, 100), mail = text(b.customer.email, 200).toLowerCase();
      if (!name) throw new Stop("Please add a name.");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(mail)) throw new Stop("Please check the email address.");
      Object.assign(put, { customer_name: name, customer_email: mail, customer_phone: text(b.customer.phone, 40) });
    }
    if (b.package !== undefined) {   // what they get changes at once; the price stays what they agreed to
      const p = must(await db.from("invite_packages").select("*").eq("id", text(b.package, 30)).maybeSingle()) as Row | null;
      if (!p) throw new Stop("That package is gone.", 404);
      Object.assign(put, { package_id: p.id, package_name: p.name, allow_photos: p.photos, allow_replies: p.replies });
    }
    if (b.new_link === true) {   // the couple lost their email, or someone else has the link
      const token = rand(32); put.token_hash = await sha(token);
      must(await db.from("invitations").update(put).eq("id", row.id));
      const sent = await email(row.customer_email, `Your invitation ${row.code}: new private link`, "Here is your new private link", `<p>Your old link no longer works.</p>${button(yours(token), "Open your page")}`);
      return { link: yours(token), emailed: sent };
    }
    const to = text(b.status, 12);
    if (to === "paid" && row.status === "new") { await markPaid(row, "other"); return { ok: true }; }
    if (to) {
      const ways: Record<string, string[]> = { new: ["cancelled"], paid: ["ready", "cancelled"], ready: ["paid", "cancelled"], live: ["off"], off: ["live"], cancelled: ["new"] };
      if (!ways[row.status]?.includes(to)) throw new Stop(`An order that is "${row.status}" can't become "${to}".`, 409);
      put.status = to === "new" && row.paid_at ? "paid" : to;
    }
    if (!Object.keys(put).length) return { ok: true };
    must(await db.from("invitations").update({ ...put, updated_at: new Date().toISOString() }).eq("id", row.id));
    if (put.status === "ready") await email(row.customer_email, `Your invitation ${row.code} is ready to approve`, "Your invitation is ready", `<p>We have read every word of <b>${esc(row.title)}</b>. Please look at it once more on your phone. If everything is right, open your private page (the link is in our first email) and press <b>Approve and switch on</b>. Your guests' link works from that moment.</p>${button(`${SHOP}/i/${row.slug}?preview=${row.preview_key}`, "See the invitation")}`);
    return { ok: true };
  },
  async owner_delete(b) {
    const row = must(await db.from("invitations").select("id, photos").eq("id", text(b.id, 40)).maybeSingle()) as Row | null;
    if (!row) return { ok: true };
    await sweep(row.photos, {});
    must(await db.from("invitations").delete().eq("id", row.id));
    return { ok: true };
  },
};

export async function handle(req: Request) {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const raw = await req.text();
    if (raw.length > 120000) throw new Stop("Too large", 413);
    let b: Row; try { b = JSON.parse(raw); } catch { throw new Stop("Bad request"); }
    const a = String(b?.action ?? "");
    if (!Object.hasOwn(DO, a)) throw new Stop("Unknown action");
    if (b.order !== undefined) {
      if (!/^[0-9a-f-]{36}$/.test(String(b.order))) throw new Stop("Bad request");
      if (!(await isOwner(req))) throw new Stop("Please sign in to the store admin first.", 403);
      asOwner.add(b);
    }
    if (a.startsWith("owner_") && !(await isOwner(req))) throw new Stop("Please sign in to the store admin first.", 403);
    return json(await DO[a](b, req));
  } catch (e) {
    if (e instanceof Stop) return json({ error: e.message, code: e.code }, e.status);
    console.error("invitations:", (e as Error).message);
    return json({ error: "Something went wrong on our side. Please try again in a minute." }, 500);
  }
}
Deno.serve(handle);
