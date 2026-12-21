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
- **Layer Editor** (`forge/layers.js`, a sixth tab) stacks text, photos and PrAjo designs as layers. Drag on the canvas to move, the corner dots to resize and the gold dot to rotate (Shift snaps to 15°). The layers list shows, hides, locks and reorders (arrows or drag). Undo and redo cover every change (⌘Z, ⇧⌘Z). Arrow keys nudge, ⌘D duplicates, Delete removes. **Send to Layers** in the top bar brings the current design from any other tab in as a layer.
- **AI background removal** in the Layer Editor runs on the device with Transformers.js and the Apache-2.0 [ormbg](https://huggingface.co/onnx-community/ormbg-ONNX) model (88 MB on GPUs with half precision, otherwise 44 MB; downloaded once, then cached). Restore and Erase brushes touch up the cutout, an edge clean-up slider removes haze, and the background behind the subject can be removed or kept blurred. The page CSP allows cdn.jsdelivr.net, huggingface.co and `wasm-unsafe-eval` for this.
- **Backgrounds** in the Layer Editor: transparent, solid colour, gradient (linear or radial), nine PrAjo patterns in any two colours, a PrAjo design from `designs/`, or your own photo, with blur and darken. Canvas presets cover square, poster, tumbler wrap, coaster, sticker and the apple keychain, all at 300 DPI.
