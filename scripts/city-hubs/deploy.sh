#!/usr/bin/env bash
# One-command city hub deploy (run on the build VM from anywhere):
#   1) regenerate index + validate  2) sync into ~/erpbuild + build  3) ship release to VPS (:3002)
#   4) regenerate nginx slug snippet from data/*.json  5) smoke test  6) submit new URLs (Indexing API + IndexNow)
# COST_GUIDE=1 also routes the corrected /cost-guide pages and cost index to the side-car (owner approval needed;
#   once approved, pass it on every later deploy, because the nginx file is regenerated each time).
# Usage: VPS_KEY=~/work/vpskey scripts/city-hubs/deploy.sh <release-label> [slug ...to submit]
set -euo pipefail
R="$(cd "$(dirname "$0")/../.." && pwd)"; B=~/erpbuild; KEY=${VPS_KEY:-~/work/vpskey}; VPS=root@148.230.122.172
PHASE=${PHASE:-all}   # build | ship | all
LABEL=${1:?release label}; shift || true
if [ "$PHASE" != ship ]; then
cd "$R"; python3 scripts/city-hubs/gen-index.py; python3 scripts/city-hubs/validate.py
if ls lib/content/training-hubs/data/*.json >/dev/null 2>&1; then CITY_DIR=lib/content/training-hubs/data python3 scripts/city-hubs/validate.py; fi
if ls lib/content/compare-hubs/data/*.json >/dev/null 2>&1; then CITY_DIR=lib/content/compare-hubs/data python3 scripts/city-hubs/validate.py; fi
if ls lib/content/articles/data/*.json >/dev/null 2>&1; then CITY_DIR=lib/content/articles/data python3 scripts/city-hubs/validate.py; fi
if ls lib/content/glossary-hubs/data/*.json >/dev/null 2>&1; then CITY_DIR=lib/content/glossary-hubs/data python3 scripts/city-hubs/validate.py; fi
if ls lib/content/page-hubs/data/*.json >/dev/null 2>&1; then CITY_DIR=lib/content/page-hubs/data python3 scripts/city-hubs/validate.py; fi
if ls lib/content/dt-hubs/data/*.json >/dev/null 2>&1; then CITY_DIR=lib/content/dt-hubs/data python3 scripts/city-hubs/validate.py; fi
rsync -a --delete "$R/lib/" $B/lib/; rsync -a --delete "$R/components/" $B/components/; rsync -a "$R/data/" $B/data/
mkdir -p "$B/app/learn" && rsync -a --delete "$R/app/learn/[slug]" "$B/app/learn/"
mkdir -p "$B/app/api/datasets" && rsync -a --delete "$R/app/api/datasets/cost-index" "$B/app/api/datasets/"
for d in erp free-erp buyers-guide ndt-leaders ndt-locations cost-guide ndt-jobs; do rsync -a --delete "$R/app/$d/" $B/app/$d/; done
rsync -a --delete "$R/app/api/erp/" $B/app/api/erp/
rm -rf $B/app/ndt-services && cp -r "$R/sidecar-routes/ndt-services" $B/app/ndt-services
rm -rf $B/app/training && cp -r "$R/sidecar-routes/training" $B/app/training
rm -rf $B/app/compare && cp -r "$R/sidecar-routes/compare" $B/app/compare
for d in tools blog glossary sitemap-guides.xml sitemap-cost.xml digital-twin-reporting standards services certifications industries; do rm -rf "$B/app/$d" && cp -r "$R/sidecar-routes/$d" "$B/app/$d"; done
find $B/lib -name '*.unused' -delete
cd $B && node node_modules/next/dist/bin/next build > /tmp/build.log 2>&1 || { tail -30 /tmp/build.log; exit 1; }
S=.next/standalone; rm -rf $S/.next/static $S/public; cp -r .next/static $S/.next/static; cp -r public $S/public; rm -f $S/.env*
(cd $S && tar czf /tmp/erp-release.tgz .)
fi
[ "$PHASE" = build ] && { echo built; exit 0; }
cd "$R"
SLUGS=$(python3 -c "import glob,json,os;print('|'.join(sorted(json.load(open(f))['slug'] for f in glob.glob('$R/lib/content/city-hubs/data/*.json'))))")
TSLUGS=$(python3 -c "import glob,json,os;print('|'.join(sorted(json.load(open(f))['slug'] for f in glob.glob('$R/lib/content/training-hubs/data/*.json'))) or 'none-yet')")
CSLUGS=$(python3 -c "import glob,json,os;print('|'.join(sorted(json.load(open(f))['slug'] for f in glob.glob('$R/lib/content/compare-hubs/data/*.json'))) or 'none-yet')")
python3 - "$R/lib/content/sidecar-manifest.json" > /tmp/ndt-sidecar-extra.conf <<'PY'
import glob,json,os,sys
m=json.load(open(sys.argv[1]))
px="""    proxy_pass http://127.0.0.1:3002;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto https;"""
print("# Side-car lead tools hub + new tools + Anoop Rayavarapu articles + guides sitemap. Regenerated on each deploy.")
print("location = /tools {\n"+px+"\n}")
print("location = /sitemap-guides.xml {\n"+px+"\n}")
print("location = /ndt-jobs {\n"+px+"\n}")
# Corrected cost pages. Opt-in (COST_GUIDE=1) because they replace main-app pages: needs the owner's approval.
if os.environ.get('COST_GUIDE') == '1':
    root=os.path.expanduser('~/erpbuild/.next/server/app/cost-guide')
    pages=[f[len(root)+1:-5].split('/') for f in glob.glob(root+'/*/*.html')]
    if not pages: sys.exit('no built cost-guide pages')
    print("location = /sitemap-cost.xml {\n"+px+"\n}")
    print("location = /cost-guide {\n"+px+"\n}")
    print("location = /api/datasets/cost-index {\n"+px+"\n}")
    print("location = /learn/ndt-inspection-cost-index {\n"+px+"\n}")
    print("location ~ ^/cost-guide/("+"|".join(sorted({c for c,_ in pages}))+")/("+"|".join(sorted({m for _,m in pages}))+")$ {\n"+px+"\n}")
