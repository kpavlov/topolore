import { readYaml } from "../src/lib/parsers/yaml.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { diffTopology } from "../src/graph/topology-diff.ts";
import { lookOf } from "../src/lib/catalog.ts";
import { awsKind } from "../src/lib/parsers/aws/kinds.ts";
import { terraformKind } from "../src/lib/parsers/terraform/kinds.ts";
import icons from "../src/lib/icons.json" with { type: "json" };
import { readPicked } from "../src/lib/parsers/files.ts";
import { unzip } from "../src/lib/parsers/zip.ts";
import { detectFormat, wanted } from "../src/lib/parsers/detect.ts";
import { ingest, sourceBlock } from "../src/lib/parsers/index.ts";
import { highlighted } from "../src/lib/model.ts";

const sample = (name: string) => readFileSync(new URL(`../public/samples/${name}`, import.meta.url), "utf8");
const ids = (list: { id: string }[]) => list.map((x) => x.id).sort();

test("the samples still load through ingest", () => {
  const index: { file: string }[] = JSON.parse(sample("index.json"));
  for (const { file } of index) {
    const { infra, diff } = ingest([{ path: file, text: sample(file) }]);
    assert.ok(infra.nodes.length > 3, file);
    // The tagging API records no links, and a gallery has none to show.
    if (file !== "aws-tagged-resources.json" && file !== "icons.hcl") assert.ok(infra.edges.length > 2, file);
    assert.equal(!!diff, file === "terraform-plan.json", file);
  }
});

test("the plan sample shows something added, changed and removed", () => {
  const { diff } = ingest([{ path: "terraform-plan.json", text: sample("terraform-plan.json") }]);
  assert.deepEqual(diffTopology(diff!.base, diff!.target).counts, { added: 1, modified: 3, removed: 1 });
});

test("references resolve across .tf files, through locals and data sources", () => {
  const loaded = ingest([
    {
      path: "infra/vpc.tf",
      text: 'resource "aws_vpc" "main" {\n  cidr_block = var.cidr\n}\nvariable "cidr" { default = "10.0.0.0/16" }\nlocals { vpc = aws_vpc.main.id }',
    },
    {
      path: "infra/ecs.tf",
      text: [
        'resource "aws_ecs_service" "api" {',
        '  name = "api-${var.env}"',
        "  vpc = local.vpc",
        "  depends_on = [aws_lb.front]",
        "  count = var.enabled ? 1 : 0",
        "  subnets = [for s in aws_subnet.all : s.id]",
        '  arn = "${lookup(var.arns, "api")}"',
        "  zone = data.aws_route53_zone.z.id",
        "}",
        'resource "aws_subnet" "all" { vpc_id = aws_vpc.main.id }',
        'resource "aws_lb" "front" { tags = { Name = "x" } }',
        'data "aws_route53_zone" "z" { name = aws_route53_record.r[0].name }',
        'resource "aws_route53_record" "r" { count = 2 }',
      ].join("\n"),
    },
  ]);
  const edges = ids(loaded.infra.edges);
  for (const to of ["aws_vpc.main", "aws_lb.front", "aws_subnet.all", "aws_route53_record.r"]) assert.ok(edges.includes(`aws_ecs_service.api->${to}`), to);
  const api = loaded.infra.nodes.find((n) => n.id === "aws_ecs_service.api")!;
  assert.deepEqual([api.sourceFile, api.lineStart, api.lineEnd], ["infra/ecs.tf", 1, 9]);
  assert.match(sourceBlock(api, loaded.sources)!, /^resource "aws_ecs_service" "api" \{[\s\S]*\n\}$/);
  assert.equal(api.props?.vpc, "local.vpc");
});

test("each directory is its own module: equal addresses do not collide or cross-link", () => {
  const module = 'resource "aws_s3_bucket" "this" {}\nresource "aws_lambda_function" "fn" { bucket = aws_s3_bucket.this.id }';
  const { infra } = ingest([
    { path: "a/main.tf", text: module },
    { path: "b/main.tf", text: module },
  ]);
  assert.deepEqual(ids(infra.edges), ["a/aws_lambda_function.fn->a/aws_s3_bucket.this", "b/aws_lambda_function.fn->b/aws_s3_bucket.this"]);
});

