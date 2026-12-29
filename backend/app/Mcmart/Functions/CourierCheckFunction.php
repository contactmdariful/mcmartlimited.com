<?php

namespace App\Mcmart\Functions;

use App\Functions\EdgeFunction;
use App\Mcmart\CourierCheck;
use App\Mcmart\CreateOrder;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** MC Mart's check-courier-history as the checkout calls it: the coarse verdict only (staff get the details). */
final class CourierCheckFunction extends EdgeFunction
{
    public function handle(Request $request, string $subpath): Response
    {
        $b = json_decode($request->getContent(), true);
        $b = is_array($b) ? $b : [];
        if (! empty($b['warmup'])) {
            return $this->json(['ok' => true]);
        }
        if (($b['action'] ?? null) === 'upsert') {
            return $this->json(['success' => false], 403);
        }
        // Only real mobile numbers reach the paid courier lookup.
        $phone = CreateOrder::phone($b['phone'] ?? null);
        if ($phone === '') {
            return $this->json(['success' => false, 'message' => 'Phone number required'], 400);
        }
        [$status, $out] = CourierCheck::full($phone, (float) ($b['orderTotal'] ?? 0), (float) ($b['shippingCost'] ?? 0));
        $user = str_starts_with((string) $request->header('Authorization'), 'Bearer ') ? $request->user() : null;
        $staff = $user !== null && array_intersect($user->access()->roles, self::STAFF_ROLES) !== [];

        return $this->json($staff ? $out : CourierCheck::publicView($out), $status);
    }
}