if m['tools']: print("location ~ ^/tools/("+"|".join(m['tools'])+")$ {\n"+px+"\n}")
if m['blog']: print("location ~ ^/blog/("+"|".join(m['blog'])+")$ {\n"+px+"\n}")
if m.get('glossary'): print("location ~ ^/glossary/("+"|".join(m['glossary'])+")$ {\n"+px+"\n}")
if m.get('pages'): print("location ~ ^("+"|".join(m['pages'])+")$ {\n"+px+"\n}")
if m.get('dt'): print("location ~ ^/digital-twin-reporting(/[a-z0-9.-]+)?/?$ {\n"+px+"\n}")
PY
scp -i $KEY -q /tmp/ndt-sidecar-extra.conf $VPS:/etc/nginx/snippets/ndt-sidecar-extra.conf
scp -i $KEY -q /tmp/erp-release.tgz $VPS:/root/erp-release.tgz
ssh -i $KEY $VPS "set -e; PREV=\$(readlink -f /var/www/ndt-erp); R=/var/www/ndt-erp-releases/$LABEL; rm -rf \$R; mkdir -p \$R && tar xzf /root/erp-release.tgz -C \$R && cp -p \$PREV/.env \$PREV/.env.production.local \$PREV/start.js \$R/
  sed -i -E 's#\^/ndt-services/\([^)]*\)#^/ndt-services/($SLUGS)#' /etc/nginx/snippets/ndt-sidecar-cities.conf
  sed -i -E 's#\^/training/\([^)]*\)#^/training/($TSLUGS)#' /etc/nginx/snippets/ndt-sidecar-training.conf
  [ -f /etc/nginx/snippets/ndt-sidecar-compare.conf ] && sed -i -E 's#\^/compare/\([^)]*\)#^/compare/($CSLUGS)#' /etc/nginx/snippets/ndt-sidecar-compare.conf
  grep -q ndt-sidecar-extra.conf /etc/nginx/sites-enabled/ndt-connect.conf || sed -i '/include \/etc\/nginx\/snippets\/ndt-sidecar-compare.conf;/a\    include /etc/nginx/snippets/ndt-sidecar-extra.conf;' /etc/nginx/sites-enabled/ndt-connect.conf
  grep -q sitemap-guides /var/www/ndt-static/robots.txt || printf '\nSitemap: https://ndt-connect.com/sitemap-guides.xml\n' >> /var/www/ndt-static/robots.txt
  [ '${COST_GUIDE:-}' != 1 ] || grep -q sitemap-cost /var/www/ndt-static/robots.txt || printf '\nSitemap: https://ndt-connect.com/sitemap-cost.xml\n' >> /var/www/ndt-static/robots.txt
  nginx -t -q && ln -sfn \$R /var/www/ndt-erp && systemctl restart ndt-erp && sleep 6 && systemctl is-active ndt-erp && systemctl reload nginx && echo live: \$R prev: \$PREV"
