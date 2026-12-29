<?php

namespace App\Mcmart;

use Illuminate\Support\Facades\DB;

/** MC Mart's computeAdvancePaymentDecision() (check-courier-history), settings from site_settings. */
final class AdvanceDecision
{
    private const MIN_DELIVERIES = 3;

    public static function setting(string $key): array
    {
        $v = json_decode((string) DB::table('site_settings')->where('key', $key)->value('value'), true);

        return is_array($v) ? $v : [];
    }

    public static function compute(int|float $rating, int $totalDeliveries, bool $isFallback, int|float $orderTotal, int|float $shippingCost): array
    {
        $cfg = self::setting('advance_payment_config');
        $pg = self::setting('payment_gateway');
        $threshold = $cfg['threshold_percentage'] ?? $cfg['rating_threshold'] ?? 60;
        $type = ($cfg['payment_type'] ?? null) === 'full' ? 'full' : 'shipping';
        $gateway = ($pg['is_enabled'] ?? null) === true && is_string($pg['uddoktapay_api_key'] ?? null) && $pg['uddoktapay_api_key'] !== '';
        $none = ['requiresAdvancePayment' => false, 'advancePaymentType' => null, 'advancePaymentAmount' => 0,
            'thresholdPercentage' => $threshold, 'gatewayConfigured' => $gateway];
        if (($cfg['is_enabled'] ?? null) === false || $isFallback || $totalDeliveries < self::MIN_DELIVERIES || $rating >= $threshold) {
            return $none;
        }
        $amount = max(0, (int) round($type === 'full' ? $orderTotal : $shippingCost));

        return ['requiresAdvancePayment' => $amount > 0, 'advancePaymentType' => $type, 'advancePaymentAmount' => $amount] + $none;
    }
}
