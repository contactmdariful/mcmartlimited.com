<?php

namespace App\Mcmart;

use App\Support\Courier\CourierHistory;

/**
 * MC Mart's check-courier-history answer: the shared delivery-record lookup (bdcourier → Pathao/RedX →
 * own orders, cached) plus MC Mart's advance-payment decision. Staff see everything; the public checkout
 * only sees the coarse verdict (new / good / low and the advance).
 */
final class CourierCheck
{
    /** @return array{0: int, 1: array} */
    public static function full(string $phone, int|float $orderTotal = 0, int|float $shippingCost = 0): array
    {
        [$status, $body] = CourierHistory::handle(['phone' => $phone]);
        if (($body['success'] ?? null) !== true) {
            return [$status, $body];
        }
        $total = (int) ($body['totalDeliveries'] ?? 0);
        $fallback = ($body['source'] ?? null) === 'new_customer' || $total === 0;
        $body['isFallback'] = $fallback;

        return [$status, $body + AdvanceDecision::compute($body['rating'] ?? 0, $total, $fallback, $orderTotal, $shippingCost)];
    }

    public static function publicView(array $body): array
    {
        if (($body['success'] ?? null) !== true) {
            return array_filter(['success' => false, 'message' => isset($body['error_code']) ? ($body['message'] ?? null) : null,
                'error_code' => $body['error_code'] ?? null], fn ($v) => $v !== null);
        }
        $new = ($body['source'] ?? null) === 'new_customer' || ($body['isFallback'] ?? null) === true || (int) ($body['totalDeliveries'] ?? 0) === 0;
        $advance = ! $new && ($body['requiresAdvancePayment'] ?? null) === true;

        return ['success' => true, 'customerType' => $new ? 'new' : ($advance ? 'low' : 'good'), 'source' => $new ? 'new_customer' : 'courier',
            'isFallback' => $new, 'requiresAdvancePayment' => $advance,
            'advancePaymentType' => $advance ? ($body['advancePaymentType'] ?? null) : null,
            'advancePaymentAmount' => $advance ? ($body['advancePaymentAmount'] ?? 0) : 0,
            'thresholdPercentage' => $body['thresholdPercentage'] ?? null, 'gatewayConfigured' => $body['gatewayConfigured'] ?? null];
    }
}
