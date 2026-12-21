# abhinesh85.github.io
PrAjo Custom Studio online store

## Design studio (`design.html`)
Customers design name tiles, ornaments, plaques, tumbler wraps and tags, save them on their device, and send them to the shop.
- `custom-designs-setup.sql`: run once in Supabase (table `custom_designs`, private bucket `design-previews`, row-level rules).
- `supabase/functions/design-notify`: Telegram alert for each new design. Deploy with `--no-verify-jwt`; needs `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.
- `admin.html` → menu → **Custom designs**: review, set status, add notes, open the design back in the studio.

## Creative studio (`forge.html`)
Owner-only until the admin switch "Creative studio on the store" is on. The tools live in `forge/graphicforge.js`.
- **UV layers…** (top bar) exports a ZIP for UV printers such as the xTool O1 Omni: the colour PNG, a white-ink mask and a varnish mask, all the same size at 300 DPI, plus `HOW-TO-PRINT.txt`. Masks are white where ink goes and transparent elsewhere. White can be a full underbase or skip dark areas; varnish can cover the whole design, only the highlights, or match the white. Both can be shrunk a few pixels so they don't show past the colour.
- The 4500 px ornament option is off because `forge/assets/ornaments/hires/` isn't uploaded. Upload `Ornament_<A-Z,0-9>_4500x4500.png` there and delete the `ornamentHires: false` line in `forge.html` to bring it back.
