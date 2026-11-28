# Every icon the viewer bundles, by provider, and the common types that wear a text badge instead.
title = "All provider icons"

group "aws" { label = "AWS"  kind = "aws"
  node "aws-other" { kind = "aws"  label = "any other AWS service" }
  group "aws-compute" { label = "AWS · compute and containers"
    node "aws-ec2" { kind = "aws.ec2"  label = "ec2" }
    node "aws-lambda" { kind = "aws.lambda"  label = "lambda" }
    node "aws-ecs" { kind = "aws.ecs"  label = "ecs" }
    node "aws-eks" { kind = "aws.eks"  label = "eks" }
    node "aws-fargate" { kind = "aws.fargate"  label = "fargate" }
    node "aws-batch" { kind = "aws.batch"  label = "batch" }
    node "aws-elastic-beanstalk" { kind = "aws.elastic-beanstalk"  label = "elastic-beanstalk" }
    node "aws-lightsail" { kind = "aws.lightsail"  label = "lightsail" }
    node "aws-amplify" { kind = "aws.amplify"  label = "amplify" }
    node "aws-mobilehub" { kind = "aws.mobilehub"  label = "mobilehub" }
    node "aws-autoscaling-group" { kind = "aws.autoscaling-group"  label = "autoscaling-group" }
    node "aws-ecr" { kind = "aws.ecr"  label = "ecr" }
  }
  group "aws-data" { label = "AWS · storage and databases"
    node "aws-s3" { kind = "aws.s3"  label = "s3" }
    node "aws-glacier" { kind = "aws.glacier"  label = "glacier" }
    node "aws-backup" { kind = "aws.backup"  label = "backup" }
    node "aws-ebs" { kind = "aws.ebs"  label = "ebs" }
    node "aws-efs" { kind = "aws.efs"  label = "efs" }
    node "aws-rds" { kind = "aws.rds"  label = "rds" }
    node "aws-aurora" { kind = "aws.aurora"  label = "aurora" }
    node "aws-dynamodb" { kind = "aws.dynamodb"  label = "dynamodb" }
    node "aws-documentdb" { kind = "aws.documentdb"  label = "documentdb" }
    node "aws-keyspaces" { kind = "aws.keyspaces"  label = "keyspaces" }
    node "aws-neptune" { kind = "aws.neptune"  label = "neptune" }
    node "aws-redshift" { kind = "aws.redshift"  label = "redshift" }
    node "aws-timestream" { kind = "aws.timestream"  label = "timestream" }
    node "aws-elasticache" { kind = "aws.elasticache"  label = "elasticache" }
    node "aws-elastic-cache" { kind = "aws.elastic-cache"  label = "ElastiCache (alternate icon)" }
  }
  group "aws-analytics" { label = "AWS · analytics and AI"
    node "aws-athena" { kind = "aws.athena"  label = "athena" }
    node "aws-glue" { kind = "aws.glue"  label = "glue" }
    node "aws-lake-formation" { kind = "aws.lake-formation"  label = "lake-formation" }
    node "aws-quicksight" { kind = "aws.quicksight"  label = "quicksight" }
    node "aws-cloudsearch" { kind = "aws.cloudsearch"  label = "cloudsearch" }
    node "aws-open-search" { kind = "aws.open-search"  label = "open-search" }
    node "aws-bedrock" { kind = "aws.bedrock"  label = "bedrock" }
    node "aws-bedrock-mono" { kind = "aws.bedrock-mono"  label = "Bedrock (mono icon)" }
  }
  group "aws-network" { label = "AWS · networking and delivery"
    node "aws-vpc" { kind = "aws.vpc"  label = "vpc" }
    node "aws-subnet" { kind = "aws.subnet"  label = "subnet" }
    node "aws-security-group" { kind = "aws.security-group"  label = "security-group" }
    node "aws-nat-gateway" { kind = "aws.nat-gateway"  label = "nat-gateway" }
    node "aws-internet-gateway" { kind = "aws.internet-gateway"  label = "internet-gateway" }
    node "aws-route-table" { kind = "aws.route-table"  label = "route-table" }
    node "aws-elb" { kind = "aws.elb"  label = "elb" }
    node "aws-api-gateway" { kind = "aws.api-gateway"  label = "api-gateway" }
    node "aws-appsync" { kind = "aws.appsync"  label = "appsync" }
    node "aws-app-mesh" { kind = "aws.app-mesh"  label = "app-mesh" }
    node "aws-cloudfront" { kind = "aws.cloudfront"  label = "cloudfront" }
    node "aws-route53" { kind = "aws.route53"  label = "route53" }
    node "aws-waf" { kind = "aws.waf"  label = "waf" }
    node "aws-shield" { kind = "aws.shield"  label = "shield" }
  }
  group "aws-messaging" { label = "AWS · messaging and integration"
    node "aws-sqs" { kind = "aws.sqs"  label = "sqs" }
    node "aws-sns" { kind = "aws.sns"  label = "sns" }
    node "aws-ses" { kind = "aws.ses"  label = "ses" }
    node "aws-eventbridge" { kind = "aws.eventbridge"  label = "eventbridge" }
    node "aws-step-functions" { kind = "aws.step-functions"  label = "step-functions" }
    node "aws-kinesis" { kind = "aws.kinesis"  label = "kinesis" }
    node "aws-msk" { kind = "aws.msk"  label = "msk" }
    node "aws-mq" { kind = "aws.mq"  label = "mq" }
    node "aws-appflow" { kind = "aws.appflow"  label = "appflow" }
  }
  group "aws-security" { label = "AWS · security and identity"
    node "aws-iam" { kind = "aws.iam"  label = "iam" }
    node "aws-cognito" { kind = "aws.cognito"  label = "cognito" }
    node "aws-kms" { kind = "aws.kms"  label = "kms" }
    node "aws-secrets-manager" { kind = "aws.secrets-manager"  label = "secrets-manager" }
    node "aws-certificate-manager" { kind = "aws.certificate-manager"  label = "certificate-manager" }
  }
  group "aws-ops" { label = "AWS · operations and developer tools"
    node "aws-cloudformation" { kind = "aws.cloudformation"  label = "cloudformation" }
    node "aws-cloudwatch" { kind = "aws.cloudwatch"  label = "cloudwatch" }
    node "aws-cloudtrail" { kind = "aws.cloudtrail"  label = "cloudtrail" }
    node "aws-xray" { kind = "aws.xray"  label = "xray" }
    node "aws-config" { kind = "aws.config"  label = "config" }
    node "aws-systems-manager" { kind = "aws.systems-manager"  label = "systems-manager" }
    node "aws-opsworks" { kind = "aws.opsworks"  label = "opsworks" }
    node "aws-codebuild" { kind = "aws.codebuild"  label = "codebuild" }
    node "aws-codecommit" { kind = "aws.codecommit"  label = "codecommit" }
    node "aws-codedeploy" { kind = "aws.codedeploy"  label = "codedeploy" }
    node "aws-codepipeline" { kind = "aws.codepipeline"  label = "codepipeline" }
    node "aws-codestar" { kind = "aws.codestar"  label = "codestar" }
  }
}

