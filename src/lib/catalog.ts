import icons from "./icons.json" with { type: "json" };
import { PLATFORMS } from "./platforms.ts";

export type Shape = "box" | "cylinder" | "hex" | "sphere" | "slab" | "queue";
export type Category = "compute" | "data" | "storage" | "network" | "messaging" | "security" | "external" | "edge";

export interface Look {
  icon?: string;
  badge?: string;
  shape: Shape;
  category: Category;
  provider: string;
  /** The platform's official colour for the category, when it has one. */
  color?: string;
}

const ICONS = icons as Record<string, { body: string; width: number; height: number }>;

const EXTERNAL_ICONS: Record<string, string> = {
  people: '<circle cx="12" cy="8" r="3"/><path d="M5 19v-1a7 7 0 0 1 14 0v1M4 10a2.5 2.5 0 0 0 0 5M20 10a2.5 2.5 0 0 1 0 5"/>',
  person: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/>',
  mobile: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 5h4M11 19h2"/>',
  browser: '<rect x="2" y="4" width="20" height="15" rx="2"/><path d="M2 8h20M5 6h.01M8 6h.01M9 22h6M12 19v3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9z"/>',
  integration: '<path d="M9 8 7 6a3 3 0 0 0-4 4l4 4a3 3 0 0 0 4 0l1-1M15 16l2 2a3 3 0 0 0 4-4l-4-4a3 3 0 0 0-4 0l-1 1M8 16l8-8"/>',
};

const EXTERNAL_KIND: Record<string, string> = {
  user: "person",
  person: "person",
  users: "people",
  people: "people",
  customer: "people",
  customers: "people",
  shopper: "people",
  shoppers: "people",
  mobile: "mobile",
  phone: "mobile",
  device: "mobile",
  browser: "browser",
  client: "browser",
  internet: "globe",
  external: "globe",
  partner: "integration",
  partners: "integration",
  integration: "integration",
  "api-client": "integration",
};

/** Services by what they are: decides the 3D shape and the tint. */
const CATEGORY: [RegExp, Category, Shape][] = [
  [
    /rds|aurora|sql|postgres|mysql|mongo|cosmos|dynamo|documentdb|keyspaces|neptune|redshift|bigquery|spanner|firestore|cassandra|clickhouse|snowflake|timestream|bigtable|elasticsearch|open-search|database|db$/,
    "data",
    "cylinder",
  ],
  [/s3|gcs|storage|glacier|blob|bucket|backup|efs|ebs|pvc|volume/, "storage", "slab"],
  [/redis|elasticache|elastic-cache|memcache|memorystore|cache/, "data", "cylinder"],
  [/sqs|sns|kafka|msk|pubsub|eventbridge|kinesis|rabbit|nats|mq|servicebus|eventhub|queue|topic|step-functions/, "messaging", "queue"],
  [
    /elb|alb|nlb|lb$|load-?balancer|ingress|gateway|api-gateway|cloudfront|cdn|route53|dns|front-?door|waf|shield|nginx|traefik|envoy|istio|cloudflare|vpc-endpoint|^vpc$|subnet|nat-gateway|internet-gateway|route-table/,
    "network",
    "hex",
  ],
  [/iam|kms|secret|vault|cognito|certificate|identity|zitadel|auth0|okta|security-group|firewall/, "security", "slab"],
  [/internet|user|client|browser|mobile$/, "edge", "sphere"],
];

/** The shape of a class, for services a platform classes itself. */
const SHAPE: Record<Category, Shape> = {
  compute: "box",
  data: "cylinder",
  storage: "slab",
  network: "hex",
  messaging: "queue",
  security: "slab",
  external: "box",
  edge: "sphere",
};

/** Short service names for providers whose catalogue has only a brand logo. */
const BADGE: Record<string, string> = {
  deployment: "deploy",
  statefulset: "sts",
  daemonset: "ds",
  service: "svc",
  ingress: "ing",
  pod: "pod",
  job: "job",
  cronjob: "cron",
  configmap: "cm",
  secret: "secret",
  pvc: "pvc",
  hpa: "hpa",
  namespace: "ns",
  node: "node",
  gke: "GKE",
  sql: "SQL",
  cloudsql: "SQL",
  pubsub: "Pub/Sub",
  gcs: "GCS",
  bigquery: "BQ",
  spanner: "Spanner",
  memorystore: "Redis",
  firestore: "Fire",
  vertex: "Vertex",
  lb: "LB",
  "load-balancer": "LB",
  cdn: "CDN",
  aks: "AKS",
  cosmos: "Cosmos",
  storage: "Blob",
  functions: "Func",
  "app-service": "App",
  servicebus: "Bus",
  eventhub: "Events",
  postgres: "PG",
  "front-door": "Door",
  keyvault: "Vault",
  apim: "APIM",
  vm: "VM",
  "security-group": "SG",
  "autoscaling-group": "ASG",
  subnet: "subnet",
  "nat-gateway": "NAT",
  "internet-gateway": "IGW",
  "route-table": "routes",
  ebs: "EBS",
  efs: "EFS",
  ecr: "ECR",
  vpc: "VPC",
  firewall: "FW",
  dns: "DNS",
  kms: "KMS",
  iam: "IAM",
  "secret-manager": "Secret",
  "artifact-registry": "AR",
  bigtable: "BT",
  route: "route",
  autoscaling: "ASG",
  compute: "GCE",
};

