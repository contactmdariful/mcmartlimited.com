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
C=$(cat "$HOME/mcmart-app/shared/.copied.new" 2>/dev/null || echo '2026-12-29 22:00:00')
echo "orders taken by this server since the last copy: $(q "select if(count(*)>0,'YES','none') from orders where created_at > '$C'")"
echo "orders old-site late order: $(q "select if(count(*)>0,'present here','MISSING here') from orders where md5(order_number)='95f2db947aec553c4a88f42f7f8f4577'")"
echo "shop marked live: $([ -f "$HOME/mcmart-app/shared/.live" ] && echo yes || echo no)"
echo "scheduler line: $(crontab -l 2>/dev/null | grep -q mcmart-scheduler && echo installed || echo none)"
rm -f "$CNF"
echo "node: $(command -v node >/dev/null && node -v || echo none)"; df -h "$HOME" | tail -1 | awk '{print "disk free: "$4}'

# Do the SMS, courier and fraud-check accounts answer from this server? Read-only calls; nothing is sent.
PHPBIN=${PHP:-php}
CUR="$HOME/mcmart-app/current"
[ -d "$CUR" ] && (cd "$CUR" && $PHPBIN <<'PHP'
<?php
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
$set = fn (string $k) => json_decode((string) DB::table('site_settings')->where('key', $k)->value('value'), true) ?: [];
$show = function (string $name, callable $call) {
    try {
        [$http, $code] = $call();
        echo "account $name: http $http, code $code\n";
    } catch (Throwable $e) {
        echo "account $name: no answer (".class_basename($e).")\n";
    }
};
$sms = $set('sms_config');
$show('sms (balance)', function () use ($sms) {
    $r = Http::timeout(20)->get('https://bulksmsbd.net/api/getBalanceApi', ['api_key' => $sms['api_key'] ?? '']);
    return [$r->status(), (string) ($r->json('response_code') ?? '?')];
});
$fc = $set('fraud_check_config');
$show('bdcourier', function () use ($fc) {
    $r = Http::timeout(20)->withToken((string) ($fc['bdcourier_api_key'] ?? ''))->post(rtrim($fc['bdcourier_base_url'] ?: 'https://api.bdcourier.com', '/').'/check-connection');
    return [$r->status(), (string) ($r->json('status') ?? '?')];
});
$s = DB::table('couriers')->where('code', 'steadfast')->first();
$show('steadfast (balance)', function () use ($s) {
    $r = Http::timeout(20)->withHeaders(['Api-Key' => (string) ($s->api_key ?? ''), 'Secret-Key' => (string) ($s->api_secret ?? '')])->get('https://portal.packzy.com/api/v1/get_balance');
    return [$r->status(), (string) ($r->json('status') ?? '?')];
});
$p = DB::table('couriers')->where('code', 'pathao')->first();
$show('pathao (login)', function () use ($p) {
    $c = json_decode((string) ($p->settings ?? ''), true) ?: [];
    $r = Http::timeout(20)->acceptJson()->post('https://api-hermes.pathao.com/aladdin/api/v1/issue-token', ['client_id' => $p->api_key ?? '', 'client_secret' => $p->api_secret ?? '', 'grant_type' => 'password', 'username' => $c['username'] ?? '', 'password' => $c['password'] ?? '']);
    return [$r->status(), $r->json('access_token') ? 'token ok' : 'no token'];
});
PHP
)

L="$HOME/mcmart-app/shared/storage/logs"
echo "errorlog: $(cat "$L"/*.log 2>/dev/null | grep -E '\.(ERROR|CRITICAL|EMERGENCY):' | sed -E 's/^\[[^]]*\] [a-z]+\.//; s/(SQLSTATE\[[A-Z0-9]+\])[^{]*/\1/' | cut -c1-90 | sed -E 's/[0-9]{5,}/N/g' | sort | uniq -c | sort -rn | head -8 | tr '\n' ';')"
[ -d "$HOME/mcmart-app/current" ] && echo "errorlog-scheduler: $(cd "$HOME/mcmart-app/current" && ${PHP:-php} artisan schedule:list 2>/dev/null | grep -c . ) scheduled jobs; maintenance: $(ls "$HOME"/mcmart-app/shared/storage/framework/down 2>/dev/null || echo off)"
