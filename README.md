# Topolore

A 3D viewer for infrastructure: **https://kpavlov.github.io/topolore/**. Give it a topology and, if you like, a stream
of updates. Groups (cloud, region, VPC, cluster, namespace) become stacked plates, services shaped blocks with
platform icons, connections arcs with traffic flowing along them. States show as they change: a service on fire, down
or degraded; a link slow or broken.

## Use

- **Camera:** drag to rotate, right-drag to pan, scroll to zoom; **Iso**, **3D**, **Top**, **Fit**. **Rotate** cycles
  counterclockwise, stopped, clockwise, stopped. Zoom is remembered locally.
- **Inspect:** hover for a title, click a node, link or group for details; Esc clears. **Search** or Cmd/Ctrl+K.
- **Explore:** legend entries filter by category or state (Shift/Ctrl/Cmd-click combines). **Blast radius** (B) shows a
  node's callers and dependencies. **Highlight** dims everything but the matches.
- **Compare and export:** **Diff / Compare** two versions; **Export** PNG, SVG or Mermaid; **Share URL**.
- **Load:** **Open** (files, folders, `.zip`, URL, samples), drag and drop, or **Source** to edit or paste. ◐ toggles
  light and dark.
- **Simulation** replays a sample's recorded events, or makes up traffic and incidents for any other file.

**Inputs:** Topolore JSON and HCL, Terraform/OpenTofu (`.tf`, `.tofu`, `.tf.json`, `show -json`, `graph`),
CloudFormation and CDK templates, `aws resourcegroupstaggingapi get-resources` (resources by region and EKS cluster, no links), Docker
Compose, Kubernetes YAML and `.topolore.json` snapshots. `.tf` references link across the files of one directory; for
links across modules, load `show -json`.

## Links

| Parameter                       | Does                                                                                                                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `#infra=<value>`, `?infra=`     | The file itself: its text, deflated (raw), base64url. Plain base64url works too. The hash never reaches a server.                                                                           |
| `?src=<url>`                    | Fetches the file; the host must allow cross-origin reads.                                                                                                                                   |
| `?sample=<id>`                  | A bundled sample (the default with no source; it plays its events).                                                                                                                         |
| `?stream=<url>`, `?events=`     | `ws(s)://` WebSocket, `http(s)://` Server-Sent Events, or a `.jsonl` recording.                                                                                                             |
| `?highlight=k8s,aws.rds,issues` | Brings matches forward: id, label, kind or kind prefix, or a containing group. `issues`: every node not ok and both ends of slow or broken links.                                           |
| `?readonly`                     | Watching only: no Open, drag and drop, stream box or Simulation. A given `stream` still connects.                                                                                           |
| `?rotate`                       | Starts the camera turning.                                                                                                                                                                  |
| `?embed`                        | For an `<iframe>`: the diagram, its title and an **Open in Topolore** link; legend and events folded. Implies `readonly`. On by itself inside a frame; `embed=0` gives the full page there. |

```html
<iframe src="https://kpavlov.github.io/topolore/?sample=platform" width="100%" height="480" loading="lazy" style="border:0" title="Infrastructure"></iframe>
```

GitHub strips `<iframe>` from Markdown (READMEs, issues, pull requests): there, link to the page instead.

Choosing a source or stream updates the address, so reload, Back and Forward reopen it. Several files travel as one
bundle, encoded like a single file: `{"version":1,"rawSources":[{"path":"main.tf","text":"…"},…]}`; the paths pick the
readers. **Share URL** scans for secrets (best effort) and offers redaction, a compact link and a snapshot file. URLs
can carry credentials: review them before sharing.

```sh
python3 -c "import sys,zlib,base64;print(base64.urlsafe_b64encode(zlib.compress(sys.stdin.buffer.read(),9)[2:-4]).decode().rstrip('='))" < infra.hcl
# https://kpavlov.github.io/topolore/#infra=<output>
```

## Files

