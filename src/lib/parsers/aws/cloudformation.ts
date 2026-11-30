/** CloudFormation templates, hand-written or synthesized by CDK: `Ref`, `GetAtt`, `Sub` and `DependsOn` become links. */
import { Pair, YAMLMap, type Tags } from "yaml";
import { awsKind } from "./kinds.ts";
import { edgeId, normalize, type Edge, type Infra, type InfraNode } from "../../model.ts";
import { readYaml, type Obj } from "../yaml.ts";
import type { SourceFile } from "../index.ts";

const INTRINSICS = [
  "Ref",
  "Condition",
  "And",
  "Base64",
  "Cidr",
  "Equals",
  "FindInMap",
  "GetAtt",
  "GetAZs",
  "If",
  "ImportValue",
  "Join",
  "Length",
  "Not",
  "Or",
  "Select",
  "Split",
  "Sub",
  "ToJsonString",
  "Transform",
];

/** YAML's `!Ref x` is JSON's `{"Ref": "x"}`; without these tags it would be read as the plain text `x`. */
const TAGS = INTRINSICS.flatMap((name) => {
  const tag = `!${name}`;
  const key = name === "Ref" || name === "Condition" ? name : `Fn::${name}`;
  const wrap = (value: unknown) => {
    const map = new YAMLMap();
    map.items.push(new Pair(key, value));
    return map;
  };
  return [
    { tag, resolve: (value: string) => ({ [key]: value }) },
    { tag, collection: "seq", resolve: wrap },
    { tag, collection: "map", resolve: wrap },
  ];
}) as Tags;

/** `${Name}` or `${Name.Attr}`; `${AWS::Region}` and the literal `${!Name}` do not match. */
const PLACEHOLDER = /\$\{\s*([A-Za-z0-9]+)(?:\.[\w.]+)?\s*\}/g;

function references(value: unknown, out: string[]): void {
  if (!value || typeof value !== "object") return;
  for (const [key, inner] of Object.entries(value)) {
    if (key === "Ref" && typeof inner === "string") out.push(inner);
    else if (key === "Fn::GetAtt") out.push(String(Array.isArray(inner) ? inner[0] : inner).split(".")[0]);
    else if (key === "Fn::Sub") {
      const [text, variables = {}] = [inner].flat() as [unknown, Obj?];
      for (const [, name] of String(text).matchAll(PLACEHOLDER)) if (!Object.hasOwn(variables, name)) out.push(name);
      references(variables, out);
    } else references(inner, out);
  }
}

const SECRET = /password|secretstring|token$|apikey/i;

/** Environment values and password-like fields are where secrets live: keep the names only. */
function hide(value: unknown, key = ""): unknown {
  if (/environment/i.test(key) && Array.isArray(value)) return value.map((v) => v?.Name);
  if (key === "Variables" && value && typeof value === "object") return Object.keys(value);
  if (SECRET.test(key) && typeof value === "string") return "(sensitive)";
  if (Array.isArray(value)) return value.map((v) => hide(v));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, hide(v, k)]));
  return value;
}

export function parseCloudFormation(file: SourceFile): Infra {
  const nodes: InfraNode[] = [];
  const links: [string, string[]][] = [];
  for (const doc of readYaml(file.text, TAGS))
    for (const [id, resource] of Object.entries((doc.value?.Resources ?? {}) as Obj)) {
      const type = String(resource?.Type ?? "");
      if (!type || type === "AWS::CDK::Metadata") continue;
      const [, service = "custom", name] = type.split("::");
      const properties: Obj = resource.Properties ?? {};
      const label = ["Name", "FunctionName", "TableName", "BucketName", "QueueName", "TopicName", "DBInstanceIdentifier"]
        .map((k) => properties[k])
        .find((v) => typeof v === "string" && v);
      // CDK names nothing and hashes its ids; the construct path holds the name that was written.
      const construct = String(resource.Metadata?.["aws:cdk:path"] ?? "")
        .replace(/\/(Resource|Default)$/, "")
        .split("/")
        .at(-1);
      nodes.push({
        id,
        label: label ?? (construct || id),
        kind: awsKind(service, name),
        props: { cloudformation: type, ...(hide(properties) as Obj) },
        sourceFile: file.path || undefined,
        ...doc.lines(["Resources", id]),
      });
      const to: string[] = [resource.DependsOn ?? []].flat();
      references(properties, to);
      links.push([id, to]);
    }
  if (!nodes.length) throw new Error("This CloudFormation template has no resources.");
  const ids = new Set(nodes.map((n) => n.id));
  const edges = new Map<string, Edge>();
  for (const [from, targets] of links)
    for (const to of targets) if (to !== from && ids.has(to)) edges.set(edgeId(from, to), { id: edgeId(from, to), from, to });
  return normalize({ nodes, edges: [...edges.values()] });
}
