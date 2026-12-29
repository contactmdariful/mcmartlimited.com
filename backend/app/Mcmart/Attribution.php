<?php

namespace App\Mcmart;

use App\Support\Db\Rows;
use Illuminate\Support\Facades\DB;

/** What MC Mart saves after an order: the attribution snapshot and the (record-only) Purchase queue row. */
final class Attribution
{
    public static function afterOrder(array $order, array $body, array $attr, array $lines): void
    {
        $fields = ['fbclid', 'fbp', 'fbc', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'landing_url', 'referrer', 'user_agent', 'ip_address', 'session_id'];
        $session = is_string($body['session_id'] ?? null) ? mb_substr($body['session_id'], 0, 100) : null;
        $find = fn (string $column, string $value, int $days) => DB::table('ad_attribution_events')->where($column, $value)
            ->where('occurred_at', '>=', now('UTC')->subDays($days)->format('Y-m-d H:i:s.u'))->orderByDesc('occurred_at')->first($fields);
        $from = 'none';
        $found = null;
        if ($session && ($found = $find('session_id', $session, 3650))) {
            $from = 'session_id';
        }
        if (! $found && ($found = $find('phone', $order['customer_phone'], 30))) {
            $from = 'phone';
        }
        if (! $found && ! empty($attr['fbclid']) && is_string($attr['fbclid']) && ($found = $find('fbclid', $attr['fbclid'], 7))) {
            $from = 'fbclid';
        }
        $pick = fn (string $k) => $found->{$k} ?? (is_string($attr[$k] ?? null) ? mb_substr($attr[$k], 0, 1000) : null);
        $url = ($found->landing_url ?? null) ?: ($attr['landing_page_url'] ?? $attr['event_source_url'] ?? null);
        $url = is_string($url) ? mb_substr($url, 0, 2000) : null;

        Rows::insert('order_attribution_snapshot', array_filter([
            'order_id' => $order['id'], 'order_number' => $order['order_number'], 'session_id' => ($found->session_id ?? null) ?: $session,
            'phone' => $order['customer_phone'], 'fbclid' => $pick('fbclid'), 'fbp' => $pick('fbp'), 'fbc' => $pick('fbc'),
            'utm_source' => $pick('utm_source'), 'utm_medium' => $pick('utm_medium'), 'utm_campaign' => $pick('utm_campaign'),
            'utm_content' => $pick('utm_content'), 'utm_term' => $pick('utm_term'), 'landing_url' => $url,
            'referrer' => ($found->referrer ?? null) ?: (is_string($attr['referrer'] ?? null) ? $attr['referrer'] : null),
            'user_agent' => ($found->user_agent ?? null) ?: $order['user_agent'], 'ip_address' => ($found->ip_address ?? null) ?: $order['ip_address'],
            'subtotal' => $order['subtotal'], 'discount' => max(0, $order['subtotal'] + $order['shipping_cost'] - $order['total']),
            'shipping' => $order['shipping_cost'], 'total' => $order['total'], 'currency' => 'BDT', 'status_at_snapshot' => 'pending',
            'attribution_resolved_from' => $from, 'product_ids' => array_values(array_unique(array_column($lines, 'product_id'))),
            'snapshot_payload' => ['attribution' => $attr ?: new \stdClass, 'resolved' => $found, 'resolved_from' => $from],
        ], fn ($v) => $v !== null));

        // Record only (status "dead"): Meta Purchase is sent only when staff confirm the order.
        Rows::insert('meta_sync_queue', [
            'order_id' => $order['id'], 'event_name' => 'Purchase', 'event_id' => 'purchase-record:'.$order['id'], 'status' => 'dead',
            'last_error' => 'purchase_sent_on_confirm_only',
            'payload' => ['event_source_url' => $url, 'fbc' => $pick('fbc'), 'fbp' => $pick('fbp'), 'fbclid' => $pick('fbclid'),
                'utm_source' => $pick('utm_source'), 'utm_medium' => $pick('utm_medium'), 'utm_campaign' => $pick('utm_campaign'),
                'customer' => ['phone' => $order['customer_phone'], 'name' => $order['customer_name'], 'email' => $order['customer_email'],
                    'ip' => $order['ip_address'], 'user_agent' => $order['user_agent']],
                'value' => $order['total'], 'currency' => 'BDT',
                'contents' => array_map(fn ($l) => ['id' => $l['product_id'], 'quantity' => $l['quantity'], 'item_price' => $l['product_price']], $lines)],
        ]);
    }
}