group "gcp" { label = "Google Cloud"  kind = "gcp"
  node "gcp-other" { kind = "gcp"  label = "any other Google service" }
  node "gcp-run" { kind = "gcp.run"  label = "run" }
  node "gcp-functions" { kind = "gcp.functions"  label = "functions" }
  node "gcp-gke" { kind = "gcp.gke"  label = "gke" }
  node "gcp-vm" { kind = "gcp.vm"  label = "vm" }
  node "gcp-gcs" { kind = "gcp.gcs"  label = "gcs" }
  node "gcp-sql" { kind = "gcp.sql"  label = "sql" }
  node "gcp-spanner" { kind = "gcp.spanner"  label = "spanner" }
  node "gcp-firestore" { kind = "gcp.firestore"  label = "firestore" }
  node "gcp-bigtable" { kind = "gcp.bigtable"  label = "bigtable" }
  node "gcp-memorystore" { kind = "gcp.memorystore"  label = "memorystore" }
  node "gcp-bigquery" { kind = "gcp.bigquery"  label = "bigquery" }
  node "gcp-pubsub" { kind = "gcp.pubsub"  label = "pubsub" }
  node "gcp-vertex" { kind = "gcp.vertex"  label = "vertex" }
  node "gcp-vpc" { kind = "gcp.vpc"  label = "vpc" }
  node "gcp-subnet" { kind = "gcp.subnet"  label = "subnet" }
  node "gcp-firewall" { kind = "gcp.firewall"  label = "firewall" }
  node "gcp-lb" { kind = "gcp.lb"  label = "lb" }
  node "gcp-cdn" { kind = "gcp.cdn"  label = "cdn" }
  node "gcp-dns" { kind = "gcp.dns"  label = "dns" }
  node "gcp-iam" { kind = "gcp.iam"  label = "iam" }
  node "gcp-kms" { kind = "gcp.kms"  label = "kms" }
  node "gcp-secret-manager" { kind = "gcp.secret-manager"  label = "secret-manager" }
  node "gcp-artifact-registry" { kind = "gcp.artifact-registry"  label = "artifact-registry" }
  node "gcp-platform" { kind = "gcp.platform"  label = "platform" }
}