test("one broken file among many is reported, not fatal", () => {
  const loaded = ingest([
    { path: "ok.tf", text: 'resource "aws_vpc" "a" {}' },
    { path: "bad.tf", text: 'resource "x" "y" {' },
    { path: "package.json", text: '{"name":"x"}' },
  ]);
  assert.equal(loaded.infra.nodes.length, 1);
  assert.match(loaded.warnings.join(), /bad\.tf: /);
  assert.deepEqual(
    loaded.sources.map((s) => s.path),
    ["ok.tf"],
  );
});

test(".tf.json resolves references to and from .tf files", () => {
  const { infra } = ingest([
    {
      path: "a.tf.json",
      text: JSON.stringify({ resource: { aws_lambda_function: { fn: { role: "${aws_iam_role.r.arn}", depends_on: ["aws_sqs_queue.q"] } } } }),
    },
    { path: "b.tf", text: 'resource "aws_iam_role" "r" {}\nresource "aws_sqs_queue" "q" {}' },
  ]);
  assert.deepEqual(ids(infra.edges), ["aws_lambda_function.fn->aws_iam_role.r", "aws_lambda_function.fn->aws_sqs_queue.q"]);
});

test("folder filter skips vendored and lock files", () => {
  for (const path of ["main.tf", "k8s/app.yaml", "x.topolore.json", "main.tf.json"]) assert.ok(wanted(path), path);
  for (const path of [".git/config.json", "node_modules/a/package.json", "x/.terraform/modules/m.tf", ".terraform.lock.hcl", "a.png"])
    assert.ok(!wanted(path), path);
});

test("unrecognised or unsupported input fails loudly instead of drawing nothing", () => {
  assert.throws(() => ingest([{ path: "package.json", text: '{"name":"x"}' }]), /cannot tell/);
  assert.throws(() => ingest([{ path: "x", text: '{"@level":"info"}\n{"@level":"info"}' }]), /terraform show -json/);
});

const COMPOSE = `
services:
  web:
    image: nginx:1.27
    ports: ["8080:80"]
    depends_on: { api: { condition: service_started } }
    networks: [front]
  api:
    build: ./api
    links: ["cache:redis"]
    environment:
      - DB_PASSWORD=hunter2hunter2
    networks: [front, back]
  db:
    image: registry:5000/library/postgres:16
    environment: { POSTGRES_PASSWORD: s3cretvalue }
    networks: [back]
  cache:
    image: redis:7
`;

test("docker compose: kinds, depends_on, links, networks and redacted environment", () => {
  const { infra, sources } = ingest([{ path: "compose.yaml", text: COMPOSE }]);
  assert.deepEqual(ids(infra.edges), ["api->cache", "api->db", "web->api"]);
  assert.equal(infra.edges.find((e) => e.id === "api->db")?.undirected, true);
  assert.equal(infra.edges.find((e) => e.id === "web->api")?.undirected, undefined, "depends_on wins over a shared network");
  assert.deepEqual(ids(infra.nodes.filter((n) => highlighted(infra, ["category:data"]).has(n.id))), ["cache", "db"]);
  assert.doesNotMatch(JSON.stringify(infra), /hunter2|s3cretvalue/);
  const db = infra.nodes.find((n) => n.id === "db")!;
  assert.match(sourceBlock(db, sources)!, /^\s*db:\n\s+image:[\s\S]*networks: \[back\]$/);
  assert.equal(detectFormat("pasted", COMPOSE), "compose");
});

