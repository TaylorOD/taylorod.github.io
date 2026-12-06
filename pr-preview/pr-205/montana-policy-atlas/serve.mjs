import http from "node:http";
import { readFile } from "node:fs/promises";
const files = new URL("./dist/", import.meta.url);
const port = Number(process.env.PORT ?? 4173);
http.createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  if (!/^\/(?:index\.html|share\/[a-z0-9-]+\.html|atlas-card\.png)?$/.test(path)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL(path.slice(1) || "index.html", files));
    res.writeHead(200, { "Content-Type": path.endsWith(".png") ? "image/png" : "text/html; charset=utf-8" }).end(data);
  } catch { res.writeHead(404).end(); }
}).listen(port, "127.0.0.1", () => console.log("Open http://127.0.0.1:" + port));
