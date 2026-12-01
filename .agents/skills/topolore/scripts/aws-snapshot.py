#!/usr/bin/env python3
"""A Topolore topology of the AWS resources of one region, read live with the AWS CLI (read-only calls).

    aws-snapshot.py --region eu-west-1 [--cluster NAME]... [--match TEXT]... [--clusters-only]
                    [--calls calls.txt] [--noise] [--link] > topology.json

Everything by default: every resource the tagging API lists, grouped by CloudFormation stack, and every EKS
cluster in detail. Narrow it with:
  --cluster NAME    only this EKS cluster in detail (repeat for more)
  --match TEXT      of the other resources, only those whose ARN or tags contain TEXT (repeat: any of them)
  --clusters-only   no other resources at all

In detail, a cluster is: its workloads (pods of one app, counted), node groups, control plane, load balancers, the
EBS volumes of its claims, and the links AWS records: internet -> load balancer -> workload (the AWS Load Balancer
Controller's target-group tags) and workload -> volume. RDS instances sit in their VPC.

AWS does not know which service calls which. Give those in --calls, one per line: `from -> to [protocol]`; the
names are node ids as printed on stderr (workloads, `rds` or the instance's identifier, a bucket's name). Lines
starting with # are skipped.

Left out unless --noise: network interfaces, snapshots, images, launch templates, listeners and their rules, route
tables, network ACLs, security group rules, ECS task definitions, SSM sessions.

Needs: aws CLI v2 with tag:GetResources, eks:ListClusters, eks:DescribeCluster,
elasticloadbalancing:DescribeTargetGroups, rds:DescribeDBInstances, ec2:DescribeInstances. Python 3.9+, no packages.
"""
import argparse, base64, collections, json, re, subprocess, sys, zlib

args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
args.add_argument("--region", required=True)
args.add_argument("--cluster", action="append", default=[])
args.add_argument("--match", action="append", default=[])
args.add_argument("--clusters-only", action="store_true")
args.add_argument("--calls")
args.add_argument("--noise", action="store_true")
args.add_argument("--title")
args.add_argument("--link", action="store_true", help="print a https://kpavlov.github.io/topolore/#infra= link instead of JSON")
opt = args.parse_args()
REGION = opt.region

NOISE = re.compile(
    r"^(ec2:(network-interface|snapshot|image|launch-template|route-table|network-acl|security-group-rule)"
    r"|elasticloadbalancing:listener|ecs:task-definition|ssm:session)"
)
# Topolore kinds that are not simply aws.<service>.
KINDS = [
    (r"^ec2:security-group", "security-group"), (r"^ec2:vpc$", "vpc"), (r"^ec2:subnet", "subnet"),
    (r"^ec2:natgateway", "nat-gateway"), (r"^ec2:internet-gateway", "internet-gateway"), (r"^ec2:volume", "ebs"),
    (r"^rds:cluster", "aurora"), (r"^elasticloadbalancing", "elb"), (r"^apigateway", "api-gateway"),
    (r"^secretsmanager", "secrets-manager"), (r"^(logs|cloudwatch)", "cloudwatch"), (r"^states", "step-functions"),
    (r"^kafka", "msk"), (r"^events", "eventbridge"),
]


def aws(*command):
    return json.loads(subprocess.check_output(["aws", *command, "--region", REGION, "--output", "json"]))


def tag_map(tags):
    return {t["Key"]: t["Value"] for t in tags or []}


resources = aws("resourcegroupstaggingapi", "get-resources")["ResourceTagMappingList"]
tags_of = {r["ResourceARN"]: tag_map(r["Tags"]) for r in resources}
clusters = opt.cluster or aws("eks", "list-clusters")["clusters"]
target_groups = aws("elbv2", "describe-target-groups")["TargetGroups"] if clusters else []
databases = aws("rds", "describe-db-instances")["DBInstances"]

groups = {"aws": {"id": "aws", "label": f"AWS {REGION}", "kind": "aws.region"}}
nodes, edges, drawn = {}, {}, set()  # drawn: ARNs that already have a node


def group(id, **fields):
    groups.setdefault(id, {"id": id, **fields})
    return id


def node(id, **fields):
    nodes[id] = {"id": id, **fields}


def edge(a, b, protocol=None):
    edges[(a, b)] = {"from": a, "to": b, **({"protocol": protocol} if protocol else {})}


def vpc_group(vpc):
    return group(f"vpc:{vpc}", label=f"VPC {tag_map_name(vpc)}", kind="aws.vpc", parent="aws")


def tag_map_name(vpc):
    return next((t.get("Name") for arn, t in tags_of.items() if arn.endswith(f":vpc/{vpc}") and t.get("Name")), vpc)