const K8S = `apiVersion: apps/v1
kind: Deployment
metadata: { name: api, namespace: shop }
spec:
  template:
    metadata: { labels: { app: api, tier: web } }
    spec:
      containers:
        - name: api
          image: api:1
          envFrom: [{ configMapRef: { name: settings } }]
          env: [{ name: KEY, valueFrom: { secretKeyRef: { name: creds, key: k } } }]
      volumes: [{ name: d, persistentVolumeClaim: { claimName: data } }]
---
apiVersion: apps/v1
kind: Deployment
metadata: { name: other, namespace: elsewhere }
spec: { template: { metadata: { labels: { app: api } }, spec: { containers: [] } } }
---
apiVersion: v1
kind: Service
metadata: { name: api-svc, namespace: shop }
spec: { selector: { app: api } }
---
apiVersion: v1
kind: Service
metadata: { name: headless, namespace: shop }
spec: {}
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: { name: edge, namespace: shop }
spec:
  rules: [{ host: shop.test, http: { paths: [{ path: /, backend: { service: { name: api-svc } } }] } }]
---
apiVersion: v1
kind: ConfigMap
metadata: { name: settings, namespace: shop }
data: { A: "1" }
---
apiVersion: v1
kind: Secret
metadata: { name: creds, namespace: shop }
data: { k: c3VwZXJzZWNyZXQ= }
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata: { name: data, namespace: shop }
`;

test("Kubernetes: selectors, ingress backends and references, within a namespace", () => {
  const { infra } = ingest([{ path: "all.yaml", text: K8S }]);
  const from = (id: string) =>
    infra.edges
      .filter((e) => e.from === id)
      .map((e) => e.to)
      .sort();
  assert.deepEqual(from("shop/service/api-svc"), ["shop/deployment/api"]);
  assert.deepEqual(from("shop/service/headless"), []);
  assert.deepEqual(from("shop/ingress/edge"), ["shop/service/api-svc"]);
  assert.deepEqual(from("shop/deployment/api"), ["shop/configmap/settings", "shop/persistentvolumeclaim/data", "shop/secret/creds"]);
  assert.doesNotMatch(JSON.stringify(infra), /c3VwZXJzZWNyZXQ/);
  const secret = infra.nodes.find((n) => n.id === "shop/secret/creds")!;
  assert.equal(secret.parent, "namespace:shop");
  assert.ok(secret.lineStart! > 30 && secret.lineEnd! > secret.lineStart!);
});

const STATE = {
  format_version: "1.0",
  values: {
    root_module: {
      resources: [{ address: "aws_vpc.main", mode: "managed", type: "aws_vpc", name: "main", values: { cidr_block: "10.0.0.0/16" } }],
      child_modules: [
        {
          address: "module.app",
          resources: [
            {
              address: "module.app.aws_db_instance.db[0]",
              mode: "managed",
              type: "aws_db_instance",
              name: "db",
              values: { identifier: "orders", password: "p4ssw0rd-zz" },
              sensitive_values: { password: true },
              depends_on: ["aws_vpc.main"],
            },
            { address: "module.app.aws_lambda_function.fn", mode: "managed", type: "aws_lambda_function", name: "fn", values: {} },
            { address: "module.app.data.aws_region.x", mode: "data", type: "aws_region", name: "x", values: {} },
          ],
        },
      ],
    },
  },
  configuration: {
    root_module: {
      resources: [{ address: "aws_vpc.main", mode: "managed" }],
      module_calls: {
        app: {
          expressions: { vpc: { references: ["aws_vpc.main.id", "aws_vpc.main"] } },
          module: {
            resources: [
              { address: "aws_db_instance.db", mode: "managed", expressions: { subnet: { references: ["var.vpc"] } } },
              {
                address: "aws_lambda_function.fn",
                mode: "managed",
                expressions: { environment: [{ variables: { references: ["aws_db_instance.db[0].address", "aws_db_instance.db[0]"] } }] },
              },
            ],
          },
        },
      },
    },
  },
};

