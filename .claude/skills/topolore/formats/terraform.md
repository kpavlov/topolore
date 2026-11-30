# Terraform and OpenTofu

Four inputs, from least to most complete:

| Input                  | Produce with                      | Nodes / links                                                            |
| ---------------------- | --------------------------------- | ------------------------------------------------------------------------ |
| `.tf` / `.tofu` files  | the source                        | each `resource`; references in attributes, nested blocks and `${…}`      |
| `.tf.json`             | the source                        | same as `.tf`                                                            |
| `terraform graph` DOT  | `terraform graph > graph.dot`     | resources; dependencies, also through variables, locals and modules      |
| `terraform show -json` | `terraform show -json [planfile]` | resources with values; references across modules; a plan shows as a diff |

- References link only within the files loaded together: send a directory as a [bundle](links.md); to link across
  modules, use `show -json`.
- `module`, `provider` and `locals` wrappers are looked through. `group = "<id>"` on a resource places it on a plate
  declared with a Topolore `group` block in the same files.
- `terraform plan -json` (the log) is rejected: use `terraform show -json <planfile>`.
- Sensitive values are masked; still review before building a link.
- The resource type picks the kind (`aws_db_instance` → `aws.rds`, `google_cloud_run_service` → `gcp.run`,
  `azurerm_kubernetes_cluster` → `azure.aks`, `kubernetes_deployment` → `k8s.deployment`); unknown types keep their
  provider's logo.
