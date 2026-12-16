# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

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
