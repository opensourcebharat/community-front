#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { DnsStack } from "../lib/dns-stack";
import { SiteStack } from "../lib/site-stack";

const app = new cdk.App();

// Domain can be overridden:  cdk deploy -c domain=example.org
const domainName = app.node.tryGetContext("domain") ?? "opensourcebharat.org";

// CloudFront ACM certificates MUST live in us-east-1, so we pin the whole
// app there. The S3 bucket lives there too — fine for a static site.
const env: cdk.Environment = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: "us-east-1",
};

// Stack 1 — creates the Route53 hosted zone. Deploy this FIRST, then point
// your domain registrar's nameservers at the zone (see the stack output).
new DnsStack(app, "OsbDnsStack", {
  env,
  domainName,
  description: `Route53 hosted zone for ${domainName}`,
});

// Stack 2 — S3 + CloudFront + ACM cert + DNS records + site upload.
// Deploy AFTER the nameservers have been delegated so the certificate can
// be DNS-validated.
new SiteStack(app, "OsbSiteStack", {
  env,
  domainName,
  description: `Static website hosting for ${domainName}`,
});

app.synth();
