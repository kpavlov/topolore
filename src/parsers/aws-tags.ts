/** The output of `aws resourcegroupstaggingapi get-resources`: resources by region. It records no links. */
import { awsKind } from "../lib/catalog.ts";
import { normalize, type Group, type Infra, type InfraNode } from "../lib/model.ts";
import type { Obj } from "./yaml.ts";

export function parseTaggedResources(data: Obj, path = ""): Infra {
  const groups = new Map<string, Group>();
  const nodes = new Map<string, InfraNode>();
  for (const entry of data.ResourceTagMappingList ?? []) {
    const arn = String(entry?.ResourceARN ?? "");
    const [prefix, , service, region, , ...rest] = arn.split(":");
    if (prefix !== "arn" || !rest.length) continue;
    const resource = rest.join(":").replace(/^\//, "");
    const type = service === "s3" ? "" : (/^([\w-]+)[/:]/.exec(resource)?.[1] ?? "");
    const parts = resource.split(/[/:]/).filter(Boolean);
    const tags = Object.fromEntries((entry.Tags ?? []).map((t: Obj) => [t.Key, t.Value]));
    if (region) groups.set(region, { id: `region:${region}`, label: region, kind: "aws.region" });
    nodes.set(arn, {
      id: arn,
      // A load balancer's ARN ends in a random id, with the name before it.
      label: tags.Name || (service === "elasticloadbalancing" && parts.at(-2)) || parts.at(-1) || arn,
      kind: awsKind(service, type),
      parent: region ? `region:${region}` : undefined,
      props: { arn, tags },
      sourceFile: path || undefined,
    });
  }
  if (!nodes.size) throw new Error("This tagging export lists no resources.");
  return normalize({ groups: [...groups.values()], nodes: [...nodes.values()], edges: [] });
}