```json
{
  "title": "Shop",
  "links": [{ "label": "Postmortem", "url": "https://example.com/postmortem" }],
  "groups": [{ "id": "gcp", "label": "GCP", "kind": "gcp" }],
  "nodes": [
    { "id": "api", "kind": "gcp.run", "parent": "gcp" },
    { "id": "db", "kind": "gcp.sql", "parent": "gcp", "state": "degraded", "message": "Replica lag" }
  ],
  "edges": [{ "from": "api", "to": "db", "protocol": "postgres", "rps": 300 }]
}
```

```hcl
title = "Shop"
group "gcp" { kind = "gcp"
  node "api" { kind = "gcp.run"  calls = ["db"] }
  node "db"  { kind = "gcp.sql" }
}
edge "api" "db" { protocol = "postgres"  rps = 300 }
```

- **Kinds** are `provider.service` (`aws.rds`, `gcp.pubsub`, `azure.cosmos`, `k8s.deployment`, `helm.release`,
  `db.postgresql`, `saas.stripe`; outside actors `internet`, `user`, `customers`, `client.mobile`, `browser`,
  `partner`). The kind picks icon, shape and colour; an unknown service gets its provider's logo and a badge.
  `?sample=icons` shows every icon with a kind that uses it.
- **States:** nodes `ok`, `degraded`, `down`, `fire`, `unknown`; edges `ok`, `slow`, `broken`, `idle`.
- **Flow speed:** `speed` (`slow`/`medium`/`fast`) or `latencyMs` (under 50 ms fast, under 250 ms medium). Otherwise
  the same network is fast, the same cloud or region medium, across clouds or outside every group slow. `rps` colours
  the pipe from teal to cobalt.
- **Terraform:** each `resource` is a node, each reference (attributes, nested blocks, `${…}`) an edge; `group = "…"`
  places it on a plate; `module`, `provider` and `locals` are looked through.
- Title `links` must be absolute http(s) URLs.

## Updates and recordings

Each stream message is one update, a JSON array of them, or newline-separated JSON. See the
[event log guide](public/docs/event-log.md).

```jsonc
{ "type": "node", "id": "db", "state": "fire", "message": "CPU 99%", "metrics": { "cpu": 0.99 } }
{ "type": "edge", "from": "api", "to": "db", "state": "slow", "latencyMs": 1400, "rps": 40 }
{ "type": "node", "id": "cache", "kind": "gcp.memorystore", "parent": "gcp" }   // new id + kind: adds a node
{ "type": "edge", "from": "api", "to": "cache" }                                // new pair: adds an edge
{ "type": "group", "id": "eu", "label": "Europe" }
{ "type": "remove", "id": "cache" }                                             // node, group or edge, and its edges
{ "type": "snapshot", "nodes": [...], "edges": [...], "groups": [...] }          // replaces the topology
```

A `.jsonl` recording is one update per line with `t` (seconds) or an ISO `at` (UTC without an offset), in order; a line
without either follows the previous one; `//` starts a comment. Open it with `?stream=`, or open or drop it with or
after its topology. The timeline plays, pauses, rewinds, seeks and sets the speed; **Dynamic** (on by default) spreads
out nearby events up to the chosen speed. To switch a path, remove the old edge and add the new one.

## Colours

Nodes take their platform's colour for their category, from `src/lib/platforms/*.json`; anything else its category's
colour (compute blue, data purple, storage green, network teal, messaging pink, security indigo, SaaS lime).

| Platform   | Colours                                                                                                                      |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------- |
| AWS        | Architecture icon colours: compute orange, databases magenta, storage green, networking purple, messaging pink, security red |
| Azure      | Sampled from its icons: compute blue, databases dark blue, storage teal, Key Vault orange                                    |
| GCP        | Compute Google blue; its icons give other categories no colour                                                               |
| Kubernetes | Workloads Kubernetes blue (official); services teal, volumes and config maps green, secrets and RBAC red (ours)              |
| Cloudflare | The logo's orange                                                                                                            |

Plates are tinted and outlined in their platform's colour; AWS regions, VPCs and subnets use AWS's group colours.
Pipes run cyan to indigo with traffic; amber is slow, red broken.

## Agents

