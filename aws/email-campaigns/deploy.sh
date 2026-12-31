#!/usr/bin/env bash
# Deploy from AWS CloudShell in us-east-2. Everything arrives paused.
# Usage: ./deploy.sh <alert-email> <ses-topic-name>
set -euo pipefail
cd "$(dirname "$0")"
export AWS_REGION=us-east-2 AWS_DEFAULT_REGION=us-east-2
ALERT_EMAIL=${1:?alert email}
LIST=ndt-connect-outreach
if [ -z "${2:-}" ]; then
  echo "Give the SES topic name for NDT-Connect as the second argument. Topics on $LIST:"
  aws sesv2 get-contact-list --contact-list-name "$LIST" --query 'Topics[].[TopicName,DisplayName]' --output table
  exit 1
fi
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
BUCKET=ndt-email-campaigns-$ACCOUNT
if ! aws s3api head-bucket --bucket "$BUCKET" 2>/dev/null; then
  aws s3api create-bucket --bucket "$BUCKET" --create-bucket-configuration LocationConstraint=$AWS_REGION
fi
find src -name __pycache__ -prune -exec rm -r {} +
PACKAGED=$(mktemp)
aws cloudformation package --template-file template.yaml --s3-bucket "$BUCKET" --output-template-file "$PACKAGED" >/dev/null
aws cloudformation deploy --stack-name ndt-email-campaigns --template-file "$PACKAGED" \
  --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset \
  --parameter-overrides "AlertEmail=$ALERT_EMAIL" "Topic=$2" \
  "EventsTopicArn=arn:aws:sns:$AWS_REGION:$ACCOUNT:ses-outreach-events"
echo "Deployed. All campaigns are paused. SES events that reach the bounce handler:"
aws sesv2 get-configuration-set-event-destinations --configuration-set-name outreach \
  --query 'EventDestinations[].[Name,Enabled,MatchingEventTypes]' --output json