test("terraform show -json: child modules, references, depends_on and sensitive values", () => {
  const { infra, sources, diff } = ingest([{ path: "state.json", text: JSON.stringify(STATE) }]);
  assert.equal(diff, undefined);
  assert.equal(infra.nodes.length, 3);
  assert.deepEqual(ids(infra.edges), ["module.app.aws_db_instance.db[0]->aws_vpc.main", "module.app.aws_lambda_function.fn->module.app.aws_db_instance.db[0]"]);
  const db = infra.nodes.find((n) => n.id.endsWith("db[0]"))!;
  assert.equal(db.label, "orders");
  assert.equal(db.kind, "aws.rds");
  assert.equal(db.props?.password, "(sensitive)");
  assert.match(sourceBlock(db, sources)!, /"identifier": "orders"/);
});

test("a plan with changes becomes a diff, and a changed secret shows without its value", () => {
  const res = (address: string, actions: string[], before: object | null, after: object | null, extra = {}) => ({
    address,
    mode: "managed",
    type: address.split(".")[0],
    name: address.split(".")[1],
    change: { actions, before, after, ...extra },
  });
  const plan = {
    format_version: "1.2",
    resource_changes: [
      res("aws_vpc.main", ["no-op"], { cidr: "a" }, { cidr: "a" }),
      res(
        "aws_db_instance.db",
        ["update"],
        { password: "old-secret-1", size: 1 },
        { password: "new-secret-2", size: 2 },
        { before_sensitive: { password: true }, after_sensitive: { password: true } },
      ),
      res("aws_sqs_queue.new", ["create"], null, { name: "q" }, { after_unknown: { arn: true } }),
      res("aws_sns_topic.old", ["delete"], { name: "t" }, null),
    ],
  };
  const { diff, infra } = ingest([{ path: "plan.json", text: JSON.stringify(plan) }]);
  assert.equal(infra.nodes.length, 3);
  assert.deepEqual(ids(diff!.base.nodes), ["aws_db_instance.db", "aws_sns_topic.old", "aws_vpc.main"]);
  const db = diff!.target.nodes.find((n) => n.id === "aws_db_instance.db")!;
  assert.equal(db.props?.password, "(sensitive, changed)");
  assert.doesNotMatch(JSON.stringify(diff), /secret-/);
  assert.equal(diff!.target.nodes.find((n) => n.id === "aws_sqs_queue.new")!.props?.arn, "(known after apply)");
});

const CFN = `AWSTemplateFormatVersion: "2010-09-09"
Parameters:
  Stage: { Type: String }
Resources:
  Queue:
    Type: AWS::SQS::Queue
  Table:
    Type: AWS::DynamoDB::Table
  Group:
    Type: AWS::EC2::SecurityGroup
  Fn:
    Type: AWS::Lambda::Function
    DependsOn: Group
    Properties:
      FunctionName: !Sub "api-\${Stage}-\${AWS::Region}"
      Role: !GetAtt [Table, Arn]
      DeadLetter: !Join ["", [!Ref Queue]]
      Environment:
        Variables: { DB_PASSWORD: hunter2hunter2 }
`;

test("CloudFormation YAML: short tags become links, and environment values stay out", () => {
  const { infra, sources } = ingest([{ path: "stack.yaml", text: CFN }]);
  assert.deepEqual(ids(infra.edges), ["Fn->Group", "Fn->Queue", "Fn->Table"]);
  assert.equal(infra.nodes.find((n) => n.id === "Group")!.kind, "aws.security-group");
  assert.doesNotMatch(JSON.stringify(infra), /hunter2/);
  const inline = `${CFN}      Code:\n        ZipFile: |\n          module.exports.handler = async () => {\n          };\n`;
  for (const text of [CFN, inline, inline.replace(/^AWSTemplate.*\n/, "")]) assert.equal(detectFormat("pasted", text), "cloudformation");
  assert.match(
    sourceBlock(
      infra.nodes.find((n) => n.id === "Queue")!,
      sources,
    )!,
    /Queue:\s+Type: AWS::SQS::Queue$/,
  );
});

