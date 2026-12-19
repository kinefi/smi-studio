# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [1.10.0] - 2026-12-19

### Added
- **Common layout.** Settings → *Common layout* holds one layout (positions, text sizes, *All texts* and *Label texts* scales, photo look) that applies to every category template. Where a template has its own value, its own value wins; everything else follows the common layout, so one change reaches all categories. Each template row shows *Common layout* or *Custom layout* and has a **Back to the common layout** button. The studio starts from the common layout plus the template's own values, and *Save to template* stores only what differs from the common layout. The common layout is part of the template export/import and is removed with the other settings on uninstall.

### Note
- A template cannot set a value back to the standard one while the common layout sets something else for it (standard values are never stored). Use **Back to the common layout**, or change the common layout.

## [1.9.1] - 2026-12-19

### Fixed
- **Correct author.** The author field was always filled with the WordPress post author (often the administrator). It now asks a new REST route (`smi-studio/v1/authors/<id>`) for the real byline: **PublishPress Authors** (also guest authors) or **Co-Authors Plus** when active, several authors joined with commas, otherwise the post author. The `smi_studio_post_authors` filter can change the names.

## [1.9.0] - 2026-12-19

### Added
- **Smaller downloads.** Images are now downloaded as **JPEG** (quality 90 %, a few hundred KB instead of several MB) by default; **PNG** stays available. A new **Download size** choice offers 2× (2160 px wide, as before) or 1× (1080 px wide). Both choices apply to single downloads and to the ZIP, and are remembered in the browser.

### Changed
- The download button no longer says PNG; file names end in `.jpg` or `.png` accordingly.

## [1.8.2] - 2026-12-18

### Changed
- The text-size button next to the size slider is now called **Reset** (it still returns to the automatic fit, which depends on the text length), and **All texts** and **Label texts** got their own **Reset** buttons in the studio and in the layout editor.

## [1.8.1] - 2026-12-18

### Added
- **Label texts.** A single **Label texts** slider (70–150 %) resizes the category badge, the brand text and the bottom-left author text (with the counter and arrow) together. It can be set per post in the studio, per template (Edit layout → Cover) and is saved with *Save to template* and the template export/import.

## [1.8.0] - 2026-12-17

### Added
- **Cover sizes.** The cover can be made as **Portrait 4:5** (1080×1350, as before), **Square 1:1** (1080×1080) or **Story 9:16** (1080×1920); downloads are exported at twice that size. The size is chosen per post in the studio, and the default is set in **Settings → Default cover size**. Quote cards stay 4:5.
- Story covers keep the badge, brand, title and author row clear of the top and bottom bars of the app. Gradients keep the same size as on a 4:5 cover, and the photo crop, auto focus, fit, pan and zoom all follow the chosen size.

### Fixed
- The preview no longer forces a 4:5 shape, so other sizes are shown undistorted.

## [1.7.0] - 2026-12-17

### Added
- **Your own SVG icons.** Settings → *Your own icons*: upload an SVG; plain shapes (path, circle, ellipse, rectangle, line, polyline, polygon) are read in the browser and stored as path data with a viewBox, as outline or filled icons. Transforms, scripts, styles, images and links are never read. Custom icons appear in the icon picker, travel with the template export/import, and are validated again on save (path data may only contain path commands and numbers).
- **Save to template.** Administrators get a **Save to template** button under the preview: the current layout, text sizes, look and text scale become the starting point of the category's template. A **Template settings** link opens the settings page.
- **All texts together.** A **All texts** slider (60–140 %) resizes the cover title and the quote text at once, on top of any automatic or manual size. It can be set per post, per template (Edit layout) and is saved with *Save to template*.

### Changed
- New REST route `smi-studio/v1/template` (administrators only) used by *Save to template*.
- Uninstalling with the delete option also removes the custom icons.

## [1.6.0] - 2026-12-17

### Added
- **Cover look settings**, in the category templates (Edit layout → Cover) and, for one post, in the studio (**Look**): *Darkening* (strength of the dark gradients over the photo), *Colour tone* (the category colour at the bottom), and the photo's *Brightness*, *Contrast* and *Saturation*. The defaults reproduce the previous look exactly (100 %, 100 %, 100 %, 106 %, 96 %); only values that differ are stored.
- **Reset look to template** in the studio.

### Changed
- Template layouts may now carry a `look` object; it is validated on save (each value limited to a sensible range) and included in the template export/import.

## [1.5.0] - 2026-12-17

### Added
- **Layout in the category templates.** Each template has an **Edit layout** button (Settings → Category templates) that opens a live sample of the cover and a quote card: drag the title, badge, brand and author row (cover) or the quote text (card), and set the starting text sizes. Posts of that category start with this layout; changes made in the studio apply to that post only, and **Reset positions** returns to the template.
- Layouts are saved with the template, included in the template export/import, and validated on save (offsets limited to ±800, sizes to 28–96 px for titles and 20–64 px for quote text).

### Changed
- The size control shows **Template (N px)** when the size comes from the template.

## [1.4.1] - 2026-12-17

