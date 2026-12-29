<?php

namespace App\Console\Commands;

use App\Support\Db\Rows;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Run after every import of MC Mart's data (safe to repeat):
 *  - the Meta access token moves out of the publicly readable setting into the server-only one;
 *  - the public on/off row of the payment gateway is written;
 *  - the courier accounts move to where this system reads them (switched on/off as on the old site);
 *  - orders already confirmed on the old site are marked as reported, so their Purchase is not sent twice.
 */
class McFinalize extends Command
{
    protected $signature = 'mcmart:finalize {--site-url=https://mcmartlimited.com} {--home-product= : The landing product the old site showed on its home page}';

    protected $description = 'Secure imported settings and mark already reported purchases';

    public function handle(): int
    {
        $meta = $this->setting('meta_tracking_config');
        if ($meta !== null) {
            $token = $meta['capi_access_token'] ?? null;
            unset($meta['capi_access_token']);
            if ($token) {
                $this->put('meta_tracking_secrets', ['capi_access_token' => $token] + ($this->setting('meta_tracking_secrets') ?? []));
            }
            $meta['site_url'] = rtrim((string) $this->option('site-url'), '/');
            // The old site always sent the buyer's hashed phone and name with a Purchase.
            $meta['purchase_customer_matching'] = true;
            $this->put('meta_tracking_config', $meta);
        }
        if ($home = $this->option('home-product')) {
            $this->put('homepage_product', ['homepage_product_id' => $home]);
        }
        $gateway = $this->setting('payment_gateway');
        if ($gateway !== null) {
            $this->put('payment_gateway_public', ['is_enabled' => $gateway['is_enabled'] ?? null, 'is_sandbox' => $gateway['is_sandbox'] ?? null]);
        }

        $this->couriers();

        // pictures that pointed at the old host: the deploy puts the same files under this site
        foreach (['image_url', 'landing_hero_image'] as $column) {
            if (Schema::hasColumn('products', $column)) {
                DB::table('products')->where($column, 'like', 'https://mcmart.lovable.app/__l5e/%')
                    ->update([$column => DB::raw("REPLACE($column, 'https://mcmart.lovable.app/__l5e/', '/__l5e/')")]);
            }
        }

        $now = now('UTC')->format('Y-m-d H:i:s.u');
        $reported = 0;
        DB::table('orders')->where(fn ($q) => $q->whereIn('status', ['confirmed', 'shipped', 'delivered', 'returned'])
            ->orWhere('purchase_event_status', 'sent'))->select('id')->orderBy('id')->chunk(500, function ($orders) use ($now, &$reported) {
                $ids = $orders->pluck('id')->all();
                $done = DB::table('fb_purchase_events')->whereIn('order_id', $ids)->pluck('order_id')->flip();
                $meta = [];
                foreach ($ids as $id) {
                    if (! isset($done[$id])) {
                        $meta[] = ['id' => (string) Str::uuid(), 'order_id' => $id, 'event_id' => "purchase_$id", 'status' => 'sent', 'sent_at' => $now];
                    }
                }
                if ($meta) {
                    DB::table('fb_purchase_events')->insert($meta);
                }
                DB::table('ad_purchase_events')->insertOrIgnore(array_map(fn ($id) => ['order_id' => $id, 'platform' => 'tiktok',
                    'event_id' => "purchase_$id", 'status' => 'sent', 'sent_at' => now('UTC')->format('Y-m-d H:i:s')], $ids));
                $reported += count($meta);
            });
        $this->info("Settings secured; $reported earlier orders marked as already reported.");

        return self::SUCCESS;
    }

    /** The old site kept the courier keys in side tables; fill only what is still empty. */
    private function couriers(): void
    {
        $fill = function (string $code, ?string $key, ?string $secret, array $settings) {
            $row = DB::table('couriers')->where('code', $code)->first();
            if (! $row || (string) $row->api_key !== '' || (string) $key === '' || (string) $secret === '') {
                return;
            }
            $changes = ['api_key' => $key, 'api_secret' => $secret];
            if ($settings !== []) {
                $changes['settings'] = json_encode(array_filter($settings, fn ($v) => (string) $v !== ''), JSON_UNESCAPED_UNICODE);
            }
            DB::table('couriers')->where('id', $row->id)->update($changes);
        };
        $raw = DB::table('courier_provider_settings')->where('provider', 'steadfast')->value('credentials');
        $c = is_string($raw) ? (json_decode($raw, true) ?: []) : [];
        $fill('steadfast', $c['api_key'] ?? null, $c['secret_key'] ?? $c['api_secret'] ?? null, []);
        if ($p = DB::table('pathao_settings')->first()) {
            $fill('pathao', $p->client_id ?? null, $p->client_secret ?? null,
                ['username' => $p->username ?? '', 'password' => $p->password ?? '', 'store_id' => (string) ($p->manual_store_id ?? '')]);
        }
    }

    private function setting(string $key): ?array
    {
        $v = json_decode((string) DB::table('site_settings')->where('key', $key)->value('value'), true);

        return is_array($v) ? $v : null;
    }

    private function put(string $key, array $value): void
    {
        $row = DB::table('site_settings')->where('key', $key)->first();
        if ($row) {
            Rows::updateOne('site_settings', (array) $row, ['value' => $value]);
        } else {
            Rows::insert('site_settings', ['key' => $key, 'value' => $value]);
        }
    }
}