The page offers [WebMCP](https://webmachinelearning.github.io/webmcp/) tools (`document.modelContext`); the public site
needs a browser with built-in WebMCP. With `?readonly` or `?embed` only `get_topology` and `set_view` are offered.

| Tool             | Does                                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------- |
| `get_topology`   | Infrastructure, states, selection, view, simulation, last error, recent events               |
| `apply_updates`  | Applies [updates](#updates-and-recordings), reporting each rejected one                      |
| `load_infra`     | Loads file text: `json` for any JSON input or bundle, `hcl` for HCL and Terraform            |
| `set_view`       | Highlight, selection, camera                                                                 |
| `set_simulation` | Starts or stops the simulation; it starts by itself with a sample, so stop it before testing |

The [`topolore` skill](.claude/skills/topolore/SKILL.md) teaches a coding agent to use the public site, with a
reference per input format. Claude Code loads it here; copy the folder to use it elsewhere.

Local agents: `pnpm dev` also loads a WebMCP runtime and a [relay](https://www.npmjs.com/package/@mcp-b/webmcp-local-relay)
script from jsDelivr. Open exactly `http://localhost:5173`, restart Claude Code here and approve `topolore` from
`.mcp.json` (or `make inspector`, **Connect**, **List Tools**). Only `webmcp_*` tools? Reload the tab. Those scripts
share the page with anything loaded from `private/`, and a connected agent can read it.

## Develop

```sh
make dev       # installs if needed, starts Vite and opens the browser
make build     # tests, then builds dist/
make format    # Prettier; `pnpm dev` also formats files under src/ and test/ on save
make update    # every dependency to its latest version, majors included; then make build
```

Also `pnpm test`, `typecheck`, `artifact` (one self-contained page) and `icons` (regenerates
`src/lib/icons.json`).

- `src/lib/parsers/`: a reader per input format (`aws/`, `terraform/`, `kubernetes.ts`, `compose.ts`, `hcl.ts`, …);
  `detect.ts` tells them apart, `index.ts` merges what they read.
- `src/lib/catalog.ts`: what a kind looks like. `src/lib/platforms/*.json`: each platform's colours,
  and its own class for a service where its conventions differ from the generic rules.
- Samples: `public/samples/`, listed in `index.json`. Files in `private/` (gitignored) appear under **Local** in
  `pnpm dev` only; a `name.jsonl` beside `name.hcl` becomes its events.
- `.github/workflows/pages.yml` tests, builds and deploys to GitHub Pages on every push to `main` (enable once:
  **Settings → Pages → Source: GitHub Actions**).

## Postmortem samples

Topologies are schematic; event times follow the published reports.

| Sample                     | Source and caveats                                                                                                                                                                            |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Azure Front Door, Jul 2024 | [Post-incident review](https://azure.status.microsoft/status/history/?trackingId=KTY1-HW8); simplified topology                                                                               |
| GitHub Actions, May 2026   | [Availability report](https://github.blog/news-insights/company-news/github-availability-report-may-2026/); recovery node does not represent machines or capacity counts                      |
| Cloudflare PDX, Nov 2023   | [Postmortem](https://blog.cloudflare.com/post-mortem-on-cloudflare-control-plane-and-analytics-outage/); per-product states schematic, Nov 3 bootstrap times illustrative                     |
| AWS US-EAST-1, Dec 2021    | [Summary](https://aws.amazon.com/message/12721/); staggered recovery, no onset or recovery times AWS did not report                                                                           |
| Twilio billing, Jul 2013   | [Post-mortem](https://www.twilio.com/en-us/blog/company/communications/billing-incident-post-mortem-breakdown-analysis-and-root-cause-html); replica count schematic, SMS and voice stayed up |

## License

GPL-3.0-or-later ([LICENSE](LICENSE)): use, change and share it, commercially too; anything you distribute that
includes or derives from it must be GPL with its source, so it cannot go into a closed-source product. Icons come from
[Iconify's `logos` set](https://github.com/gilbarbara/logos) (CC0); cloud, Kubernetes and vendor marks belong to their
owners.