### Changed
- Elements on the preview are locked by default, so dragging the photo can no longer move the title by accident. Tick **Move elements** under the preview to drag the title, badge, brand, author row or quote text; the checkbox resets when the page is reloaded.

## [1.4.0] - 2026-12-17

### Added
- **Text size.** A size slider under the preview sets the cover title or the quote text of the card being viewed; **Auto** goes back to the automatic fit. A manual size is never shrunk; the studio warns when the text no longer fits.
- **Movable elements.** Drag the title, category badge, brand/logo or author row on the cover, and the quote text on a spot card; **Reset positions** puts them back. Dragging anywhere else on the cover still moves the photo.
- **Lucide icon library** (105 icons, ISC licence, bundled; see `assets/icons-LICENSE.txt`) with a searchable icon picker in the template settings. The five original icons stay available. `tools/build-lucide.py` regenerates the data from the `lucide-static` package.
- **Spot ranking.** Quote suggestions are now ordered by how well they work as a card: quoted speech, self-contained paragraphs, a length near the middle of the range, a turn of argument and passages near the start or end rank higher; link-heavy or number-heavy passages rank lower, and overlapping suggestions from one paragraph are dropped.

### Changed
- **Smoother preview.** The cover is drawn in two layers (photo and overlay); moving the photo or an element only redraws what changed, from a small copy of the photo while dragging, and the preview is drawn at 1080×1350 (downloads stay 2160×2700).

## [1.3.0] - 2026-12-17

### Added
- **Cover photo controls.** Drag the cover preview to move the photo, zoom 1–3×, **Auto** (picks the most detailed part of the photo), five presets, and **Fit** (shows the whole photo over a blurred copy of itself). Dragging uses a fast low-resolution preview; the full-quality image is prepared when you let go.
- **ZIP download** of all images (`01_kapak.png`, `02_spot.png`, …), built in the browser.
- **Template editor** in **SMI Studio → Settings**: add, remove and reorder category templates, colours, icons, brand text, byline, a saved logo from the media library, and the roles allowed to use the studio. Templates can be exported to and imported from a JSON file, or created from the site's own categories.
- Recent posts are listed when the search box is focused; a post can also be opened by typing its ID. Drafts, scheduled and private posts show their status.
- The saved logo is used on every cover; a logo chosen in the studio overrides it for the session.

### Changed
- **No site-specific data in the code.** Brand and byline default to the site name; default templates are created from the site's top-level categories. Existing saved settings are kept.

## [1.2.0] - 2026-12-17

### Added
- **Post integration.** The studio can load a post: title (editable), author (editable), category (matched to a template category), featured image as the cover photo, and up to 12 quote suggestions taken word for word from the post (250–500 characters, one to three sentences of a long paragraph, captions and sub-headings skipped). Pick up to three spots; their text stays editable and a character counter flags lengths outside 250–500.
- **Search** posts (any status you may edit) from the studio, and a **Social media images** link in the Posts list that opens the studio with that post loaded.
- Optional logo for the cover (chosen in the studio, used for the session only).

### Changed
- The minimum PHP version is **8.3** (the CI matrix tests 8.3, 8.4 and 8.5).

## [1.1.0] - 2026-12-17

### Added
- **Image renderer.** Cover and quote cards are drawn in the browser on a canvas (1080×1350 design size, exported at 2× = 2160×2700 PNG) for all six categories, with the original program's look: category badge and icon, brand text, accent bar, auto-fitting title and quote text, inked frame, page counter and short-title reference. Nothing is sent to the server.
- Cover photo handling: 4:5 crop with focus (centre, top, bottom, left, right), a sharpening pass when a photo is enlarged, the cover's contrast and saturation look, and a low-resolution warning below 700 px crop height.
- **Studio page** with a form, live preview tabs (cover and spots), and PNG download (single image or all one after another).
- Bundled fonts (Inter, Lora, Oswald; SIL Open Font License 1.1) and a baked inked-frame image, so no external requests are made.

### Notes
- The opening and closing quote marks use Lora Bold on every computer, so the images look the same everywhere.

## [1.0.0] - 2026-12-16

### Added
- Plugin skeleton: **SMI Studio** menu with a placeholder studio page and a **Settings** page. The image interface follows in the next releases.
- Settings: brand text, name shown on posts without an author, roles that may generate images (administrators always may), and an option to delete the settings when the plugin is removed.
- Category templates: the six El Yazmaları categories (Yazmalar, Haber Yorum, Tercümeler, Forum, Söylemeler, Derlemeler) with their colours, cover tint and icon, stored in the `smi_categories` option and validated on save. The editing screen follows.
- Permissions: one `smi_studio` capability, worked out per request from the roles ticked in the settings. No role is changed.
- Update notices from GitHub releases (`kinefi/smi-studio`), as in the other kinefi plugins: once a day, nothing is installed automatically, **Settings → Check for updates now** checks at once.
- Turkish source strings with a bundled English (en_US) catalogue.
- Test suite (`sh tests/run.sh`), translation tools, and the Tests, Security and Release GitHub workflows.

### Privacy
- The daily update check contacts `api.github.com` and sends only the plugin version and the site address in the User-Agent header. Images are not stored on the server.
