# SMI Studio (WordPress Plugin)

**English** | [Türkçe](README.tr.md)

WordPress plugin that turns a post into ready-to-share social media images: a cover and up to three quote cards per post (1080×1350, exported at 2× = 2160×2700 PNG). Images are drawn in the editor's browser, so the server needs no extra software, and they are downloaded as PNG files or one ZIP; nothing is stored on the server.

> **Status:** the studio works: pick a post (or fill in the form), preview the cover and quote cards, download JPEG or PNG images. The cover comes in portrait (4:5), square and story sizes. You can upload your own SVG icons, resize all texts at once and save the studio's current layout to the template. Each category template carries its own layout, text sizes and cover look (darkening, colour tone, brightness, contrast, saturation). Text sizes can be set and elements dragged into place (behind a "Move elements" switch), icons come from the bundled Lucide library, and quote suggestions are ranked. Cover photos can be auto-fitted, zoomed and dragged; templates are edited, exported and imported under **Settings**; see the [CHANGELOG](CHANGELOG.md).

## Features

- **Studio:** search a post and its title, author, category, featured image and quote suggestions are filled in; adjust anything, pick up to three spots, preview, and download 2160×2700 JPEG (default, small) or PNG files. Everything is drawn in your browser; nothing is uploaded or stored on the server.
- **Quote suggestions:** word-for-word passages of 250–500 characters taken from the post; the plugin never rewrites text.
- **Category templates:** one template per post category with its own colour, cover tint, ribbon label and icon. Six ready-made categories (Yazmalar, Haber Yorum, Tercümeler, Forum, Söylemeler, Derlemeler) ship with the plugin; the template editor is on the roadmap.
- **Settings:** brand text, fallback author name, and the roles that may generate images.
- **Permissions:** a single `smi_studio` capability. Administrators always have it; other roles only when ticked in the settings. No role is changed.
- **Update notices:** WordPress offers new GitHub releases on the Plugins screen (see [Updates](#updates)).
- **Turkish and English** interface.

## Requirements

- **WordPress:** 7.0 or higher
- **PHP:** 8.3 or higher

## Installation

1. Download the `smi-studio-X.Y.Z.zip` file from the [latest release](https://github.com/kinefi/smi-studio/releases/latest) (under **Assets**) and upload it via **Plugins → Add New → Upload Plugin** in your WordPress admin dashboard.
2. Activate **SMI Studio**.
3. Open **SMI Studio → Ayarlar** to set the brand text and choose which roles may generate images.
4. Open **SMI Studio**, or use **Social media images** in the Posts list, to make the images.

## Good to know

- Deleting the plugin keeps your settings unless you switch on removal in the settings. Images are never stored on the server, so there is nothing else to remove.
- Spot (quote) suggestions are always taken word for word from the post; the plugin never rewrites them.
- The cover photo must come from your own site (or be uploaded in the studio): a photo served from another address cannot be read by the browser for drawing.
- Drawing a cover with a large photo takes a second or two on first use.

## Updates

Once a day the plugin asks GitHub for the latest release of `kinefi/smi-studio`. When it is newer than the installed version, WordPress shows the usual update notice on the **Plugins** screen and you update with one click; nothing is installed automatically. Only the release's `smi-studio-X.Y.Z.zip` of this repository is accepted. The request sends the plugin version and the site address in the User-Agent header and nothing else. **SMI Studio → Ayarlar** has a button to check at once. To publish an update: raise the version, add a CHANGELOG entry, then `git tag vX.Y.Z && git push origin vX.Y.Z` (the release workflow builds the zip).

## Development

```sh
sh tests/run.sh                  # lint and tests, no WordPress needed
php tools/extract-strings.php    # refresh languages/smi-studio.pot
python3 tools/build-catalog.py   # rebuild the English files from tools/en_US.py
```

To release, update the version and CHANGELOG, then push a `vX.Y.Z` style tag.

## License

This project is licensed under the [GNU General Public License v3.0](LICENSE).