test("CDK synth: Fn::Sub and GetAtt link, metadata is dropped, stacks keep equal ids apart", () => {
  const text = JSON.stringify({
    Resources: {
      Bucket: { Type: "AWS::S3::Bucket" },
      Fn: { Type: "AWS::Lambda::Function", Properties: { A: { "Fn::Sub": "${Bucket.Arn}/${!Literal}" } } },
      CDKMetadata: { Type: "AWS::CDK::Metadata" },
    },
  });
  const { infra } = ingest([
    { path: "a.template.json", text },
    { path: "b.template.json", text },
    { path: "tree.json", text: '{"version":"tree-0.1"}' },
  ]);
  assert.deepEqual(ids(infra.edges), ["Fn->Bucket", "Fn~2->Bucket~2"]);
  assert.equal(infra.nodes.length, 4);
});

test("terraform and tofu graph: both DOT styles, with links through variables and locals", () => {
  const old = `digraph {
  subgraph "root" {
    "[root] aws_instance.web (expand)" [label = "aws_instance.web", shape = "box"]
    "[root] aws_instance.web (expand)" -> "[root] local.net (expand)"
    "[root] local.net (expand)" -> "[root] module.net.aws_vpc.main (expand)"
    "[root] module.net.aws_vpc.main (expand)" -> "[root] provider[\\"registry.terraform.io/hashicorp/aws\\"]"
    "[root] root" -> "[root] aws_instance.web (expand)"
  }
}`;
  const current = `digraph G {
  rankdir = "RL";
  node [shape = rect, fontname = "sans-serif"];
  "aws_instance.web" [label="aws_instance.web"];
  subgraph "cluster_module.net" {
    "module.net.aws_vpc.main" [label="aws_vpc.main"];
  }
  "aws_instance.web" -> "module.net.aws_vpc.main";
}`;
  for (const text of [old, current]) {
    const { infra } = ingest([{ path: "graph.dot", text }]);
    assert.deepEqual(ids(infra.nodes), ["aws_instance.web", "module.net.aws_vpc.main"]);
    assert.deepEqual(ids(infra.edges), ["aws_instance.web->module.net.aws_vpc.main"]);
  }
});

test("AWS tagging API: nodes by region, named by tag or ARN, with a note that links are missing", () => {
  const ResourceTagMappingList = [
    { ResourceARN: "arn:aws:ec2:eu-west-1:1:security-group/sg-1", Tags: [{ Key: "Name", Value: "web" }] },
    { ResourceARN: "arn:aws:elasticloadbalancing:eu-west-1:1:loadbalancer/app/front/abc123", Tags: [] },
    { ResourceARN: "arn:aws:s3:::assets", Tags: [] },
  ];
  const { infra, warnings } = ingest([{ path: "tags.json", text: JSON.stringify({ ResourceTagMappingList }) }]);
  assert.deepEqual(
    infra.nodes.map((n) => [n.label, n.kind, n.parent]),
    [
      ["web", "aws.security-group", "region:eu-west-1"],
      ["front", "aws.elb", "region:eu-west-1"],
      ["assets", "aws.s3", undefined],
    ],
  );
  assert.match(warnings.join(), /no links/);
});

test("AWS tagging API: an EKS cluster's pods and tagged resources sit in its plate, pods by namespace", () => {
  const ResourceTagMappingList = [
    { ResourceARN: "arn:aws:eks:eu-west-1:1:cluster/main", Tags: [] },
    { ResourceARN: "arn:aws:eks:eu-west-1:1:pod/main/shop/api-7d9f-x2k4q/0b1c2d3e", Tags: [] },
    { ResourceARN: "arn:aws:ec2:eu-west-1:1:instance/i-1", Tags: [{ Key: "eks:cluster-name", Value: "main" }] },
    { ResourceARN: "arn:aws:elasticloadbalancing:eu-west-1:1:targetgroup/k8s-shop-api/abc123", Tags: [] },
  ];
  const { infra } = ingest([{ path: "tags.json", text: JSON.stringify({ ResourceTagMappingList }) }]);
  assert.deepEqual(
    infra.nodes.map((n) => [n.label, n.kind, n.parent]),
    [
      ["main", "aws.eks", "eks:eu-west-1:main"],
      ["api-7d9f-x2k4q", "k8s.pod", "eks:eu-west-1:main/shop"],
      ["i-1", "aws.ec2", "eks:eu-west-1:main"],
      ["k8s-shop-api", "aws.elb", "region:eu-west-1"],
    ],
  );
  assert.deepEqual(
    infra.groups.map((g) => [g.id, g.kind, g.parent]),
    [
      ["region:eu-west-1", "aws.region", undefined],
      ["eks:eu-west-1:main", "k8s", "region:eu-west-1"],
      ["eks:eu-west-1:main/shop", "k8s.namespace", "eks:eu-west-1:main"],
    ],
  );
});

