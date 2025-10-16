const palette = [
  "#191724",
  "#eb6f92",
  "#f6c177",
  "#ebbcba",
  "#31748f",
  "#9ccfd8",
  "#c4a7e7",
];

import * as fs from "fs";
import * as path from "path";
import { spawnSync } from "child_process";
import sharp from "sharp";

type Preset = { w: number; h: number; name: string; dpi?: number };

const PRESETS: Record<string, Preset> = {
  // dpi hints: some presets are typically used on higher-density displays.
  "1080p": { w: 1920, h: 1080, name: "1080p", dpi: 1 },
  "1440p": { w: 2560, h: 1440, name: "1440p", dpi: 1.25 },
  "4k": { w: 3840, h: 2160, name: "4k", dpi: 2 },
  "720p": { w: 1280, h: 720, name: "720p", dpi: 1 },
  "1600x900": { w: 1600, h: 900, name: "1600x900", dpi: 1 },
};

function parseSize(size: string): { w: number; h: number } | null {
  const m = size.match(/^(\d+)x(\d+)$/i);
  if (!m) return null;
  return { w: parseInt(m[1], 10), h: parseInt(m[2], 10) };
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function computeGrid(length: number, spacing: number) {
  for (let n = Math.floor(length / (spacing + 2)); n >= 1; n--) {
    const d = (length - (n + 1) * spacing) / n;
    if (d >= 2) return { count: n, diameter: d };
  }
  return { count: 1, diameter: Math.max(length - 2 * spacing, 2) };
}

function randChoice<T>(arr: T[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateSVG(options: {
  w: number;
  h: number;
  spacing: number;
  minOpacity: number;
  out: string;
  nameBase?: string;
  dpiScale?: number;
}) {
  const { w, h, spacing, minOpacity, out, nameBase, dpiScale = 1 } = options;
  const logicalW = Math.round(w / dpiScale);
  const logicalH = Math.round(h / dpiScale);
  const logicalSpacing = Math.max(1, spacing / dpiScale);

  const gw = computeGrid(logicalW, logicalSpacing);
  const gh = computeGrid(logicalH, logicalSpacing);

  const totalUsedWLogical =
    gw.count * gw.diameter + (gw.count + 1) * logicalSpacing;
  const leftoverWLogical = logicalW - totalUsedWLogical;
  const offsetXLogical =
    logicalSpacing + leftoverWLogical / 2 + gw.diameter / 2;

  const totalUsedHLogical =
    gh.count * gh.diameter + (gh.count + 1) * logicalSpacing;
  const leftoverHLogical = logicalH - totalUsedHLogical;
  const offsetYLogical =
    logicalSpacing + leftoverHLogical / 2 + gh.diameter / 2;

  const cx = w / 2;
  const cy = h / 2;
  const maxDist = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));

  const circles: string[] = [];

  for (let r = 0; r < gh.count; r++) {
    for (let c = 0; c < gw.count; c++) {
      // convert logical positions back to physical pixels
      const x =
        (offsetXLogical + c * (gw.diameter + logicalSpacing)) * dpiScale;
      const y =
        (offsetYLogical + r * (gh.diameter + logicalSpacing)) * dpiScale;
      const color = randChoice(palette.slice(1));
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      const t = clamp(dist / maxDist, 0, 1);
      const falloff = Math.pow(1 - t, 1.6);
      const opacity = clamp(minOpacity + falloff * (1 - minOpacity), 0, 1);

      const radius = (gw.diameter / 2) * dpiScale;
      const circle = `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(
        2
      )}" r="${radius.toFixed(
        2
      )}" fill="${color}" fill-opacity="${opacity.toFixed(3)}" />`;
      circles.push(circle);
    }
  }

  const svg =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n` +
    `  <rect width="100%" height="100%" fill="${palette[0]}"/>\n` +
    circles.map((s) => "  " + s).join("\n") +
    `\n</svg>`;

  const fname = `${nameBase ?? w + "x" + h}.svg`;
  const outPath = path.resolve(out, fname);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, svg, "utf8");
  return outPath;
}

function printUsage() {
  console.log("generateBg - simple SVG desktop background generator");
  console.log(
    "Usage: node generateBg.ts --res 1920x1080 --spacing 40 --out ./out --min-opacity 0.06"
  );
  console.log("Options:");
  console.log(
    "  --res WIDTHxHEIGHT   specific resolution (example: 1920x1080)"
  );
  console.log(
    "  --preset NAME        one of: " + Object.keys(PRESETS).join(", ")
  );
  console.log("  --all-presets        generate all built-in presets");
  console.log(
    "  --spacing N          gap between circles in pixels (default 40)"
  );
  console.log(
    "  --min-opacity F      min opacity at edges (0-1, default 0.06)"
  );
  console.log(
    "  --dpi F              device pixel ratio / DPI scale (default: 1, or preset hint)"
  );
  console.log(
    "  --out DIR            output directory (default ./backgrounds)"
  );
  console.log("  --help               show this help");
}

const argv = process.argv.slice(2);
if (argv.includes("--help") || argv.length === 0) {
  printUsage();
  process.exit(0);
}

const getArg = (name: string) => {
  const idx = argv.findIndex((a) => a === name);
  if (idx === -1) return null;
  return argv[idx + 1] ?? null;
};

const preset = getArg("--preset");
const res = getArg("--res");
const allPresets = argv.includes("--all-presets");
const spacingArg = getArg("--spacing");
const outArg = getArg("--out");
const minOpacityArg = getArg("--min-opacity");

const spacing = spacingArg ? Math.max(1, parseInt(spacingArg, 10)) : 40;
const outDir = outArg ? outArg : path.resolve(process.cwd(), "backgrounds");
const minOpacity = minOpacityArg
  ? clamp(parseFloat(minOpacityArg), 0, 1)
  : 0.06;

// DPI / device pixel ratio scaling. If not provided, default to 1.
const dpiArg = getArg("--dpi") || getArg("--device-pixel-ratio");
let dpiScale = dpiArg ? Math.max(0.5, parseFloat(dpiArg)) : undefined;

const targets: Array<{ w: number; h: number; nameBase?: string }> = [];
if (allPresets) {
  for (const k of Object.keys(PRESETS))
    targets.push({
      w: PRESETS[k].w,
      h: PRESETS[k].h,
      nameBase: PRESETS[k].name,
    });
} else if (preset) {
  const p = PRESETS[preset.toLowerCase()];
  if (!p) {
    console.error("Unknown preset", preset);
    printUsage();
    process.exit(2);
  }
  targets.push({ w: p.w, h: p.h, nameBase: p.name });
  // if preset supplies a dpi hint and user didn't pass --dpi, use it
  if (p.dpi !== undefined && dpiScale === undefined) dpiScale = p.dpi;
} else if (res) {
  const s = parseSize(res);
  if (!s) {
    console.error("Invalid --res format, expected WIDTHxHEIGHT");
    printUsage();
    process.exit(2);
  }
  targets.push({ w: s.w, h: s.h, nameBase: `${s.w}x${s.h}` });
} else {
  console.error("No resolution target provided");
  printUsage();
  process.exit(2);
}

// final default fallback
if (dpiScale === undefined) dpiScale = 1;

console.log(
  `Generating ${targets.length} image(s) into ${outDir} with spacing=${spacing} minOpacity=${minOpacity}`
);
const results: string[] = [];
for (const t of targets) {
  const p = generateSVG({
    w: t.w,
    h: t.h,
    spacing,
    minOpacity,
    out: outDir,
    nameBase: t.nameBase,
    dpiScale,
  });
  results.push(p);
  console.log("Wrote", p);
}

// Conversion: use in-process sharp to convert SVG -> PNG (unless user passed --no-png).
const doPng = !argv.includes("--no-png");

async function convertSvgToPngWithSharp(
  svgPath: string,
  pngPath: string,
  width?: number,
  height?: number
) {
  const svgBuffer = fs.readFileSync(svgPath);
  let img = sharp(svgBuffer, { density: 72 });
  if (width || height) {
    img = img.resize(width, height, { fit: "contain" });
  }
  await img.png().toFile(pngPath);
}

async function runConversions() {
  if (!doPng) {
    console.log("Skipping PNG conversion because --no-png was provided.");
    return;
  }

  for (const svg of results) {
    const png = svg.replace(/\.svg$/i, ".png");
    const sizeMatch = path.basename(svg).match(/(\d+)x(\d+)\.svg$/i);
    const w = sizeMatch ? parseInt(sizeMatch[1], 10) : undefined;
    const h = sizeMatch ? parseInt(sizeMatch[2], 10) : undefined;
    console.log(`Converting ${svg} -> ${png} ...`);
    try {
      await convertSvgToPngWithSharp(svg, png, w, h);
      console.log(`Wrote ${png} (via sharp)`);
    } catch (e: any) {
      console.error(
        `sharp conversion failed for ${svg}:`,
        e && e.message ? e.message : e
      );
      console.error(
        "You can install ImageMagick/Inkscape and re-run, or pass --no-png to skip conversion."
      );
    }
  }
}

runConversions().then(() => console.log("Done."));
