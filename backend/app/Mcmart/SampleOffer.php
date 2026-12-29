<?php

namespace App\Mcmart;

/** MC Mart's free-sample offer (_shared/sample-offer.ts): delivery charge only. */
final class SampleOffer
{
    public const SLUG = 'prosta-genix-plus-free-sample';

    /** The delivery charge, or a string explaining why the offer cannot be ordered. */
    public static function deliveryCharge(object $product): int|float|string
    {
        $meta = json_decode((string) ($product->metadata ?? ''), true) ?: [];
        $rate = $meta['delivery_charge'] ?? null;
        if ($product->slug !== self::SLUG || ! $product->is_active || ! $product->is_landing_product || (float) $product->price !== 0.0
            || ($meta['offer_type'] ?? null) !== 'FREE_SAMPLE' || ($meta['delivery_scope'] ?? null) !== 'nationwide') {
            return 'Sample offer is unavailable. Please contact the call center.';
        }
        if (! (is_int($rate) || is_float($rate)) || $rate < 0) {
            return 'Sample delivery charge is not configured. Please contact the call center.';
        }

        return $rate;
    }
}
