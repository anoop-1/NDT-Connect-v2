#!/usr/bin/env bash
# Install or update the job collector on the VPS: runs every 2 days, no AI involved.
# Usage: VPS_KEY=~/work/vpskey scripts/job-ingest/install-cron.sh
# Adzuna keys (optional) go in /etc/ndt-jobs.env on the VPS as ADZUNA_APP_ID=... and ADZUNA_APP_KEY=...
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)"; KEY=${VPS_KEY:-~/work/vpskey}; VPS=${VPS:-root@148.230.122.172}
ssh -i $KEY $VPS 'mkdir -p /opt/ndt-jobs /var/lib/ndt-jobs && chmod 755 /var/lib/ndt-jobs'
scp -i $KEY -q "$D/jobscan.py" "$D/keywords.txt" "$D/scan-config.json" $VPS:/opt/ndt-jobs/
ssh -i $KEY $VPS 'set -e
  [ -f /etc/ndt-jobs.env ] || install -m 600 /dev/null /etc/ndt-jobs.env
  cat > /opt/ndt-jobs/run.sh <<"RUN"
#!/bin/sh
set -a; . /etc/ndt-jobs.env; set +a
exec flock -n /var/lib/ndt-jobs/lock python3 /opt/ndt-jobs/jobscan.py --out /var/lib/ndt-jobs/jobs.json
RUN
  chmod 755 /opt/ndt-jobs/run.sh
  echo "17 3 */2 * * root /opt/ndt-jobs/run.sh >> /var/log/ndt-jobs.log 2>&1" > /etc/cron.d/ndt-jobs
  /opt/ndt-jobs/run.sh'
