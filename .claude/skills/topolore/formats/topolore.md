# Topolore JSON and HCL

The native model. Write it whenever no import format fits: a description, an architecture you reason about, an inventory.

## JSON

```json
{
  "title": "Shop",
  "links": [{ "label": "Postmortem", "url": "https://example.com/pm" }],
  "groups": [
    { "id": "aws", "label": "AWS", "kind": "aws" },
    { "id": "vpc", "label": "prod VPC", "kind": "aws.vpc", "parent": "aws" }
  ],
  "nodes": [
    { "id": "users", "kind": "customers" },
    { "id": "api", "kind": "aws.lambda", "parent": "vpc" },
    { "id": "db", "kind": "aws.rds", "parent": "vpc", "state": "degraded", "message": "Replica lag" }
  ],
  "edges": [
    { "from": "users", "to": "api", "rps": 1200 },
    { "from": "api", "to": "db", "protocol": "postgres", "rps": 300, "latencyMs": 12 }
  ]
}
```

## HCL

Same model; blocks nest the way groups do, `calls` adds edges.

```hcl
title = "Shop"
group "gcp" { kind = "gcp"
  node "api" { kind = "gcp.run"  calls = ["db"] }
  node "db"  { kind = "gcp.sql" }
}
edge "api" "db" { protocol = "postgres"  rps = 300 }
```

## Fields

- **Groups** become stacked plates: `id`, `label`, `kind`, `parent`.
- **Nodes:** `id`, `label` (defaults to id), `kind`, `parent` (a group id), `state`, `message`, `metrics`.
- **Edges:** `from`, `to`, `protocol`, `rps` (pipe colour by traffic), `latencyMs` or `speed` (`slow`/`medium`/`fast`,
  flow speed), `state`, `undirected: true` (no arrow). The id is `from->to` unless given.
- `links`: absolute http(s) URLs shown beside the title.
- **Node states:** `ok`, `degraded`, `down`, `fire`, `unknown`. **Edge states:** `ok`, `slow`, `broken`, `idle`.

## Kinds

`provider.service`; the kind picks icon, shape and colour.

- Clouds: `aws.rds`, `aws.s3`, `aws.lambda`, `aws.sqs`, `aws.elb`, `gcp.run`, `gcp.sql`, `gcp.pubsub`, `azure.cosmos`,
  `azure.aks`, `cloudflare.cdn`, `cloudflare.workers`.
- Kubernetes: `k8s.deployment`, `k8s.statefulset`, `k8s.service`, `k8s.ingress`, `k8s.secret`, `k8s.pvc`, `helm.release`.
- Generic and SaaS: `db.postgresql`, `db.redis`, `kafka`, `saas.stripe`, `saas.twilio`, `github`.
- Outside actors: `internet`, `user`, `customers`, `client.mobile`, `browser`, `partner`.
- An unknown service keeps its provider's logo with a short badge. `?sample=icons` lists every icon with a kind.

**Group kinds** colour the plate: a provider (`aws`, `gcp`, `azure`, `k8s`, `cloudflare`) or `aws.account`,
`aws.region`, `aws.availability-zone`, `aws.vpc`, `aws.subnet`, `aws.public-subnet`, `aws.private-subnet`,
`aws.security-group`, `aws.autoscaling-group`, `k8s.namespace`.
