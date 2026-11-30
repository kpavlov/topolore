/** The DOT that `terraform graph` and `tofu graph` print, both before Terraform 1.7 (`[root] …`) and after. */
import { terraformKind } from "./kinds.ts";
import { edgeId, normalize, type Edge, type Infra, type InfraNode } from "../../model.ts";

const NAME = String.raw`"((?:\\.|[^"\\])*)"`;
const STATEMENT = new RegExp(String.raw`^\s*${NAME}(?:\s*->\s*${NAME})?\s*(?:\[.*\])?\s*;?\s*$`, "gm");
const RESOURCE = /^(?:module\.[\w-]+(?:\[[^\]]*\])?\.)*(?!(?:var|local|output|data|module|provider|meta)\.)([A-Za-z][\w-]*)\.([\w-]+)(?:\[[^\]]*\])?$/;

const clean = (name: string) =>
  name
    .replace(/\\"/g, '"')
    .replace(/^\[root\] /, "")
    .replace(/ \((?:expand|close)\)$/, "");

export function parseTerraformGraph(text: string, path = ""): Infra {
  const next = new Map<string, Set<string>>();
  const nodes = new Map<string, InfraNode>();
  const add = (address: string) => {
    if (!next.has(address)) next.set(address, new Set());
    const match = RESOURCE.exec(address);
    if (match)
      nodes.set(address, { id: address, label: match[2], kind: terraformKind(match[1]), props: { terraform: match[1] }, sourceFile: path || undefined });
  };
  for (const [, a, b] of text.matchAll(STATEMENT)) {
    const from = clean(a);
    add(from);
    if (b === undefined) continue;
    add(clean(b));
    next.get(from)!.add(clean(b));
  }
  if (!nodes.size) throw new Error("This graph holds no Terraform resources.");
  const edges = new Map<string, Edge>();
  for (const from of nodes.keys()) {
    // Variables, locals, providers and the like are not drawn, but a dependency that runs through them still counts.
    const queue = [...next.get(from)!];
    const seen = new Set(queue);
    for (const to of queue) {
      if (nodes.has(to)) {
        if (to !== from) edges.set(edgeId(from, to), { id: edgeId(from, to), from, to });
        continue;
      }
      for (const further of next.get(to)!) if (!seen.has(further)) (seen.add(further), queue.push(further));
    }
  }
  return normalize({ nodes: [...nodes.values()], edges: [...edges.values()] });
}
