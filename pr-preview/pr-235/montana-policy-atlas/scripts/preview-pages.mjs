import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
const escape = value => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function metadata(title, description, url, root) {
  const fields = { "og:type": "website", "og:site_name": "Montana Policy Atlas", "og:title": title, "og:description": description, "og:url": url, "og:image": root + "atlas-card.png", "og:image:alt": "Montana Policy Atlas, showing the outline of Montana", "og:image:width": "1200", "og:image:height": "630" };
  return Object.entries(fields).map(([key,value]) => `<meta property="${key}" content="${escape(value)}">`).join("\n") + '\n<meta name="twitter:card" content="summary_large_image">';
}
export async function writePreviews(directory, { publicRoot, shareCard, previewViews }) {
  await mkdir(directory, { recursive: true });
  for (const view of previewViews()) {
    const { slug, title, text } = shareCard(view);
    const params = new URLSearchParams(view).toString();
    const url = publicRoot + "share/" + slug + ".html";
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title>
${metadata(title, text, url, publicRoot)}</head><body><main><h1>${escape(title)}</h1><p>${escape(text)}</p><a href="../#${escape(params)}">Open Montana Policy Atlas</a></main>
<script>const link=document.querySelector("a");location.replace("../#"+(location.search.slice(1)||link.hash.slice(1)));</script></body></html>`;
    await writeFile(join(directory, slug + ".html"), html);
  }
}
