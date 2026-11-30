/** Terraform resource types to kinds. */
const TERRAFORM: [RegExp, string][] = [
  [/^aws_db_instance$/, "aws.rds"],
  [/^aws_rds_cluster/, "aws.aurora"],
  [/^aws_lambda_function$/, "aws.lambda"],
  [/^aws_s3_bucket$/, "aws.s3"],
  [/^aws_instance$/, "aws.ec2"],
  [/^aws_(a|e)?lb$/, "aws.elb"],
  [/^aws_sqs_queue$/, "aws.sqs"],
  [/^aws_sns_topic$/, "aws.sns"],
  [/^aws_dynamodb_table$/, "aws.dynamodb"],
  [/^aws_eks_cluster$/, "aws.eks"],
  [/^aws_ecs_service$/, "aws.ecs"],
  [/^aws_elasticache_/, "aws.elasticache"],
  [/^aws_api_?gateway/, "aws.api-gateway"],
  [/^aws_cloudfront_distribution$/, "aws.cloudfront"],
  [/^aws_iam_role$/, "aws.iam"],
  [/^aws_kms_key$/, "aws.kms"],
  [/^aws_secretsmanager_secret$/, "aws.secrets-manager"],
  [/^aws_route53_/, "aws.route53"],
  [/^aws_cloudwatch_event_/, "aws.eventbridge"],
  [/^aws_cloudwatch_/, "aws.cloudwatch"],
  [/^aws_msk_/, "aws.msk"],
  [/^aws_kinesis_/, "aws.kinesis"],
  [/^aws_cognito_/, "aws.cognito"],
  [/^aws_sfn_/, "aws.step-functions"],
  [/^google_cloud_?run/, "gcp.run"],
  [/^google_sql_/, "gcp.sql"],
  [/^google_container_cluster$/, "gcp.gke"],
  [/^google_pubsub_/, "gcp.pubsub"],
  [/^google_storage_(?!transfer)/, "gcp.gcs"],
  [/^google_bigquery_/, "gcp.bigquery"],
  [/^google_cloudfunctions/, "gcp.functions"],
  [/^google_redis_/, "gcp.memorystore"],
  [/^google_compute_instance$/, "gcp.vm"],
  [/^google_container_node_pool$/, "gcp.gke"],
  [/^google_spanner_/, "gcp.spanner"],
  [/^google_firestore_/, "gcp.firestore"],
  [/^google_bigtable_/, "gcp.bigtable"],
  [/^google_vertex_ai_/, "gcp.vertex"],
  [/^google_compute_network$/, "gcp.vpc"],
  [/^google_compute_subnetwork$/, "gcp.subnet"],
  [/^google_compute_firewall$/, "gcp.firewall"],
  [/^google_compute_(global_|region_)?(forwarding_rule|backend_service|url_map|target_https?_proxy)$/, "gcp.lb"],
  [/^google_dns_/, "gcp.dns"],
  [/^google_kms_/, "gcp.kms"],
  [/^google_secret_manager_/, "gcp.secret-manager"],
  [/^google_(project_iam_|service_account)/, "gcp.iam"],
  [/^google_artifact_registry_/, "gcp.artifact-registry"],
  [/^azurerm_kubernetes_cluster$/, "azure.aks"],
  [/^azurerm_cosmosdb_/, "azure.cosmos"],
  [/^azurerm_storage_/, "azure.storage"],
  [/^azurerm_.*function_app$/, "azure.functions"],
  [/^azurerm_postgresql_/, "azure.postgres"],
  [/^azurerm_servicebus_/, "azure.servicebus"],
  [/^azurerm_.*(web_app|app_service)/, "azure.app-service"],
  [/^azurerm_.*virtual_machine$/, "azure.vm"],
  [/^azurerm_key_vault/, "azure.keyvault"],
  [/^kubernetes_(deployment|stateful_set|daemon_set|service|ingress|cron_job|job|config_map|secret|namespace)(_v\d)?$/, "k8s.$1"],
  [/^helm_release$/, "helm.release"],
];

/** Maps a Terraform resource type to a kind; unknown types keep their provider. */
export function terraformKind(type: string): string {
  for (const [re, kind] of TERRAFORM) {
    const match = re.exec(type);
    if (match) return kind.replace("$1", (match[1] ?? "").replace(/_/g, ""));
  }
  const [provider, ...rest] = type.split("_");
  const prefix = { google: "gcp", azurerm: "azure", kubernetes: "k8s" }[provider] ?? provider;
  return `${prefix}.${rest.join("-")}`;
}
