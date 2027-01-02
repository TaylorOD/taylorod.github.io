import { metadata, writePreviews } from "./scripts/preview-pages.mjs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { cp, mkdtemp, rm, mkdir, readFile, writeFile } from "node:fs/promises";

const bundle = await build({
  entryPoints: ["src/main.tsx"],
  bundle: true,
  minify: true,
  write: false,
  outdir: "dist",
  target: ["es2020"],
  loader: { ".svg": "dataurl", ".woff2": "dataurl" },
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "inline",
});
const script = bundle.outputFiles.find((f) => f.path.endsWith(".js")).text;
const styles = bundle.outputFiles.find((f) => f.path.endsWith(".css")).text;
const packages = [
  "react",
  "react-dom",
  "scheduler",
  "@fontsource-variable/dm-sans",
  "@fontsource/dm-serif-text",
];
const notices = await Promise.all(
  packages.map(
    async (name) =>
      name +
      "\n" +
      (await readFile("node_modules/" + name + "/LICENSE", "utf8")),
  ),
);
// Put useful content in the document before React starts, including in script-disabled previews.
const temp = await mkdtemp(join(tmpdir(), "montana-atlas-"));
let readingHtml;
let headTags;
try {
  const renderer = join(temp, "reading.cjs");
  await build({
    entryPoints: ["src/reading.tsx"],
    bundle: true,
    platform: "node",
    format: "cjs",
    outfile: renderer,
    loader: { ".svg": "dataurl" },
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const { default: reading } = await import(pathToFileURL(renderer).href);
  readingHtml = reading.renderReadingEdition();
  const sharing = join(temp, "sharing.cjs");
  await build({ entryPoints: ["src/sharing.ts"], bundle: true, platform: "node", format: "cjs", outfile: sharing, loader: { ".svg": "dataurl" } });
  const { default: previews } = await import(pathToFileURL(sharing).href);
  await writePreviews("dist/share", previews);
  headTags = metadata("Montana Policy Atlas", "Explore clean energy, transportation and statewide bills for all 100 Montana House districts.", previews.publicRoot, previews.publicRoot);
} finally {
  await rm(temp, { recursive: true, force: true });
}
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#faf9f4">
${headTags}
<script type="text/plain" id="third-party-notices">${notices.join("\n\n")}</script><title>Montana Policy Atlas</title><style>${styles}</style></head><body><div id="root">${readingHtml}</div>
<script>${script.replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
await mkdir("dist", { recursive: true });
await writeFile("dist/index.html", html);

await writeFile("dist/atlas-card.png", await readFile("atlas-card.png"));
await writeFile("index.html", html);
await cp("dist/share", "share", { recursive: true });