def wanted(arn, tags):
    text = arn + json.dumps(tags)
    return not opt.match or any(m in text for m in opt.match)


def cluster_detail(name):
    """One EKS cluster: plates for it, its namespaces and node groups; its workloads, load balancers and volumes."""
    eks = aws("eks", "describe-cluster", "--name", name)["cluster"]
    prefix = f"{name}/" if len(clusters) > 1 else ""
    plate = group(f"eks:{name}", label=f"EKS {name}", kind="k8s", parent=vpc_group(eks["resourcesVpcConfig"]["vpcId"]))
    drawn.add(eks["arn"])
    node(f"{prefix}control-plane", label=f"control plane {eks['version']}", kind="aws.eks", parent=plate,
         state="ok" if eks["status"] == "ACTIVE" else "degraded", message=eks["status"])

    # A pod's ARN is pod/<cluster>/<namespace>/<pod>/<uid>. Pods of one app are one node, whichever Deployment they
    # come from: a trailing -on-demand or -spot in the Deployment's name is a capacity, not an app.
    pods = collections.defaultdict(collections.Counter)
    for r in resources:
        m = re.match(rf".*:pod/{re.escape(name)}/([^/]+)/([^/]+)/", r["ResourceARN"])
        if not m:
            continue
        drawn.add(r["ResourceARN"])
        namespace, pod = m.groups()
        stateful = re.search(r"-\d+$", pod)
        app = re.sub(r"(-[a-z0-9]{8,10})?-[a-z0-9]{5}$|-\d+$", "", pod)
        capacity = re.search(r"-(on-demand|spot)$", app)
        pods[(namespace, app[: capacity.start()] if capacity else app)][
            capacity.group(1) if capacity else "stateful" if stateful else ""
        ] += 1
    workloads = {}  # (namespace, app) -> node id
    for (namespace, app), counts in sorted(pods.items()):
        parent = group(f"{plate}/{namespace}", label=namespace, kind="k8s.namespace", parent=plate)
        id = workloads[(namespace, app)] = f"{prefix}{namespace}/{app}" if prefix + app in nodes else prefix + app
        detail = ", ".join(f"{n} {c}" if c not in ("", "stateful") else str(n) for c, n in counts.items())
        node(id, label=f"{app} ×{sum(counts.values())}", parent=parent, message=f"pods: {detail}",
             kind="k8s.statefulset" if "stateful" in counts else "k8s.deployment")

    def workload(namespace, text):
        """The workload of a namespace whose name a Service or claim name contains, longest name first."""
        found = [app for (ns, app) in workloads if ns == namespace and app in text]
        return workloads[(namespace, max(found, key=len))] if found else None

    by_group = collections.defaultdict(list)
    for reservation in aws("ec2", "describe-instances", "--filters", f"Name=tag:eks:cluster-name,Values={name}",
                           "Name=instance-state-name,Values=running")["Reservations"]:
        for i in reservation["Instances"]:
            drawn.add(f"arn:aws:ec2:{REGION}:{reservation['OwnerId']}:instance/{i['InstanceId']}")
            by_group[tag_map(i.get("Tags")).get("eks:nodegroup-name", "self-managed")].append(i)
    for group_name, members in sorted(by_group.items()):
        types = "/".join(sorted({i["InstanceType"] for i in members}))
        zones = ",".join(sorted({i["Placement"]["AvailabilityZone"] for i in members}))
        spot = any(i.get("InstanceLifecycle") == "spot" for i in members)
        node(f"{prefix}ng:{group_name}", label=f"{group_name} ×{len(members)}", kind="aws.ec2",
             parent=group(f"{plate}/nodes", label="node groups", kind="aws.autoscaling-group", parent=plate),
             message=f"{types} · {zones} · {'spot' if spot else 'on-demand'}")

    # The controller tags a target group with the Service it routes to: <namespace>/<service>:<port>.
    for tg in target_groups:
        tags = tags_of.get(tg["TargetGroupArn"], {})
        if tags.get("elbv2.k8s.aws/cluster") != name:
            continue
        drawn.add(tg["TargetGroupArn"])
        for arn in tg["LoadBalancerArns"][:1]:
            balancer = arn.split("/")[-2]
            drawn.add(arn)
            node(balancer, kind="aws.elb", parent=vpc_group(tg["VpcId"]))
            node("internet", kind="internet")
            edge("internet", balancer, "https")
            namespace, _, service = tags.get("ingress.k8s.aws/resource", tags.get("service.k8s.aws/resource", "")).partition("/")
            if workload(namespace, service):
                edge(balancer, workload(namespace, service), tg.get("Protocol", "http").lower())

    # The EBS CSI driver tags a volume with its claim; a StatefulSet's claim is named <template>-<pod>.
    for r in resources:
        tags = tag_map(r["Tags"])
        if tags.get("KubernetesCluster") != name or "kubernetes.io/created-for/pvc/name" not in tags:
            continue
        drawn.add(r["ResourceARN"])  # A volume no pod uses any more is left out.
        claim = tags["kubernetes.io/created-for/pvc/name"]
        owner = workload(tags.get("kubernetes.io/created-for/pvc/namespace"), claim)
        if owner:
            node(prefix + claim, label=claim, kind="aws.ebs", parent=plate)
            edge(owner, prefix + claim, "ebs")
    return eks["resourcesVpcConfig"]["vpcId"]


