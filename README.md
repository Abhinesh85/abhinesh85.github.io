# abhinesh85.github.io
PrAjo Custom Studio online store

## Design studio (`design.html`)
Customers design name tiles, ornaments, plaques, tumbler wraps and tags, save them on their device, and send them to the shop.
- `custom-designs-setup.sql`: run once in Supabase (table `custom_designs`, private bucket `design-previews`, row-level rules).
- `supabase/functions/design-notify`: Telegram alert for each new design. Deploy with `--no-verify-jwt`; needs `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.
- `admin.html` → menu → **Custom designs**: review, set status, add notes, open the design back in the studio.

## Invitations (`invitations/`)
- `invitations/index.html`: the page customers see. Not linked from the shop, not in the sitemap, and marked `noindex` until invitations go on sale.
- `invitations/design/`: the invitation designer and, in `design/grand/`, the lotus film. These are generated copies: change the originals, then copy them again.
- This repository is public. Never commit a couple's names, addresses, guest lists or photos.

## Hosting
- Live today on GitHub Pages: whatever is on `main` is published.
- A test copy runs on Cloudflare (Workers project `prajo-store`, rebuilt from the branch chosen in its settings on every push). The domain does not point to it yet. Its files: `wrangler.jsonc`, `cloudflare/index.js` and `.assetsignore` (files kept off the website).
