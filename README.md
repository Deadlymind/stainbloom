# StainBloom

[Open StainBloom](https://stainbloom.deadlymind.com/)

Turn a mark on clothing into a full-size embroidery pattern. The opening example is a generated cloth swatch with a fictitious measuring token. All artwork and thread textures are drawn in the browser.

## Start

Run `node tools/serve.mjs` from this folder and open [StainBloom on this computer](http://127.0.0.1:4407/). No build or installation is needed. A phone generally requires HTTPS for camera access and offline caching.

## Make a pattern

1. Flatten the fabric. Put a round coin immediately beside the stain and measure its diameter in millimetres. Centre both in even light, step back and zoom in. Keep the camera parallel to the cloth. Use a clear, high-contrast rim.
2. Take a photo or choose a JPEG, PNG or WebP up to 20 MB and 40 megapixels. Tap near the centre of the coin. Confirm the outside ring and enter the real diameter. Adjust the width slider if needed. A failed fit gives a circular manual guide for straight-on photos.
3. Tap the stain to select similar connected colours. Use Add and Erase to refine the pink mask. Check for faint edges and disconnected drops. The app can only guarantee coverage of the parts you marked.
4. Select a poppy, daisy, wild rose, spray of leaves, butterfly, bee or star. Choose thread colours. Another one rearranges the design. Show stain compares the result with the original photo. Zoom centres on your last tap. You can drag the zoomed pattern.
5. Save the A4 or Letter PDF. Print at 100% with no fit-to-page setting. Check the 5 cm line against a ruler. For a tiled pattern trim and align neighbouring dotted edges in column and row order. Up to 16 pages are supported. Trace only the visible outlines. Follow the colour key for the fill, centre and leaf stitches.

For iron-on pens, turn on Mirror PDF. Only the pattern and its optional backing outline flip. Labels stay readable. Trace the reversed pattern onto transfer paper and lay it face down. For a hole, mark the entire worn area, then turn on Add a patch. The dashed rectangle is a cutting guide for one backing patch with at least 5 mm extra on each side. Baste it behind the hole before stitching.

The shopping list gives approximate lengths of six-strand embroidery floss. It estimates the visible area of each colour, two strands at 0.4 mm spacing, an equal return on the reverse, 25% extra and 15 cm per colour for ends. French knots and denser stitching may take more. No real thread consumption has been measured.

For keyboard use, tab to the photo. Move the cursor with the arrow keys. Hold Shift to take larger steps. Press Space to select the coin or stain. With Add or Erase selected, hold Space and move to paint.

## Privacy and offline use

The host receives requests for the static app files. The app makes no analytics calls and sends no photos, masks or patterns. The browser keeps one resized photo and its settings in IndexedDB. Clear draft & load example replaces it. Undo replacement restores the last replaced project in the current tab until you leave or replace it again. Save project writes a .stainbloom file containing the resized photo, marks and settings. Use Open project on another device. Storage can be unavailable or cleared, so keep the project file. After the first successful cache on localhost or HTTPS the app works offline. External footer links go to their named destinations when opened.

The top bar switches between the original design and [the embroidery hoop](https://stainbloom.deadlymind.com/?look=new). Both read and update the same draft. A cookie remembers your choice for one year across Loadout apps. Switching back clears it. The new design follows your system colours until you choose light or dark. Uploaded photos keep the whole rectangular work area. The hoop frames the generated example only.

The new design uses [Bricolage Grotesque](fonts/bricolage-grotesque.OFL.txt), included under the SIL Open Font License. All app assets are local.

## Languages

The globe lets you choose among 20 languages without losing the photo, marks, undo history or print options. The app checks the address first (for example `?lang=ja`), then your saved choice, then your browser languages. It uses English if none match or the language file takes more than 800 ms to arrive. After a successful visit and offline setup, you can use your chosen language and English offline.

Arabic and Urdu use a right-to-left layout. The canvas and the measurements keep their physical orientation. The PDF uses 300 dpi images for translated captions so connected letters keep their shape on another device. The stitching paths and ruler line stay in vector format.

Run `node test/locale.mjs` to check language selection and sheet counts. The release workflow builds each language's pages and search metadata with [tools/pages.mjs](tools/pages.mjs). Local development uses the same language files directly.

## Proof and limits

Local Chrome measurements from [the proof](test/proof.js) are shown below.

| Check | Observed |
| --- | --- |
| 200 synthetic masks with rough edges, narrow streaks, scattered drops and edge pixels | All 1,083,275 marked pixels fully opaque under the rendered shapes |
| 200 tilted photo simulations, 0–20 degrees, local affine projection | 0.262% worst size error, rounded up |
| 200 more with pinhole perspective at 1.6 m, centred subjects and a zoomed frame | 1.626% worst size error, rounded up |
| Flat-ended reference line read from A4 and Letter PDF streams | 50.00000019 mm |
| [40 more projected lengths](test/scale.mjs), including eight coins with contrasting rims | All within 0.198% |

The image tests fit the rim from noisy pixels after a slightly off-centre tap. The test measures two dye marks 24 mm apart in the same picture, exports their positions as a PDF path, then reads the path's length in physical units. The thresholds are zero uncovered pixels, at most 2% size error per image and a 50.0 mm reference within 0.000001 mm. Twenty arrangements were also inspected together for overlaps.

The ellipse fit corrects local foreshortening. A single coin cannot determine arbitrary camera perspective. The perspective simulation uses a thin coin, small mark separation and a well-resolved zoomed image. Close-ups, coin thickness, fabric folds, glare, low contrast and excessive tilt can change the scale. The on-screen size estimates the envelope of the pattern's curves. Details outside the photo can extend beyond the preview and are included in the PDF. Screen colours and hex codes are guides when choosing thread.

[Check next](.github/workflows/check.yml) runs the proof in Chromium, checks both designs in Chromium, Firefox and WebKit at seven viewport sizes and verifies the production routing with Caddy. [Publish](.github/workflows/publish.yml) also packages the static files as the live release. The browser test dependency is used in CI only. A local Chrome check used a synthetic PNG, measured a 144 px coin at 143.75 px on the width control and reopened the draft offline.

Not tested on a real shirt, a real phone camera or a physical printer. Check the line with a ruler, place the print on the shirt, confirm full coverage and test thread colours in daylight before sewing.
