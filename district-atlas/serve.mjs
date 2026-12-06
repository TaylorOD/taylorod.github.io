import http from "node:http";
import { readFile } from "node:fs/promises";

const page = await readFile(new URL("./dist/index.html", import.meta.url));
const port = Number(process.env.PORT ?? 4173);
http
  .createServer((req, res) => {
    if (new URL(req.url, "http://localhost").pathname !== "/") {
      res.writeHead(404).end();
      return;
    }
    res
      .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
      .end(page);
  })
  .listen(port, "127.0.0.1", () =>
    console.log("Open http://127.0.0.1:" + port),
  );