group "azure" { label = "Microsoft Azure"  kind = "azure"
  node "azure-azure" { kind = "azure"  label = "azure" }
  node "azure-microsoft-azure" { kind = "microsoft-azure"  label = "microsoft-azure" }
  node "azure-aks" { kind = "azure.aks"  label = "aks" }
  node "azure-vm" { kind = "azure.vm"  label = "vm" }
  node "azure-functions" { kind = "azure.functions"  label = "functions" }
  node "azure-app-service" { kind = "azure.app-service"  label = "app-service" }
  node "azure-storage" { kind = "azure.storage"  label = "storage" }
  node "azure-cosmos" { kind = "azure.cosmos"  label = "cosmos" }
  node "azure-postgres" { kind = "azure.postgres"  label = "postgres" }
  node "azure-keyvault" { kind = "azure.keyvault"  label = "keyvault" }
  node "azure-servicebus" { kind = "azure.servicebus"  label = "servicebus" }
  node "azure-eventhub" { kind = "azure.eventhub"  label = "eventhub" }
  node "azure-front-door" { kind = "azure.front-door"  label = "front-door" }
  node "azure-apim" { kind = "azure.apim"  label = "apim" }
}

group "cloudflare" { label = "Cloudflare"  kind = "cloudflare"
  node "cloudflare-cloudflare" { kind = "cloudflare"  label = "cloudflare" }
  node "cloudflare-workers" { kind = "cloudflare.workers"  label = "workers" }
}

group "hosting" { label = "Other clouds and hosting"
  node "hosting-do" { kind = "do"  label = "do" }
  node "hosting-oracle" { kind = "oracle"  label = "oracle" }
  node "hosting-vercel" { kind = "vercel"  label = "vercel" }
  node "hosting-netlify" { kind = "netlify"  label = "netlify" }
  node "hosting-fly" { kind = "fly"  label = "fly" }
  node "hosting-heroku" { kind = "heroku"  label = "heroku" }
}

