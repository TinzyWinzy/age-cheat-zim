/**
 * Generates the PWA icon set from the brand SVG.
 *
 * The repo previously shipped Create React App's default `logo192.png` /
 * `logo512.png` (the React atom), which is what an installed AgeTrust app
 * would show on a home screen. These are produced from `public/pwa-icon.svg`
 * instead, so the icon set has a single source of truth.
 *
 *   any      — the rounded-square tile as designed
 *   maskable — brand mark scaled into the inner 80% "safe zone", full-bleed
 *              background, so Android can crop to any shape without clipping
 *              the shield
 *
 * Run with `npm run icons:pwa`. Output goes to `public/icons/`.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'icons');
const sourcePath = join(root, 'public', 'pwa-icon.svg');
const source = await readFile(sourcePath);

const BACKGROUND = '#181A2A';
const SAFE_ZONE_SCALE = 0.8;

// The mark itself, lifted from pwa-icon.svg without its background tile.
const MARK = `
  <path d="M256 72 400 128v128c0 88-61 152-144 184-83-32-144-96-144-184V128Z" fill="#00E6FF"/>
  <path d="M256 104 372 149v107c0 72-50 125-116 152-66-27-116-80-116-152V149Z" fill="#181A2A"/>
  <path d="M202 258l38 38 76-80" fill="none" stroke="#39FF14" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>`;

const maskableSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${BACKGROUND}"/>
  <g transform="translate(${(512 * (1 - SAFE_ZONE_SCALE)) / 2} ${(512 * (1 - SAFE_ZONE_SCALE)) / 2}) scale(${SAFE_ZONE_SCALE})">
    ${MARK}
  </g>
</svg>`;

await mkdir(outDir, { recursive: true });

for (const size of [192, 512]) {
  await sharp(source, { density: 384 })
    .resize(size, size)
    .png()
    .toFile(join(outDir, `pwa-${size}x${size}.png`));
}

await sharp(Buffer.from(maskableSvg)).png().toFile(join(outDir, 'maskable-512x512.png'));

// iOS applies its own mask and does not support transparency in touch icons.
await sharp(Buffer.from(maskableSvg))
  .resize(180, 180)
  .flatten({ background: BACKGROUND })
  .png()
  .toFile(join(outDir, 'apple-touch-icon.png'));

await writeFile(join(outDir, 'pwa-icon.svg'), source);

console.log('Wrote pwa-192x192.png, pwa-512x512.png, maskable-512x512.png, apple-touch-icon.png, pwa-icon.svg');
