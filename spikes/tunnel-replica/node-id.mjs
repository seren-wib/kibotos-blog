// Spike origin for SDD 3.4. Answers every request with the node name so the
// split between two cloudflared replicas can be counted. ?sleep=<ms> holds the
// response open to see whether an in-flight request survives a connector stop.
import http from "node:http";
import os from "node:os";

const name = process.env.NODE_NAME ?? os.hostname();
const port = Number(process.env.PORT ?? 3211);

http
  .createServer((req, res) => {
    const sleep = Number(new URL(req.url, "http://x").searchParams.get("sleep") ?? 0);
    setTimeout(() => {
      res.writeHead(200, { "content-type": "text/plain", "cache-control": "no-store" });
      res.end(`node=${name}\n`);
    }, Math.min(sleep, 60000));
  })
  .listen(port, "127.0.0.1", () => console.log(`node-id ${name} on ${port}`));
