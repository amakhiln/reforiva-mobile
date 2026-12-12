// Draws the Reforvia mark (the same "R" gauge as the web app's LogoMark) into every icon and splash image.
// Run from the repo root:  npm i --no-save sharp && node scripts/make-brand-assets.mjs
import { Buffer } from "node:buffer";
// eslint-disable-next-line import/no-unresolved -- installed on demand, see the line above
import sharp from "sharp";

const LIGHT = { accent: "#c2410c", ink: "#ffffff" };

// The glyph in the web mark's 64x64 box: stem and bowl, the leg, and the waypoint dot.
const glyph = (ink, stroke = ink) => `
  <g stroke="${stroke}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M23 47V17h12.5a9.5 9.5 0 0 1 0 19H23"/><path d="M35 36l8 11"/>
  </g>
  <circle cx="46.5" cy="49.5" r="3" fill="${ink}"/>`;

// The glyph's visual centre is about (34.7, 33.5); this puts it in the middle of a `size` box at `scale` of that box.
const placed = (size, scale, ink) => {
  const k = (size * scale) / 64;
  return `<g transform="translate(${size / 2 - 34.7 * k} ${size / 2 - 33.5 * k}) scale(${k})">${glyph(ink)}</g>`;
};

const svg = (size, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`;
const png = (name, markup, size) => sharp(Buffer.from(markup)).resize(size, size).png().toFile(`assets/${name}`);

const mark = (c, size) => svg(size, `<rect width="${size}" height="${size}" rx="${size / 4}" fill="${c.accent}"/>${placed(size, 1, c.ink)}`);

await Promise.all([
  // iOS rounds the corners itself, so the icon is full bleed with no transparency.
  png("icon.png", svg(1024, `<rect width="1024" height="1024" fill="${LIGHT.accent}"/>${placed(1024, 0.62, LIGHT.ink)}`), 1024),
  // Android adaptive icon: the glyph stays inside the central 66% that no mask cuts.
  png("android-icon-background.png", svg(1024, `<rect width="1024" height="1024" fill="${LIGHT.accent}"/>`), 1024),
  png("android-icon-foreground.png", svg(1024, placed(1024, 0.44, LIGHT.ink)), 1024),
  png("android-icon-monochrome.png", svg(1024, placed(1024, 0.44, "#000000")), 1024),
  // The native splash image is the "before" of the launch animation: the R drawn faint and flat, no tile. The in-app splash
  // (src/ui/splash/LaunchSplash.tsx) starts from the same picture in the same place, then transforms it into the mark.
  png("splash-icon.png", svg(400, `<g transform="scale(${400 / 64})">${glyph("#c4beb5")}</g>`), 400),
  png("splash-icon-dark.png", svg(400, `<g transform="scale(${400 / 64})">${glyph("#4d4d4d")}</g>`), 400),
  png("favicon.png", mark(LIGHT, 96), 48),
]);
console.log("brand assets written to assets/");
