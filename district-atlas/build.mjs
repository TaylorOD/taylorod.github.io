import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";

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
const packages = ["react", "react-dom", "scheduler", "@fontsource-variable/dm-sans", "@fontsource/dm-serif-text"];
const notices = await Promise.all(packages.map(async name =>
  name + "\n" + await readFile("node_modules/" + name + "/LICENSE", "utf8")
));
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#faf9f4">
<script type="text/plain" id="third-party-notices">${notices.join("\n\n")}</script><title>Montana District Atlas</title><style>${styles}</style></head><body><div id="root"></div>
<noscript>Enable JavaScript to explore the district briefs.</noscript><script>${script.replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
await mkdir("dist", { recursive: true });
await writeFile("dist/index.html", html);

await writeFile("index.html", html);
