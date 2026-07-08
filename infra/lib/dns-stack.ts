import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as route53 from "aws-cdk-lib/aws-route53";

export interface DnsStackProps extends cdk.StackProps {
  domainName: string;
}

/**
 * Creates the public hosted zone for the domain.
 *
 * Deploy this stack first. Its output lists the four AWS nameservers — set
 * these as the nameservers at your domain registrar (GoDaddy, Namecheap,
 * Google Domains, etc.). Once delegation propagates, deploy the SiteStack,
 * whose ACM certificate is validated through this zone.
 */
export class DnsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: DnsStackProps) {
    super(scope, id, props);

    const zone = new route53.PublicHostedZone(this, "HostedZone", {
      zoneName: props.domainName,
    });

    // Keep the zone if the stack is destroyed — deleting it would force you to
    // re-delegate nameservers at the registrar all over again.
    zone.applyRemovalPolicy(cdk.RemovalPolicy.RETAIN);

    new cdk.CfnOutput(this, "HostedZoneId", {
      value: zone.hostedZoneId,
      description: "Route53 hosted zone ID",
    });

    new cdk.CfnOutput(this, "NameServers", {
      value: cdk.Fn.join(", ", zone.hostedZoneNameServers ?? []),
      description:
        "Set THESE as your domain's nameservers at your registrar, then deploy OsbSiteStack.",
    });
  }
}
