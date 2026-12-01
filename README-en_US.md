[简体中文](README.md) | English

# ✨ OreUI Port ✨

[**Spectrollay-OreUI/Port**](https://github.com/Spectrollay-OreUI/Port)

### A browser port of Minecraft Bedrock Ore UI for research and study

> [!IMPORTANT]
> This independent project is solely for technical research and education. It studies compatibility between Ore UI, Gameface and standard web technologies. It is not an official Minecraft project and is not affiliated with, endorsed by or authorized by Mojang Studios, Microsoft or Coherent Labs. It is not the game and does not provide real gameplay, authentication, multiplayer, purchases or redemption.
>
> The repository contains independently written compatibility code, mock data and tools, not Minecraft installation packages or original game UI assets. All rights in Minecraft, Ore UI, Gameface, trademarks and original assets belong to their respective owners. Use only resources you lawfully obtained and are entitled to use, respect applicable licenses and terms, and do not commit imported or generated original assets to a public repository.

---

## 📚 About

OreUI Port attempts to run the actual Gameface-based Minecraft Bedrock front end in a standard browser. Unlike the separate [OreUI design project](https://github.com/Spectrollay-OreUI/OreUI), it preserves the imported HTML, CSS, JavaScript, textures and fonts wherever possible and supplies a separate compatibility runtime.

Version 0.1 is an early research release. Compatibility depends on the imported game version.

---

## ✨ Features

- Local APK/ZIP or extracted asset import, texture atlas reconstruction and localization.
- Gameface layout, Shadow DOM, model and data-binding compatibility.
- Local Facet, Query, Command and routing simulation with original transitions enabled by default.
- Main menu, world management, settings, onboarding, profiles and partial social UI.
- Inventory, equipment, containers, sample recipes and smelting.
- Independent original and generated resource trees, route catalog and regression tools.

Game-specific rendering and services are simulated. Settings are not necessarily the complete official tree. Marketplace, Realms, data-driven UI and some containers remain incomplete. Missing original entries or stub components cannot be restored by compatibility alone.

---

## 🚀 Getting started

Requirements: Node.js 18+, Python 3.10+, Pillow and a modern browser (Chromium recommended). Obtain your own authorized Bedrock assets containing `gui/dist/hbui` and `oreui/texts`.

Windows:

```powershell
py -m pip install Pillow
py tools/import.py "path/to/minecraft.apk"
npm start
```

Linux/macOS:

```bash
python3 -m pip install Pillow
python3 tools/import.py "path/to/minecraft.apk"
npm start
```

ZIP archives and extracted asset directories are also supported. On Windows, drag the package onto `import.bat`, or start the server with `start.bat` after importing. No NPM runtime dependencies are required.

Additional `hbui-*` entry directories, when present in the supplied assets, are preserved under their corresponding `original/` subdirectories. The local server prepares their browser copies and the launcher automatically lists available local entries. If you manually add or replace resource directories, rebuild with `python tools/import.py` (or `py` on Windows, `python3` on Linux/macOS) and restart the server. Original and generated assets are excluded from the repository.

Visit [http://127.0.0.1:8765/](http://127.0.0.1:8765/) and select an entry, language and route. The server binds to loopback by default. The launcher provides resource status, shortcuts, route search, entry filtering and editable route parameters. Language files may be imported separately using `--texts-from "path/to/resources"`. If an import has no language files, previously imported locale files are retained when available (translations may differ by version); otherwise untranslated keys are displayed.

To update game assets, run the importer with the new package. To rebuild after updating the project, keep `original/` and run `python tools/import.py` without a source. To rebuild only the runtime, run `python tools/build-runtime.py`. The importer preserves originals and applies required adjustments only to generated copies. Unknown game builds may require additional adaptations.

---

## 🛠️ Usage

The route catalog is generated from imported resources. Parameterized routes use representative local identifiers. Some routes are transient or need preceding UI actions. Original animations are enabled by default; `animations=0` is a debugging override. `offline=1` previews some offline states, and `original=1` restores selected original gating conditions, not the entire native environment.

Settings, worlds and saved servers may persist in browser storage. Clearing site data deletes these records. Some mock data resets on reload. Exported preview world metadata is not a Minecraft world file. Do not enter real credentials or payment information.

---

## 🧩 Structure

```text
original/          # Locally imported assets, excluded from Git
public/            # Launcher and generated assets
runtime/gameface/  # Generic Gameface compatibility
runtime/minecraft/ # Local game interface simulation
runtime/resources/ # Resource resolution
tools/             # Import, build, audit and regression tools
tests/             # Unit tests
server.mjs         # Local HTTP server
```

---

## 🔬 Development

Run `npm run check` for syntax and expression tests. For browser tests install Playwright and Chromium (`python -m pip install playwright`, `python -m playwright install chromium`), or set `CHROMIUM` to a system Chromium executable. After import, run `python tools/visual-audit.py`, `python tools/browser-regression-test.py`, `python tools/world-regression-test.py`, `python tools/settings-inventory-test.py` `python tools/new-player-path-test.py` or `python tools/release-regression-test.py`. Use `--screenshots screenshots` to collect visual audit screenshots. Diagnostics are not a complete interaction or pixel-accuracy certification.

Inspect `oreui.log`, `Array.from(oreui.missing)`, `oreui.getFacet(name)` and `oreui.go(route)` in browser developer tools.

---

## 📖 References

- [Mojang Ore UI](https://github.com/Mojang/ore-ui)
- [Gameface documentation](https://docs.coherent-labs.com/cpp-gameface/)
- [Differences to traditional browsers](https://docs.coherent-labs.com/cpp-gameface/what_is_gfp/htmlfeaturesupport/)
- [Mocking game data](https://docs.coherent-labs.com/cpp-gameface/content_development/mockgamedata/)
