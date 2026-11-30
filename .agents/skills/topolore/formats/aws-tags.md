# AWS resource inventory

The output of `aws resourcegroupstaggingapi get-resources` (JSON with `ResourceTagMappingList`).

- Each ARN becomes a node, kind from its service and resource type; resources are grouped by region (`aws.region`).
- It records no links: add them with edge updates or wrap it in a [bundle](links.md) with a Topolore file that has edges.
- Run it per region and merge the lists, or pass several files as a bundle.
