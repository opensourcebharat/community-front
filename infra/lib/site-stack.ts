import * as path from "path";
import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as route53 from "aws-cdk-lib/aws-route53";
import * as targets from "aws-cdk-lib/aws-route53-targets";

export interface SiteStackProps extends cdk.StackProps {
  domainName: string;
}

/**
 * Static website hosting:
 *   - Private S3 bucket (no public access), reached only via CloudFront OAC.
 *   - CloudFront distribution with HTTPS, HTTP/2+3, compression and a URL
 *     rewrite function so clean URLs like /about/ resolve to /about/index.html.
 *   - ACM certificate (us-east-1) validated via DNS against the hosted zone.
 *   - Route53 A/AAAA alias records for the apex and www.
 *   - Uploads ./dist and invalidates the CloudFront cache on every deploy.
 *
 * Prerequisite: deploy OsbDnsStack first and delegate the nameservers, then
 * run `npm run build` at the repo root so ./dist exists.
 */
export class SiteStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: SiteStackProps) {
    super(scope, id, props);

    const { domainName } = props;
    const wwwDomain = `www.${domainName}`;

    // Look up the zone created by OsbDnsStack (queries the Route53 API).
    const zone = route53.HostedZone.fromLookup(this, "Zone", {
      domainName,
    });

    // --- S3 bucket (private; only CloudFront may read it) ---
    const bucket = new s3.Bucket(this, "SiteBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      // The bucket only holds regenerable build output, so `cdk destroy` may
      // safely empty and remove it.
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // --- TLS certificate (must be in us-east-1 for CloudFront) ---
    const certificate = new acm.Certificate(this, "Certificate", {
      domainName,
      subjectAlternativeNames: [wwwDomain],
      validation: acm.CertificateValidation.fromDns(zone),
    });

    // --- URL rewrite: map directory-style paths to their index.html ---
    const rewriteFunction = new cloudfront.Function(this, "RewriteFunction", {
      comment: "Append index.html to directory requests",
      code: cloudfront.FunctionCode.fromInline(`
function handler(event) {
  var request = event.request;
  var uri = request.uri;
  if (uri.endsWith('/')) {
    request.uri += 'index.html';
  } else if (!uri.includes('.')) {
    request.uri += '/index.html';
  }
  return request;
}
`),
    });

    // --- CloudFront distribution ---
    const distribution = new cloudfront.Distribution(this, "Distribution", {
      defaultRootObject: "index.html",
      domainNames: [domainName, wwwDomain],
      certificate,
      minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      // PRICE_CLASS_200 includes edge locations in India and most of Asia.
      priceClass: cloudfront.PriceClass.PRICE_CLASS_200,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(bucket),
        viewerProtocolPolicy:
          cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        compress: true,
        responseHeadersPolicy:
          cloudfront.ResponseHeadersPolicy.SECURITY_HEADERS,
        functionAssociations: [
          {
            function: rewriteFunction,
            eventType: cloudfront.FunctionEventType.VIEWER_REQUEST,
          },
        ],
      },
      errorResponses: [
        {
          httpStatus: 403,
          responseHttpStatus: 404,
          responsePagePath: "/404.html",
          ttl: cdk.Duration.minutes(5),
        },
        {
          httpStatus: 404,
          responseHttpStatus: 404,
          responsePagePath: "/404.html",
          ttl: cdk.Duration.minutes(5),
        },
      ],
    });

    // --- DNS records (apex + www) ---
    const target = route53.RecordTarget.fromAlias(
      new targets.CloudFrontTarget(distribution),
    );

    new route53.ARecord(this, "ApexA", { zone, target });
    new route53.AaaaRecord(this, "ApexAAAA", { zone, target });
    new route53.ARecord(this, "WwwA", {
      zone,
      target,
      recordName: wwwDomain,
    });
    new route53.AaaaRecord(this, "WwwAAAA", {
      zone,
      target,
      recordName: wwwDomain,
    });

    // --- Upload the built site & invalidate the cache ---
    new s3deploy.BucketDeployment(this, "DeploySite", {
      sources: [s3deploy.Source.asset(path.join(__dirname, "..", "..", "dist"))],
      destinationBucket: bucket,
      distribution,
      distributionPaths: ["/*"],
      prune: true,
    });

    // --- Outputs ---
    new cdk.CfnOutput(this, "SiteURL", { value: `https://${domainName}` });
    new cdk.CfnOutput(this, "BucketName", { value: bucket.bucketName });
    new cdk.CfnOutput(this, "DistributionId", {
      value: distribution.distributionId,
    });
    new cdk.CfnOutput(this, "DistributionDomainName", {
      value: distribution.distributionDomainName,
    });
  }
}
