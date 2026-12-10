#!/usr/bin/env bash
# Builds an nginx map from thin-redirects.tsv and installs it on the VPS (301 thin city x method pages into hubs).
# Usage: VPS_KEY=~/work/vpskey bash scripts/city-hubs/apply-thin-redirects.sh
set -euo pipefail
R="$(cd "$(dirname "$0")/../.." && pwd)"; KEY=${VPS_KEY:?}; VPS=root@148.230.122.172
OUT=/tmp/ndt-thin-redirects.conf
{ echo "# generated from scripts/city-hubs/thin-redirects.tsv — do not edit on server"
  echo "map \$uri \$ndt_thin_redirect {"; echo "    default \"\";"
  grep -v '^#' "$R/scripts/city-hubs/thin-redirects.tsv" | awk -F'\t' 'NF==2{printf "    %s %s;\n",$1,$2}'
  echo "}"; } > $OUT
echo 'if ($ndt_thin_redirect) { return 301 https://ndt-connect.com$ndt_thin_redirect; }' > /tmp/ndt-thin-redirects-server.conf
scp -i $KEY -q $OUT $VPS:/etc/nginx/conf-enabled/ndt-thin-redirects.conf
scp -i $KEY -q /tmp/ndt-thin-redirects-server.conf $VPS:/etc/nginx/snippets/ndt-thin-redirects-server.conf
ssh -i $KEY $VPS 'F=/etc/nginx/sites-enabled/ndt-connect.conf; grep -q ndt-thin-redirects-server.conf $F || { cp -p $F /root/config-backups/ndt-connect.conf.$(date +%s); sed -i "0,/include \/etc\/nginx\/snippets\/ndt-sidecar-cities.conf;/s//include \/etc\/nginx\/snippets\/ndt-thin-redirects-server.conf;\n    include \/etc\/nginx\/snippets\/ndt-sidecar-cities.conf;/" $F; }; nginx -t && systemctl reload nginx && echo reloaded; grep -c "^    /" /etc/nginx/conf-enabled/ndt-thin-redirects.conf'