group "k8s" { label = "Kubernetes"
  node "k8s-kubernetes" { kind = "kubernetes"  label = "kubernetes" }
  node "k8s-helm-release" { kind = "helm.release"  label = "release" }
  node "k8s-argo" { kind = "argo"  label = "argo" }
  node "k8s-docker" { kind = "docker"  label = "docker" }
  node "k8s-namespace" { kind = "k8s.namespace"  label = "namespace" }
  node "k8s-node" { kind = "k8s.node"  label = "node" }
  node "k8s-pod" { kind = "k8s.pod"  label = "pod" }
  node "k8s-deployment" { kind = "k8s.deployment"  label = "deployment" }
  node "k8s-statefulset" { kind = "k8s.statefulset"  label = "statefulset" }
  node "k8s-daemonset" { kind = "k8s.daemonset"  label = "daemonset" }
  node "k8s-job" { kind = "k8s.job"  label = "job" }
  node "k8s-cronjob" { kind = "k8s.cronjob"  label = "cronjob" }
  node "k8s-service" { kind = "k8s.service"  label = "service" }
  node "k8s-ingress" { kind = "k8s.ingress"  label = "ingress" }
  node "k8s-configmap" { kind = "k8s.configmap"  label = "configmap" }
  node "k8s-secret" { kind = "k8s.secret"  label = "secret" }
  node "k8s-pvc" { kind = "k8s.pvc"  label = "pvc" }
  node "k8s-hpa" { kind = "k8s.hpa"  label = "hpa" }
}

group "data" { label = "Data stores and streaming"
  node "data-db-postgresql" { kind = "db.postgresql"  label = "postgresql" }
  node "data-db-mysql" { kind = "db.mysql"  label = "mysql" }
  node "data-db-mongodb" { kind = "db.mongodb"  label = "mongodb" }
  node "data-db-redis" { kind = "db.redis"  label = "redis" }
  node "data-db-memcached" { kind = "db.memcached"  label = "memcached" }
  node "data-db-cassandra" { kind = "db.cassandra"  label = "cassandra" }
  node "data-db-clickhouse" { kind = "db.clickhouse"  label = "clickhouse" }
  node "data-db-elasticsearch" { kind = "db.elasticsearch"  label = "elasticsearch" }
  node "data-db-snowflake" { kind = "db.snowflake"  label = "snowflake" }
  node "data-db-kafka" { kind = "db.kafka"  label = "kafka" }
  node "data-db-rabbitmq" { kind = "db.rabbitmq"  label = "rabbitmq" }
  node "data-db-nats" { kind = "db.nats"  label = "nats" }
}

group "infra" { label = "Proxies and infrastructure tools"
  node "infra-nginx" { kind = "nginx"  label = "nginx" }
  node "infra-envoy" { kind = "envoy"  label = "envoy" }
  node "infra-traefik-proxy" { kind = "traefik-proxy"  label = "traefik-proxy" }
  node "infra-consul" { kind = "consul"  label = "consul" }
  node "infra-vault" { kind = "vault"  label = "vault" }
  node "infra-terraform" { kind = "terraform"  label = "terraform" }
  node "infra-pulumi" { kind = "pulumi"  label = "pulumi" }
}

group "saas" { label = "SaaS, observability and AI"
  node "saas-github" { kind = "saas.github"  label = "github" }
  node "saas-gitlab" { kind = "saas.gitlab"  label = "gitlab" }
  node "saas-slack" { kind = "saas.slack"  label = "slack" }
  node "saas-stripe" { kind = "saas.stripe"  label = "stripe" }
  node "saas-datadog" { kind = "saas.datadog"  label = "datadog" }
  node "saas-sentry" { kind = "saas.sentry"  label = "sentry" }
  node "saas-prometheus" { kind = "saas.prometheus"  label = "prometheus" }
  node "saas-grafana" { kind = "saas.grafana"  label = "grafana" }
  node "saas-openai" { kind = "saas.openai"  label = "openai" }
  node "saas-anthropic" { kind = "saas.anthropic"  label = "anthropic" }
  node "saas-claude" { kind = "saas.claude"  label = "claude" }
}

group "outside" { label = "People, devices and partners"
  node "outside-customers" { kind = "customers"  label = "customers" }
  node "outside-user" { kind = "user"  label = "user" }
  node "outside-client-mobile" { kind = "client.mobile"  label = "mobile" }
  node "outside-browser" { kind = "browser"  label = "browser" }
  node "outside-internet" { kind = "internet"  label = "internet" }
  node "outside-partner" { kind = "partner"  label = "partner" }
}
