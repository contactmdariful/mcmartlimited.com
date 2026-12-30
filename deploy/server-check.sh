#!/bin/bash
# Read-only look at the server before the first deploy. Changes nothing.
set -uo pipefail
D=mcmartlimited.com
for p in /opt/cpanel/ea-php83/root/usr/bin/php /opt/alt/php83/usr/bin/php /opt/cpanel/ea-php84/root/usr/bin/php /opt/alt/php84/usr/bin/php; do
  [ -x "$p" ] && { PHP=$p; break; }
done
echo "php: ${PHP:-NOT FOUND} $( [ -n "${PHP:-}" ] && $PHP -r 'echo PHP_VERSION;')"
DOCROOT=$(uapi --output=json DomainInfo single_domain_data domain="$D" 2>/dev/null | ${PHP:-php} -r '$j=json_decode(stream_get_contents(STDIN),true); echo $j["result"]["data"]["documentroot"] ?? "";')
if [ -n "$DOCROOT" ] && [ -d "$DOCROOT" ]; then
  case "$DOCROOT" in "$HOME/public_html") echo "docroot: MAIN public_html (not allowed)";; *"$D"*) echo "docroot: folder of $D";; *) echo "docroot: a folder not named after the domain";; esac
  echo "files already in it:"; ls -A "$DOCROOT" | head -20
else
  echo "docroot: the domain $D was not found in cPanel"
fi
[ -d "$HOME/mcmart-app" ] && echo "mcmart-app: exists" || echo "mcmart-app: not yet"
CNF=$(mktemp); chmod 600 "$CNF"; cat > "$CNF"
echo "database tables: $(mysql --defaults-extra-file="$CNF" -N -e 'select count(*) from information_schema.tables where table_schema = database()' 2>/dev/null || echo 'cannot read')"
echo "database server: $(mysql --defaults-extra-file="$CNF" -N -e 'select version()' 2>/dev/null)"
q() { mysql --defaults-extra-file="$CNF" -N -e "$1" 2>/dev/null; }
echo "orders placed on this server after the data copy: $(q "select if(count(*)>0,'YES','none') from orders where created_at > '2026-12-29 22:00:00'")"
echo "shop marked live: $([ -f "$HOME/mcmart-app/shared/.live" ] && echo yes || echo no)"
echo "scheduler line: $(crontab -l 2>/dev/null | grep -q mcmart-scheduler && echo installed || echo none)"
rm -f "$CNF"
echo "node: $(command -v node >/dev/null && node -v || echo none)"; df -h "$HOME" | tail -1 | awk '{print "disk free: "$4}'
