# CloudFormation and CDK

Templates in JSON or YAML, hand-written or synthesized by CDK (`cdk synth`, files in `cdk.out/`).

- Each resource becomes a node; its `Type` picks the kind (`AWS::RDS::DBInstance` → `aws.rds`).
- `Ref`, `Fn::GetAtt`, `Fn::Sub` (`${Name}`, `${Name.Attr}`) and `DependsOn` become links. Short YAML tags (`!Ref`,
  `!GetAtt`, `!Sub`) are understood.
- CDK's hashed logical ids are named from the construct path.
- Environment values and password-like properties keep only their names.
- No groups: wrap the template in a [bundle](links.md) with a Topolore JSON file if you need plates.
