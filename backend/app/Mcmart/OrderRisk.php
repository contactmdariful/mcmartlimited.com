<?php

namespace App\Mcmart;

use Illuminate\Support\Facades\DB;

/** MC Mart's compute_order_risk() trigger: the score and flag staff see on a new website order. */
final class OrderRisk
{
    public static function score(array $order): int
    {
        $score = 0;
        $phone = $order['customer_phone'];
        $cust = DB::table('customers')->where('phone', $phone)->first(['total_orders', 'cancelled_orders', 'returned_orders']);
        $cancelled = (int) ($cust->cancelled_orders ?? 0);
        $totalOrders = (int) ($cust->total_orders ?? 0);
        $score += $cancelled >= 2 ? 25 : ($cancelled === 1 ? 10 : 0);
        $score += (int) ($cust->returned_orders ?? 0) >= 1 ? 20 : 0;
        if ($totalOrders >= 3 && $cancelled / $totalOrders >= 0.5) {
            $score += 15;
        }
        $dayAgo = now('UTC')->subDay()->format('Y-m-d H:i:s.u');
        $blocked = fn (string $type, string $value) => DB::table('blocked_entries')->where('value', $value)
            ->whereRaw('COALESCE(type, entry_type) = ?', [$type])
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now('UTC')->format('Y-m-d H:i:s.u')))->exists();
        if ($ip = $order['ip_address'] ?? null) {
            $n = DB::table('orders')->where('ip_address', $ip)->where('created_at', '>', $dayAgo)->count();
            $score += $n >= 3 ? 20 : ($n === 2 ? 10 : 0);
            if (DB::table('orders')->where('ip_address', $ip)->where('status', 'cancelled')->count() >= 2) {
                $score += 15;
            }
            $score += $blocked('ip', $ip) ? 35 : 0;
        }
        if (($device = $order['device_id'] ?? null) && DB::table('orders')->where('device_id', $device)->where('created_at', '>', $dayAgo)->count() >= 3) {
            $score += 15;
        }
        $score += $blocked('phone', $phone) ? 40 : 0;
        $c = DB::table('fraud_check_cache')->where('phone', $phone)->first(['rating', 'total_deliveries']);
        if ($c && $c->rating !== null && (int) $c->total_deliveries >= 3) {
            $score += $c->rating < 30 ? 30 : ($c->rating < 50 ? 15 : 0);
        }
        if (mb_strlen(trim((string) $order['customer_address'])) < 10) {
            $score += 10;
        }
        if ($totalOrders >= 2) {
            $avg = (float) DB::table('orders')->where('customer_phone', $phone)->whereIn('status', ['delivered', 'confirmed'])->avg('total');
            if ($avg > 0 && $order['total'] > $avg * 5) {
                $score += 10;
            }
        }

        return min(100, $score);
    }
}
