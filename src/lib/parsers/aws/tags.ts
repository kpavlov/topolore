/**
 * The output of `aws resourcegroupstaggingapi get-resources`: resources by region, and inside it by the EKS cluster
 * (and, for pods, the namespace) their ARN or tags name. It records no links.
 */
import { awsKind } from "./kinds.ts";
import { normalize, type Group, type Infra, type InfraNode } from "../../model.ts";
import type { Obj } from "../yaml.ts";

/** Tags whose value is the name of the EKS cluster the resource belongs to. */
const CLUSTER_TAGS = ["eks:cluster-name", "aws:eks:cluster-name", "elbv2.k8s.aws/cluster", "KubernetesCluster"];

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
    let parent = region ? `region:${region}` : undefined;
    if (parent) groups.set(parent, { id: parent, label: region, kind: "aws.region" });
    // An EKS ARN is `cluster/<name>`, `nodegroup/<cluster>/…` or `pod/<cluster>/<namespace>/<name>/<uid>`.
    const pod = service === "eks" && type === "pod" && parts.length === 5;
    const cluster = service === "eks" ? parts[1] : CLUSTER_TAGS.map((key) => tags[key]).find(Boolean);
    if (cluster) {
      const id = `eks:${region}:${cluster}`;
      groups.set(id, { id, label: `EKS ${cluster}`, kind: "k8s", parent });
      parent = id;
      if (pod) {
        parent = `${id}/${parts[2]}`;
        groups.set(parent, { id: parent, label: parts[2], kind: "k8s.namespace", parent: id });
      }
    }
    // A load balancer's, target group's and pod's ARN ends in a random id, with the name before it.
    const named = service === "elasticloadbalancing" || pod;
    nodes.set(arn, {
      id: arn,
      label: tags.Name || (named && parts.at(-2)) || parts.at(-1) || arn,
      kind: pod ? "k8s.pod" : awsKind(service, type),
      parent,
      props: { arn, tags },
      sourceFile: path || undefined,
    });
  }
  if (!nodes.size) throw new Error("This tagging export lists no resources.");
  return normalize({ groups: [...groups.values()], nodes: [...nodes.values()], edges: [] });
}