test("a .tofu file replaces the .tf beside it", () => {
  const { infra } = ingest([
    { path: "m/a.tf", text: 'resource "aws_vpc" "old" {}' },
    { path: "m/a.tofu", text: 'resource "aws_vpc" "new" {}' },
  ]);
  assert.deepEqual(ids(infra.nodes), ["aws_vpc.new"]);
});

/** A minimal archive; `crc` and the declared unpacked size are left at zero, as nothing reads them. */
function zipOf(entries: [string, string, boolean?][]): File {
  const local: Buffer[] = [],
    central: Buffer[] = [];
  let offset = 0;
  for (const [path, text, store] of entries) {
    const name = Buffer.from(path),
      data = store ? Buffer.from(text) : deflateRawSync(text);
    const head = Buffer.alloc(30),
      entry = Buffer.alloc(46);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(name.length, 26);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(store ? 0 : 8, 10);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE(offset, 42);
    local.push(head, name, data);
    central.push(entry, name);
    offset += 30 + name.length + data.length;
  }
  const directory = Buffer.concat(central),
    end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return new File([Buffer.concat([...local, directory, end])], "infra.zip");
}

test("a .zip opens like a folder, and unpacking has limits", async () => {
  const zip = zipOf([
    ["vpc.tf", 'resource "aws_vpc" "a" {}'],
    ["app.tf", 'resource "aws_subnet" "b" { vpc_id = aws_vpc.a.id }', true],
    [".terraform/x.tf", 'resource "aws_vpc" "vendored" {}'],
    ["README.md", "hi"],
  ]);
  const files = await readPicked([zip]);
  assert.deepEqual(
    files.map((f) => f.path),
    ["infra/vpc.tf", "infra/app.tf"],
  );
  assert.deepEqual(ids(ingest(files).infra.edges), ["aws_subnet.b->aws_vpc.a"]);
  for (const store of [false, true]) {
    const big = zipOf([
      ["big.tf", "x".repeat(1000), store],
      ["ok.tf", "y", store],
    ]);
    assert.deepEqual(
      (await unzip(big, wanted, { files: 5, bytes: 100, total: 1000 })).map((f) => f.path),
      ["ok.tf"],
    );
    await assert.rejects(unzip(big, wanted, { files: 5, bytes: 2000, total: 500 }), /too large/);
  }
  await assert.rejects(
    unzip(
      zipOf([
        ["a.tf", "a"],
        ["b.tf", "b"],
      ]),
      wanted,
      { files: 1, bytes: 100, total: 1000 },
    ),
    /more than 1/,
  );
  await assert.rejects(readPicked([new File(["not a zip"], "x.zip")]), /not a ZIP/);
});

test("the gallery sample shows every bundled icon of every provider", () => {
  const looks = ingest([{ path: "icons.hcl", text: sample("icons.hcl") }]).infra.nodes.map((n) => lookOf(n.kind));
  const shown = new Set(looks.map((l) => l.icon));
  const external = ["people", "person", "mobile", "browser", "globe", "integration"].map((name) => `external-${name}`);
  assert.deepEqual(
    [...Object.keys(icons), ...external].filter((name) => !shown.has(name)),
    [],
  );
  assert.deepEqual(
    looks.filter((l) => l.category === "edge" && !l.icon?.startsWith("external-")),
    [],
    "no service is drawn as an end user",
  );
});

