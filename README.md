<div align="center" style="text-align:center; width: 100%">

![Dotty background example](backgrounds/800x600.png)
# Dotty background generator 🔴🟠🟡🟢🔵🟣

A small background generator for my current desktop wallpapers. Open-sourced here for my friend, [John Hardy](https://github.com/JohnHardy)


</div>

## Requirements

- Node.js (14+ recommended)
- npm (or yarn)

## Quick install

Open a terminal in the project folder and run:

```bash
npm install
```

This installs runtime dependencies including `sharp` (used for SVG→PNG conversion). On most systems `sharp` uses prebuilt libvips binaries; on some Windows setups you may need build tools if a prebuilt binary isn't available.

## Running

You can run the generator directly with Node. Examples below assume you're using PowerShell.

- Generate a PNG+SVG for a specific resolution (default behavior converts to PNG using `sharp`):

```bash
npm run start --res 1920x1080 --out ./backgrounds

# same as...

npm run start --preset 1080p --out ./backgrounds

```

- Generate but skip PNG conversion (only writes SVGs):

```bash
npm run start --res 1920x1080 --out ./backgrounds --no-png
```

- Generate all built-in presets:

```bash
npm run start --all-presets --out ./backgrounds
```

### Options

- `--res WIDTHxHEIGHT` — generate for a specific resolution (example: `1920x1080`).
- `--preset NAME` — use a named preset (one of: `1080p`, `1440p`, `4k`, `720p`, `1600x900`).
- `--all-presets` — generate all built-in presets.
- `--spacing N` — gap between circles in pixels (default 40).
- `--min-opacity F` — min opacity at edges (0-1, default 0.06).
- `--dpi F` — device pixel ratio / DPI scale (default: 1 or preset hint).
- `--out DIR` — output directory (default `./backgrounds`).
- `--no-png` — skip automatic PNG conversion (only emit SVG).

## Notes

- The PNG conversion uses `sharp` for in-process rendering of SVG to PNG. This is fast and suitable for batch generation. If you need pixel-perfect rendering considering manually converting the SVGs yourself.

Enjoy — generate some wallpapers!