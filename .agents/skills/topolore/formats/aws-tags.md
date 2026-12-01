# AWS resource inventory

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
