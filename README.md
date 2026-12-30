# abhinesh85.github.io
PrAjo Custom Studio online store

## Design studio (`design.html`)
Customers design name tiles, ornaments, plaques, tumbler wraps and tags, save them on their device, and send them to the shop.
- `custom-designs-setup.sql`: run once in Supabase (table `custom_designs`, private bucket `design-previews`, row-level rules).
- `supabase/functions/design-notify`: Telegram alert for each new design. Deploy with `--no-verify-jwt`; needs `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.
- `admin.html` → menu → **Custom designs**: review, set status, add notes, open the design back in the studio.

## Invitations (`invitations/`)
- `invitations/index.html`: the page customers see. Not linked from the shop, not in the sitemap, and marked `noindex` until invitations go on sale. It shows prices only when orders are open and a package has a price.
- `invitations/design/`: the invitation designer and, in `design/grand/`, the lotus film. These are generated copies: change the originals, then copy them again.
- `invitations/order/` (order and pay), `invitations/yours/` (the couple's private page: approve, guest list, replies) and `invitations/orders/` (for the owner: pricing table, open/closed switch, orders; also in `admin.html` → **Invitations**). They share `desk.css` and `desk.js`.
- A couple's page is `/i/<names>`, made by `cloudflare/invitations.js` from the designer page plus the couple's words from the database.
- `supabase/invitations-setup.sql`: run once (tables `invite_*` and `invitations`, bucket `invite-photos`). `supabase/functions/invitations`: deploy with `--no-verify-jwt`; it shares the checkout's Stripe, Telegram and Resend secrets.
- To go on sale: fill in prices and switch orders on, on the owner page. Within about five minutes the shop shows its links to the invitations page, Google may list it, and `sitemap.xml` includes it. Switching orders off hides all three again.
- On the owner page, "Open their page" shows any customer's private page as they see it, and everything can be changed there for them. "Place a test order yourself" goes through the whole order without a payment. The database function checks the owner's sign-in, with the authenticator code, on every request.
- This repository is public. Never commit a couple's names, addresses, guest lists or photos.

## Hosting
- Cloudflare (Workers project `prajo-store`) builds and publishes whatever is on `main`. Its files: `wrangler.jsonc`, `cloudflare/` and `.assetsignore` (files kept off the website).
- GitHub Pages still publishes a spare copy of `main`, which the domain does not point to. Invitations and guest replies work only on Cloudflare.
