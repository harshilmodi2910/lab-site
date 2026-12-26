// Draws every favicon from the logo strokes. Run with: npm run icons
import { writeFile } from "node:fs/promises";
import sharp from "sharp";
import { LOGO_STROKES } from "../src/lib/logo.ts";

// Icons sit on a dark tile so the mint lines stay visible on light browser tabs.
// `inset` is the empty space around the mark, `radius` rounds the tile corners.
function icon({ inset, radius }) {
  const scale = (32 - inset * 2) / 32;
  const paths = LOGO_STROKES.map((d) => `<path d="${d}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${radius}" fill="#070A0F"/><g transform="translate(${inset} ${inset}) scale(${scale})" fill="none" stroke="#5EF2C2" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>\n`;
}

const tab = icon({ inset: 1, radius: 7 });
const app = icon({ inset: 5, radius: 0 }); // phones round the corners themselves

const png = (svg, size, name) =>
  sharp(Buffer.from(svg), { density: (72 * size) / 32 })
    .resize(size, size)
    .png()
    .toFile(`public/${name}`);

await Promise.all([
  writeFile("public/favicon.svg", tab),
  png(tab, 32, "favicon-32.png"),
  png(app, 180, "apple-touch-icon.png"),
  png(app, 192, "icon-192.png"),
  png(app, 512, "icon-512.png"),
]);