const PROVIDER_LOGO: Record<string, string> = {
  aws: "aws",
  gcp: "google-cloud",
  azure: "azure-icon",
  k8s: "kubernetes",
  kubernetes: "kubernetes",
  cloudflare: "cloudflare-icon",
  vercel: "vercel-icon",
  netlify: "netlify-icon",
  do: "digital-ocean-icon",
  oracle: "oracle",
  fly: "fly-icon",
  heroku: "heroku-icon",
};

/** `aws.rds`, `gcp.sql`, `k8s.deployment`, `db.postgresql`, `saas.stripe`, `internet` … */
export function lookOf(kind: string): Look {
  const [provider, ...rest] = kind.toLowerCase().split(".");
  const service = rest.join(".") || provider;
  const cloud = provider === "aws" || provider === "gcp" || provider === "azure";
  const external = (!rest.length || ["client", "external", "user", "customer", "device"].includes(provider)) && EXTERNAL_KIND[service];
  if (external)
    return {
      shape: /^(customers?|shoppers?)$/.test(service) || external === "mobile" ? "slab" : "sphere",
      category: "edge",
      provider,
      icon: `external-${external}`,
    };
  const platform = PLATFORMS[provider];
  // The platform's own taxonomy first; a part of a service is classed like the service (`cloudwatch-alarm` like `cloudwatch`).
  const classed = platform?.classes && longest(service, (name) => platform.classes?.[name]);
  // A cloud's `user` or `client` resource is not an end user.
  const [, category, shape] = classed
    ? [, classed, SHAPE[classed]]
    : (CATEGORY.find(([re, kind]) => !(cloud && kind === "edge") && re.test(service)) ?? (provider === "saas" ? [, "external", "box"] : [, "compute", "box"]));
  const look: Look = { shape, category, provider, color: platform?.colors[category] };

  const own = [`${provider}-${service}`, `${provider}-${service}-icon`, service, `${service}-icon`, service.replace(/sql$/, "") + "sql"].find(
    (name) => ICONS[name],
  );
  if (provider === "aws") look.icon = awsIcon(service) ?? "aws";
  else if (provider === "gcp") look.icon = ICONS[`google-cloud-${service}`] ? `google-cloud-${service}` : "google-cloud";
  else if (provider === "helm") look.icon = "helm";
  else if (own && provider !== "k8s") look.icon = own;
  else look.icon = PROVIDER_LOGO[provider];
  // `ebs-volume` is badged like `ebs`, and `security-group-rule` like `security-group`.
  const badge = provider === "aws" || provider === "gcp" ? longest(service, (name) => BADGE[name]) : BADGE[service];
  if (look.icon === PROVIDER_LOGO[provider] || look.icon === "aws") look.badge = badge ?? (service === provider ? undefined : service.slice(0, 6));
  if (!look.icon && shape !== "sphere") look.badge = service.slice(0, 6);
  return look;
}

/** What `find` knows about the longest leading words of a name: a part of a service looks like the service. */
function longest<T>(service: string, find: (name: string) => T | undefined): T | undefined {
  const words = service.split("-");
  for (let n = words.length; n > 0; n--) {
    const found = find(words.slice(0, n).join("-"));
    if (found) return found;
  }
}

const awsIcon = (service: string) => longest(service, (name) => (ICONS[`aws-${name}`] ? `aws-${name}` : ALIASES[name]));

/** Where Terraform, CloudFormation and ARNs name a service differently from its icon. */
const ALIASES: Record<string, string> = {
  acm: "aws-certificate-manager",
  certificatemanager: "aws-certificate-manager",
  docdb: "aws-documentdb",
  es: "aws-open-search",
  elasticsearch: "aws-open-search",
  opensearchservice: "aws-open-search",
  ssm: "aws-systems-manager",
  wafv2: "aws-waf",
  wafregional: "aws-waf",
  appmesh: "aws-app-mesh",
  lakeformation: "aws-lake-formation",
  timestreamwrite: "aws-timestream",
  cassandra: "aws-keyspaces",
  amazonmq: "aws-mq",
  elasticbeanstalk: "aws-elastic-beanstalk",
  codestarconnections: "aws-codestar",
  sesv2: "aws-ses",
  sfn: "aws-step-functions",
  states: "aws-step-functions",
  secretsmanager: "aws-secrets-manager",
  events: "aws-eventbridge",
  elasticloadbalancing: "aws-elb",
  elasticloadbalancingv2: "aws-elb",
  apigatewayv2: "aws-api-gateway",
  kafka: "aws-msk",
  db: "aws-rds",
  alb: "aws-elb",
  nlb: "aws-elb",
  lb: "aws-elb",
  elasticache: "aws-elasticache",
  redis: "aws-elasticache",
  "api-gateway": "aws-api-gateway",
  apigateway: "aws-api-gateway",
  secrets: "aws-secrets-manager",
  opensearch: "aws-open-search",
  logs: "aws-cloudwatch",
  stepfunctions: "aws-step-functions",
};

export function iconSvg(name: string): string | undefined {
  const external = EXTERNAL_ICONS[name.replace(/^external-/, "")];
  if (name.startsWith("external-") && external)
    return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${external}</svg>`;
  const icon = ICONS[name];
  return icon && `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 ${icon.width} ${icon.height}">${icon.body}</svg>`;
}

export function iconDataUrl(name: string | undefined): string | undefined {
  const svg = name && iconSvg(name);
  return svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : undefined;
}
