/** By `service:resource`, lowercase without hyphens, as CloudFormation types and ARNs both name them. */
const AWS_RESOURCE: [RegExp, string][] = [
  [/^ec2:securitygroup/, "security-group"],
  [/^ec2:vpcendpoint/, "vpc-endpoint"],
  [/^ec2:vpc$/, "vpc"],
  [/^ec2:subnet$/, "subnet"],
  [/^ec2:natgateway/, "nat-gateway"],
  [/^ec2:(internetgateway|igw)/, "internet-gateway"],
  [/^ec2:routetable/, "route-table"],
  [/^ec2:volume/, "ebs"],
  [/^rds:(db)?cluster$/, "aurora"],
  [/^elasticloadbalancing/, "elb"],
  [/^apigateway/, "api-gateway"],
  [/^secretsmanager/, "secrets-manager"],
  [/^(logs|cloudwatch)/, "cloudwatch"],
  [/^(states|stepfunctions)/, "step-functions"],
  [/^(msk|kafka)/, "msk"],
  [/^events/, "eventbridge"],
  [/^serverless:function/, "lambda"],
  [/^serverless:(http)?api/, "api-gateway"],
  [/^serverless:simpletable/, "dynamodb"],
  [/^serverless:statemachine/, "step-functions"],
];

export function awsKind(service: string, resource = ""): string {
  const name = `${service}:${resource}`.toLowerCase().replace(/-/g, "");
  return `aws.${AWS_RESOURCE.find(([re]) => re.test(name))?.[1] ?? service.toLowerCase()}`;
}