cluster_vpcs = {cluster_detail(name) for name in clusters}

for db in databases:
    in_cluster_vpc = db["DBSubnetGroup"]["VpcId"] in cluster_vpcs
    if not in_cluster_vpc and (opt.clusters_only or not wanted(db["DBInstanceArn"], tags_of.get(db["DBInstanceArn"], {}))):
        continue
    drawn.add(db["DBInstanceArn"])
    node("rds" if len(databases) == 1 else db["DBInstanceIdentifier"], label=f"RDS {db['Engine']} {db['EngineVersion']}",
         kind="aws.rds", parent=vpc_group(db["DBSubnetGroup"]["VpcId"]),
         state="ok" if db["DBInstanceStatus"] == "available" else "degraded",
         message=f"{db['DBInstanceClass']} · {db['AvailabilityZone']} · {'multi' if db['MultiAZ'] else 'single'}-AZ")

# Everything else the tagging API lists: one node each, on the plate of its CloudFormation stack or EKS cluster.
left_out = collections.Counter()
for r in [] if opt.clusters_only else resources:
    arn, tags = r["ResourceARN"], tag_map(r["Tags"])
    _, _, service, _, _, resource = arn.split(":", 5)
    kind_of = f"{service}:{'' if service == 's3' else re.split('[/:]', resource)[0]}"
    if arn in drawn or re.match(r"eks:(pod|cluster)", kind_of) or not wanted(arn, tags):
        continue
    if NOISE.match(kind_of) and not opt.noise:
        left_out[kind_of] += 1
        continue
    parts = [p for p in re.split("[/:]", resource) if p]
    owner = next((tags[k] for k in ("eks:cluster-name", "aws:eks:cluster-name", "elbv2.k8s.aws/cluster", "KubernetesCluster") if k in tags), None)
    stack = tags.get("aws:cloudformation:stack-name")
    parent = (f"eks:{owner}" if f"eks:{owner}" in groups else
              group(f"stack:{stack}", label=stack, kind="aws", parent="aws") if stack else "aws")
    label = tags.get("Name") or (parts[-2] if service == "elasticloadbalancing" and len(parts) > 1 else parts[-1])
    id = label if label not in nodes else arn
    node(id, label=label, parent=parent, props={"arn": arn},
         kind="aws." + next((k for pattern, k in KINDS if re.match(pattern, kind_of)), service))

for line in open(opt.calls) if opt.calls else []:
    m = re.match(r"\s*([^#\s]\S*)\s*->\s*(\S+)\s*(\S+)?", line)
    if not m:
        continue
    a, b, protocol = m.groups()
    for name in (a, b):  # A bucket a filter left out still gets its node when a call names it.
        if name not in nodes and f"arn:aws:s3:::{name}" in tags_of:
            node(name, kind="aws.s3", parent="aws")
    if a in nodes and b in nodes:
        edge(a, b, protocol)
    else:
        print(f"--calls: skipped `{line.strip()}`: {a if a not in nodes else b} is not a node", file=sys.stderr)

used = {n.get("parent") for n in nodes.values()}
while True:  # Plates that hold nothing are dropped, innermost first.
    empty = [id for id, g in groups.items() if id not in used and not any(o.get("parent") == id for o in groups.values())]
    if not empty:
        break
    for id in empty:
        del groups[id]
topology = {"title": opt.title or f"AWS {REGION}", "groups": list(groups.values()), "nodes": list(nodes.values()), "edges": list(edges.values())}
print(f"{len(nodes)} nodes, {len(edges)} links.", file=sys.stderr)
if left_out:
    print("Left out (--noise keeps them): " + ", ".join(f"{n} {k}" for k, n in left_out.most_common()), file=sys.stderr)
print("Node ids for --calls: " + " ".join(sorted(n for n in nodes if not n.startswith("arn:"))), file=sys.stderr)
if opt.link:
    raw = json.dumps(topology, separators=(",", ":")).encode()
    print("https://kpavlov.github.io/topolore/#infra=" + base64.urlsafe_b64encode(zlib.compress(raw, 9)[2:-4]).decode().rstrip("="))
else:
    json.dump(topology, sys.stdout, indent=1)