test("Terraform, CloudFormation and ARN names find their icons", () => {
  for (const [type, icon] of [
    ["aws_acm_certificate", "aws-certificate-manager"],
    ["aws_docdb_cluster", "aws-documentdb"],
    ["aws_ssm_parameter", "aws-systems-manager"],
    ["aws_wafv2_web_acl", "aws-waf"],
    ["aws_elastic_beanstalk_environment", "aws-elastic-beanstalk"],
    ["aws_glue_job", "aws-glue"],
    ["aws_ecs_cluster", "aws-ecs"],
    ["aws_lambda_event_source_mapping", "aws-lambda"],
    ["aws_cloudwatch_event_rule", "aws-eventbridge"],
    ["aws_mq_broker", "aws-mq"],
    ["aws_db_subnet_group", "aws-rds"],
    ["google_cloud_run_v2_service", "google-cloud-run"],
    ["google_cloudfunctions2_function", "google-cloud-functions"],
  ])
    assert.equal(lookOf(terraformKind(type)).icon, icon, type);
  for (const [service, resource, icon] of [
    ["CertificateManager", "Certificate", "aws-certificate-manager"],
    ["DocDB", "DBCluster", "aws-documentdb"],
    ["SSM", "Parameter", "aws-systems-manager"],
    ["Cassandra", "Table", "aws-keyspaces"],
    ["AmazonMQ", "Broker", "aws-mq"],
    ["OpenSearchService", "Domain", "aws-open-search"],
    ["es", "domain", "aws-open-search"],
    ["WAFv2", "WebACL", "aws-waf"],
    ["LakeFormation", "Resource", "aws-lake-formation"],
    ["Lambda", "EventSourceMapping", "aws-lambda"],
    ["states", "stateMachine", "aws-step-functions"],
  ])
    assert.equal(lookOf(awsKind(service, resource)).icon, icon, service);
  for (const [type, badge] of [
    ["aws_security_group", "SG"],
    ["aws_autoscaling_group", "ASG"],
    ["aws_ebs_volume", "EBS"],
    ["google_spanner_instance", "Spanner"],
    ["google_compute_url_map", "LB"],
    ["google_compute_subnetwork", "subnet"],
  ])
    assert.equal(lookOf(terraformKind(type)).badge, badge, type);
});

test("parts of known AWS and Google services get no cut-off badge", () => {
  for (const type of [
    "aws_security_group_rule",
    "aws_route_table_association",
    "aws_autoscaling_policy",
    "aws_ebs_volume_attachment",
    "aws_nat_gateway",
    "aws_internet_gateway",
    "aws_ecr_repository",
    "aws_efs_mount_target",
    "aws_subnet",
    "google_compute_disk",
    "google_compute_instance_group",
    "google_storage_bucket_object",
    "google_compute_subnetwork",
    "google_secret_manager_secret_version",
    "google_service_account_key",
  ]) {
    const kind = terraformKind(type);
    const { badge } = lookOf(kind);
    const name = kind.slice(kind.indexOf(".") + 1);
    assert.ok(!badge || name.length <= 6 || badge !== name.slice(0, 6), `${type}: ${badge}`);
  }
});

test("a cloud's user or client resource is not drawn as an end user", () => {
  for (const type of ["aws_transfer_user", "aws_quicksight_user", "aws_memorydb_user", "aws_ec2_client_vpn_endpoint", "azurerm_api_management_user"])
    assert.notEqual(lookOf(terraformKind(type)).category, "edge", type);
  assert.equal(lookOf("client.mobile").category, "edge");
});

test("the compose sample declares every network its services join", () => {
  const { services, networks } = readYaml(sample("compose.yaml"))[0].value!;
  for (const [name, service] of Object.entries<{ networks?: string[] }>(services))
    for (const network of service.networks ?? []) assert.ok(network in networks, `${name}: ${network}`);
});
