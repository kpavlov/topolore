# AWS: an inventory, or a full snapshot

Two ways to show a running AWS environment. The tagging API export is one command and loads as it is, but has no
links. The snapshot script reads more and writes a Topolore topology that has them.

## Tagging API export

The output of `aws resourcegroupstaggingapi get-resources` (JSON with `ResourceTagMappingList`).

- Each ARN becomes a node, kind from its service and resource type; resources are grouped by region (`aws.region`).
- An EKS cluster gets a plate inside its region. It holds the cluster, its node groups and pods (EKS ARNs name the
  cluster; pods sit in a plate per namespace) and every resource tagged `eks:cluster-name`, `aws:eks:cluster-name`,
  `elbv2.k8s.aws/cluster` or `KubernetesCluster`: instances, volumes, load balancers.
- A node is labelled by its `Name` tag, else the name in its ARN.
- It records no links: add them with edge updates or wrap it in a [bundle](links.md) with a Topolore file that has edges.
- Run it per region and merge the lists, or pass several files as a bundle.
- It lists the whole account, often hundreds of resources, and every tag travels in an `#infra=` link. Before
  building a link, keep the resources that matter (one cluster, one application) and the tags above plus `Name`:

  ```sh
  aws resourcegroupstaggingapi get-resources --region eu-west-1 | jq --arg c my-cluster '
    .ResourceTagMappingList |= (map(select(tostring | contains($c)))
      | map(.Tags |= map(select(.Key | IN("Name", "eks:cluster-name", "aws:eks:cluster-name",
                                          "elbv2.k8s.aws/cluster", "KubernetesCluster")))))'
  ```

## A full snapshot, with links

`scripts/aws-snapshot.py` (beside this skill; Python 3 and the AWS CLI, read-only calls) writes
[Topolore JSON](topolore.md) for one EKS cluster and what surrounds it:

```sh
python3 scripts/aws-snapshot.py --region eu-west-1 --cluster main --calls calls.txt > topology.json   # or --link
```

- **Nodes:** each workload once, with its pod count (`api ×3`, on-demand and spot Deployments of one app together),
  node groups with instance types and zones, the control plane (`degraded` while it updates), load balancers, the RDS
  instances of the cluster's VPC, the EBS volumes of its claims.
- **Links AWS records:** internet → load balancer → workload (the AWS Load Balancer Controller's target-group tags),
  workload → volume.
- **Links AWS does not record:** which service calls which, and which database or bucket it uses. Read them from the
  repository (environment variables, Helm values, IaC) and pass them in `--calls`, one `from -> to [protocol]` per
  line. Names are the workload names the script prints on stderr, `rds`, or an S3 bucket's name:

  ```text
  # configured calls, not observed traffic
  web -> api http
  api -> rds postgres
  api -> my-uploads-bucket s3
  ```

  Say in your answer that these links are configured calls, not measured traffic.

- No cluster, or something the script does not read (Lambda, SQS, ECS)? Write the [Topolore JSON](topolore.md)
  yourself from `aws ... describe-*` output the same way: one node per thing that runs or stores, groups for region,
  VPC and cluster, and an edge only where you have read the link from AWS or from configuration.
- Run it again for a fresh picture. During a rollout the counts move: a node group shows its old and new nodes.
