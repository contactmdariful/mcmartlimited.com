<?php

namespace App\Support\Import;

/**
 * What the old MC Mart database has beyond the ChinaStoreBD schema (database/schema/mcmart.json,
 * generated from the Supabase catalog). Every table and column there has a home here, so the copy
 * loses nothing.
 */
final class McMartSchema
{
    private static ?array $data = null;

    public static function data(): array
    {
        return self::$data ??= json_decode(file_get_contents(dirname(__DIR__, 3).'/database/schema/mcmart.json'), true, flags: JSON_THROW_ON_ERROR);
    }

    /** @return list<string> tables only MC Mart has */
    public static function newTables(): array
    {
        return array_keys(self::data()['new']);
    }

    /** @return list<string> columns (new tables and added ones) that hold JSON */
    public static function jsonColumns(string $table): array
    {
        $cols = self::data()['new'][$table]['columns'] ?? self::data()['add'][$table] ?? [];

        return array_values(array_map(fn ($c) => $c[0], array_filter($cols, fn ($c) => $c[1] === 'json')));
    }

    /**
     * ChinaStoreBD columns whose value lives under another name in MC Mart: table => column => Postgres expression.
     * Used by both the import and the verification.
     */
    public static function aliases(): array
    {
        return [
            // Old drafts must not look new to the recovery jobs (no messages for old carts).
            'abandoned_checkouts' => [
                'expires_at' => "(created_at + interval '24 hours')",
                'status' => "(case when converted_order_id is not null or recovered then 'converted' when created_at > now() - interval '24 hours' then 'pending' else 'expired' end)",
                'notified' => 'true',
            ],
            'footer_settings' => ['created_at' => 'updated_at'],
            // a well-formed (version 4 shaped) id from the key: MariaDB's uuid type refuses arbitrary hex
            'permissions' => ['id' => "(substr(md5(key),1,8)||'-'||substr(md5(key),9,4)||'-4'||substr(md5(key),14,3)||'-8'||substr(md5(key),18,3)||'-'||substr(md5(key),21,12))"],
            'blocked_entries' => ['created_by' => 'blocked_by'],
            'payments' => ['method' => 'payment_method'],
            'customer_otps' => ['otp' => 'otp_code', 'is_used' => '(verified_at is not null)'],
            'coupons' => ['value' => 'discount_value', 'min_subtotal' => 'coalesce(min_order_amount, 0)', 'ends_at' => 'expires_at', 'used_count' => 'usage_count'],
            'static_pages' => ['title_en' => 'title', 'content_en' => 'content', 'is_active' => 'is_published', 'meta_title_en' => 'meta_title', 'meta_description_en' => 'meta_description'],
            'sms_logs' => ['sms_type' => 'type'],
            'couriers' => ['settings' => 'config'],
            'sizes' => ['sort_order' => 'display_order'],
        ];
    }

    /** @return list<string> columns that are Postgres arrays in MC Mart (stored here as JSON) */
    public static function arrayColumns(string $table): array
    {
        return array_values(self::data()['arrays'][$table] ?? []);
    }

    /**
     * The Postgres expression that fills a MySQL column, or null when MC Mart has nothing for it.
     *
     * @param  list<string>  $sourceColumns
     */
    public static function expression(string $table, string $column, array $sourceColumns): ?string
    {
        if (in_array($column, $sourceColumns, true)) {
            return in_array($column, self::data()['arrays'][$table] ?? [], true) ? "to_jsonb(\"$column\")::text" : "\"$column\"";
        }

        return self::aliases()[$table][$column] ?? null;
    }
}