fail=0; for s in $(echo $SLUGS | tr '|' ' '); do c=$(curl -s -o /dev/null -w '%{http_code}' https://ndt-connect.com/ndt-services/$s); [ "$c" = 200 ] || { echo "FAIL $s $c"; fail=1; }; done
for u in /ndt-locations /ndt-services/houston-tx /free-erp /erp /ndt-jobs; do printf "%-28s %s\n" $u $(curl -s -o /dev/null -w '%{http_code}' https://ndt-connect.com$u); done
for s in $(echo $TSLUGS | tr '|' ' '); do [ "$s" = none-yet ] && continue; c=$(curl -s -o /dev/null -w '%{http_code}' https://ndt-connect.com/training/$s); [ "$c" = 200 ] || { echo "FAIL training/$s $c"; fail=1; }; done
for s in $(echo $CSLUGS | tr '|' ' '); do [ "$s" = none-yet ] && continue; c=$(curl -s -o /dev/null -w '%{http_code}' https://ndt-connect.com/compare/$s); [ "$c" = 200 ] || { echo "FAIL compare/$s $c"; fail=1; }; done
for u in /tools /sitemap-guides.xml $(python3 -c "import json;m=json.load(open('$R/lib/content/sidecar-manifest.json'));print(' '.join(['/tools/'+t for t in m['tools']]+['/blog/'+b for b in m['blog']]+['/glossary/'+g for g in m.get('glossary',[])]+m.get('pages',[])+(['/digital-twin-reporting','/digital-twin-reporting/sample-tank-shell-thickness.csv'] if m.get('dt') else [])+['/digital-twin-reporting/'+d for d in m.get('dt',[]) if d!='digital-twin-reporting']))"); do c=$(curl -s -o /dev/null -w '%{http_code}' https://ndt-connect.com$u); h=$(curl -s https://ndt-connect.com$u | grep -c erp-assets || true); [ "$c" = 200 ] || { echo "FAIL $u $c"; fail=1; }; case $u in /sitemap-guides.xml|*.csv) h=1;; esac; [ "$h" -gt 0 ] || { echo "NOT SIDECAR $u"; fail=1; }; done
if [ "${COST_GUIDE:-}" = 1 ]; then n=$(curl -s https://ndt-connect.com/sitemap-cost.xml | grep -c '<loc>' || true); [ "$n" -gt 1000 ] || { echo "FAIL /sitemap-cost.xml $n"; fail=1; }; fi
[ $fail = 0 ] && echo "all city + training + compare + tools + blog 200"
if [ $# -gt 0 ]; then
  URLS=(https://ndt-connect.com/ndt-locations); for s in "$@"; do case $s in t:*) URLS+=(https://ndt-connect.com/training/${s#t:});; c:*) URLS+=(https://ndt-connect.com/compare/${s#c:});; /*) URLS+=(https://ndt-connect.com$s);; *) URLS+=(https://ndt-connect.com/ndt-services/$s);; esac; done
  cd "$R" && python3 seo-analysis/submit-urls.py --force "${URLS[@]}" 2>&1 | grep -v -i warn | tail -4 || true
  python3 - "${URLS[@]}" <<'PY'
import sys, json, urllib.request
body = json.dumps({"host": "ndt-connect.com", "key": "32f800ab00dfbec6d6a6904557be4e81", "keyLocation": "https://ndt-connect.com/32f800ab00dfbec6d6a6904557be4e81.txt", "urlList": sys.argv[1:]}).encode()
for ep in ["https://api.indexnow.org/indexnow", "https://www.bing.com/indexnow"]:
    try:
        r = urllib.request.urlopen(urllib.request.Request(ep, body, {"Content-Type": "application/json; charset=utf-8"}), timeout=30); print("IndexNow", ep, r.status)
    except Exception as e: print("IndexNow", ep, e)
PY
fi
