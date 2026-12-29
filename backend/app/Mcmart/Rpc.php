<?php

namespace App\Mcmart;

use App\Support\Db\Rows;
use Illuminate\Support\Facades\DB;

/** The read-only database functions MC Mart's storefront calls, returning what they returned on Supabase. */
final class Rpc
{
    public static function sections(mixed $productId): array
    {
        return DB::table('landing_page_sections')->where('product_id', is_string($productId) ? $productId : '')->where('is_active', 1)
            ->orderBy('sort_order')->get(['id', 'product_id', 'section_type', 'title', 'content', 'sort_order', 'is_active'])
            ->map(fn ($s) => Rows::json('landing_page_sections', $s))->all();
    }

    public static function productBySlug(mixed $slug): ?array
    {
        $p = DB::table('products')->where('slug', is_string($slug) ? $slug : '')->where('is_active', 1)->where('is_landing_product', 1)->first();

        return $p ? self::product($p) : null;
    }

    public static function homepageProduct(): ?array
    {
        $landing = fn () => DB::table('products')->where('is_active', 1)->where('is_landing_product', 1);
        $chosen = DB::table('landing_settings')->whereNotNull('homepage_product_id')->value('homepage_product_id');
        $p = ($chosen ? $landing()->where('id', $chosen)->first() : null)
            ?? $landing()->orderByRaw('display_order is null, display_order')->orderByDesc('created_at')->first();

        return $p ? self::product($p) : null;
    }

    public static function fraudCheckEnabled(): ?bool
    {
        $v = AdvanceDecision::setting('fraud_check_config');

        return DB::table('site_settings')->where('key', 'fraud_check_config')->exists() ? (bool) ($v['is_enabled'] ?? true) : null;
    }

    /** Only the values the browser needs; the access tokens stay on the server. */
    public static function trackingConfig(): array
    {
        $meta = AdvanceDecision::setting('meta_tracking_config');
        $google = AdvanceDecision::setting('google_tracking_config');
        $tiktok = (AdvanceDecision::setting('tracking_hub')['tiktok'] ?? null);

        return [
            'meta' => $meta ? [
                'pixel_id' => $meta['pixel_id'] ?? null,
                'browser_pixel_enabled' => (bool) ($meta['browser_pixel_enabled'] ?? false),
                'server_capi_enabled' => (bool) ($meta['server_capi_enabled'] ?? false),
                'debug_enabled' => (bool) ($meta['debug_enabled'] ?? false),
                'test_event_code' => null,
                'site_url' => $meta['site_url'] ?? null,
            ] : null,
            'google' => $google ? [
                'gtm_container_id' => $google['gtm_container_id'] ?? null, 'gtm_enabled' => (bool) ($google['gtm_enabled'] ?? false),
                'ga4_measurement_id' => $google['ga4_measurement_id'] ?? null, 'google_ads_id' => $google['google_ads_id'] ?? null,
                'enabled' => (bool) ($google['enabled'] ?? false), 'debug_enabled' => (bool) ($google['debug_enabled'] ?? false),
            ] : null,
            'tiktok' => is_array($tiktok) ? ['pixel_id' => $tiktok['pixel_id'] ?? null, 'enabled' => (bool) ($tiktok['enabled'] ?? false)] : null,
        ];
    }

    private static function product(object $p): array
    {
        $row = Rows::json('products', $p);
        unset($row['cost_price'], $row['extra_cost']);
        $row['images'] = DB::table('product_images')->where('product_id', $p->id)->orderBy('sort_order')->get(['image_url', 'alt_text', 'sort_order'])
            ->map(fn ($i) => ['image_url' => $i->image_url, 'alt_text' => $i->alt_text, 'sort_order' => (int) $i->sort_order])->all();

        return $row;
    }
}
