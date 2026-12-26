// Draws each project's Mermaid diagram to src/diagrams/<slug>.svg.
// Run with `npm run diagrams` after editing a diagram, then commit the SVGs.
// It uses the Chrome or Edge already on this computer, so the hosting build
// never needs a browser. Diagrams that haven't changed are skipped.
import { readFile, readdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { parse } from "yaml";
import { KEY_CLASS, MERMAID_CONFIG, diagramHash } from "../src/lib/diagram-theme.ts";

const PROJECTS = "src/content/projects/";
const OUTPUT = "src/diagrams/";
const FONT = "node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2";

const files = (await readdir(PROJECTS)).filter((name) => /^[^_].*\.mdx?$/.test(name));
const jobs = [];
for (const file of files) {
  const { id, slug, diagram } = parse((await readFile(PROJECTS + file, "utf8")).split(/^---\s*$/m)[1]);
  const hash = diagramHash(diagram);
  const saved = await readFile(`${OUTPUT}${slug}.svg`, "utf8").catch(() => "");
  if (!saved.includes(`data-hash="${hash}"`)) jobs.push({ id, slug, diagram, hash });
}

if (jobs.length === 0) {
  console.log(`All ${files.length} diagrams are up to date.`);
  process.exit();
}

const browser = await openBrowser();
try {
  const page = await browser.newPage();
  // Labels must be measured in the site's own font, or the boxes come out the wrong size.
  const font = (await readFile(FONT)).toString("base64");
  await page.setContent(
    `<style>@font-face{font-family:"Space Grotesk Variable";font-weight:300 700;src:url(data:font/woff2;base64,${font})}</style>`,
  );
  await page.addScriptTag({ path: "node_modules/mermaid/dist/mermaid.min.js" });
  await page.evaluate(async (config) => {
    await document.fonts.load('16px "Space Grotesk Variable"');
    window.mermaid.initialize(config);
  }, MERMAID_CONFIG);

  for (const { id, slug, diagram, hash } of jobs) {
    const svg = await page.evaluate(
      async ({ name, source, hash }) => {
        const result = await window.mermaid.render(name, source);
        const holder = document.createElement("div");
        holder.innerHTML = result.svg;
        const el = holder.querySelector("svg");
        const { width, height } = el.viewBox.baseVal;
        el.style.maxWidth = ""; // keep the rest: Mermaid stores its colors there
        for (const name of ["role", "aria-roledescription"]) el.removeAttribute(name);
        el.setAttribute("width", Math.ceil(width));
        el.setAttribute("height", Math.ceil(height));
        el.setAttribute("data-hash", hash);
        el.setAttribute("aria-hidden", "true"); // the page describes the diagram in text
        return new XMLSerializer().serializeToString(el);
      },
      { name: `diagram-${slug}`, source: `${diagram.trim()}\n${KEY_CLASS}`, hash },
    );
    await writeFile(`${OUTPUT}${slug}.svg`, `${svg}\n`);
    console.log(`${id}  ${slug}.svg`);
  }
} finally {
  await browser.close();
}

async function openBrowser() {
  for (const channel of ["chrome", "msedge"]) {
    try {
      return await chromium.launch({ channel });
    } catch {
      // Not installed, so try the next one.
    }
  }
  throw new Error("Rendering diagrams needs Chrome or Edge installed on this computer.");
}
