<?php

namespace App\Mcmart\Functions;

use App\Functions\EdgeFunction;
use App\Mcmart\CreateOrder;
use App\Support\Db\Rows;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

/**
 * MC Mart's order tracking. An order number needs the last 3-4 digits of the order's phone; a phone number
 * alone shows order status and amounts only (no name, address, items or courier code).
 */
final class TrackOrderFunction extends EdgeFunction
{
    private const COLUMNS = ['id', 'order_number', 'status', 'created_at', 'updated_at', 'customer_name', 'customer_address',
        'subtotal', 'shipping_cost', 'discount_amount', 'total', 'payment_status', 'tracking_code', 'courier_name'];

    private const LIMITED = ['id', 'order_number', 'status', 'created_at', 'updated_at', 'subtotal', 'shipping_cost',
        'discount_amount', 'total', 'payment_status', 'courier_name'];

    public function handle(Request $request, string $subpath): Response
    {
        if (! $request->isMethod('POST')) {
            return $this->json(['error' => 'Method not allowed'], 405);
        }
        $in = json_decode($request->getContent(), true);
        $in = is_array($in) ? $in : [];
        $number = is_string($in['order_number'] ?? null) ? trim($in['order_number']) : '';
        $phone = is_string($in['phone'] ?? null) ? trim($in['phone']) : '';
        if ($number === '' && $phone === '') {
            return $this->json(['error' => 'Phone number or Order ID is required'], 400);
        }
        $q = DB::table('orders')->where('is_deleted', 0)->orderByDesc('created_at');
        if ($number !== '') {
            $last = preg_replace('/\D/', '', is_scalar($in['phone_last_4'] ?? null) ? (string) $in['phone_last_4'] : '');
            if (strlen($last) < 3 || strlen($last) > 4) {
                return $this->json(['error' => 'Enter the last 4 digits of the phone number used for this order'], 400);
            }
            $orders = $q->where('order_number', $number)->get()
                ->filter(fn ($o) => str_ends_with(preg_replace('/\D/', '', (string) $o->customer_phone), $last))->values();
        } else {
            $normalized = CreateOrder::phone($phone);
            if ($normalized === '') {
                return $this->json(['error' => 'Invalid phone number'], 400);
            }
            $orders = $q->where('customer_phone', $normalized)->get();
        }
        if ($orders->isEmpty()) {
            return $this->json(['orders' => []]);
        }
        $pick = function (object $o, array $cols): array {
            $row = Rows::json('orders', $o);
            $out = [];
            foreach ($cols as $c) {
                $out[$c] = $row[$c] ?? null;
            }

            return $out;
        };
        if ($number === '') {
            return $this->json(['orders' => $orders->map(fn ($o) => $pick($o, self::LIMITED) + ['items' => [], 'limited' => true])->all(), 'limited' => true]);
        }
        $items = DB::table('order_items')->whereIn('order_id', $orders->pluck('id'))->orderBy('created_at')->orderBy('id')->get();
        $images = [];
        foreach (DB::table('product_images')->whereIn('product_id', $items->pluck('product_id')->filter()->unique()->values())
            ->orderBy('sort_order')->get(['product_id', 'image_url']) as $img) {
            $images[$img->product_id] ??= $img->image_url;
        }

        return $this->json(['orders' => $orders->map(fn ($o) => $pick($o, self::COLUMNS) + ['items' => $items->where('order_id', $o->id)->values()
            ->map(function ($i) use ($images) {
                $row = Rows::json('order_items', $i);
                $out = [];
                foreach (['id', 'order_id', 'product_id', 'product_name', 'product_price', 'quantity', 'size', 'total'] as $c) {
                    $out[$c] = $row[$c] ?? null;
                }
                $out['image_url'] = $images[$i->product_id] ?? null;

                return $out;
            })->all()])->all()]);
    }
}
