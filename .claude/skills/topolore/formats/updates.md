# Updates, recordings and live streams

One update format for live streams, `.jsonl` recordings and the `apply_updates` tool.

```jsonc
{ "type": "node", "id": "db", "state": "fire", "message": "CPU 99%", "metrics": { "cpu": 0.99 } }
{ "type": "edge", "from": "api", "to": "db", "state": "slow", "latencyMs": 1400, "rps": 40 }
{ "type": "edge", "id": "api->db", "speed": "fast" }
{ "type": "node", "id": "cache", "kind": "aws.elasticache", "parent": "vpc" }  // new id + kind: adds a node
{ "type": "edge", "from": "api", "to": "cache" }                               // new pair of existing nodes: adds a link
{ "type": "group", "id": "eu", "label": "Europe" }
{ "type": "remove", "id": "cache" }                                            // also removes its links; a group must be empty
{ "type": "snapshot", "nodes": [...], "edges": [...], "groups": [...] }         // replaces the whole topology
```

- Ids must match the loaded topology. A node update for an unknown id without `kind` is ignored, and so is an edge
  between nodes that do not exist.
- To reroute traffic, remove the old edge and add the new one.
- State changes repaint in place; anything that changes the structure runs the layout again.

## Recordings (`.jsonl`)

Passed as `stream=<url>.jsonl` (served with CORS), or opened together with the topology. One update per line plus `t`
(seconds from start) or ISO `at` (no offset means UTC), in chronological order. A line with neither follows the previous
one; `//` starts a comment. The page shows a timeline with play, pause, seek and speed.

```jsonc
// checkout incident
{ "t": 0, "type": "edge", "id": "checkout->payments", "rps": 900 }
{ "t": 12.5, "type": "node", "id": "payments", "state": "fire", "message": "Pool exhausted" }
{ "at": "2024-07-30T12:55:00Z", "type": "node", "id": "payments", "state": "ok" }
```

Full guide: https://kpavlov.github.io/topolore/docs/event-log.md

## Live streams

`stream=wss://…` opens a WebSocket, `stream=https://…` Server-Sent Events. Each WebSocket message, or SSE `data:`
message (unnamed events only), is one update, a JSON array of them, or newline-separated JSON.

- From the https site use `wss://` or `https://`; `ws://localhost` and `http://localhost` also work in Chrome and Firefox.
- SSE needs `Access-Control-Allow-Origin: https://kpavlov.github.io`.

Minimal SSE source:

```js
// node sse.mjs, then open https://kpavlov.github.io/topolore/?sample=multicloud&stream=http://localhost:8080
import { createServer } from "node:http";
createServer((req, res) => {
  res.writeHead(200, { "content-type": "text/event-stream", "access-control-allow-origin": "https://kpavlov.github.io" });
  const send = (u) => res.write(`data: ${JSON.stringify(u)}\n\n`);
  const timer = setInterval(() => send({ type: "node", id: "db", state: Math.random() < 0.2 ? "fire" : "ok" }), 2000);
  req.on("close", () => clearInterval(timer));
}).listen(8080);
```
