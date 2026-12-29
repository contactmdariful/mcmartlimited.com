<?php

namespace App\Mcmart\Functions;

use App\Functions\AbandonedCheckout;
use App\Functions\EdgeFunction;
use App\Mcmart\AdvanceDecision;
use App\Mcmart\CreateOrder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

/**
 * The storefront's unfinished-order capture (save / cleanup), stored by the same code as ChinaStoreBD's
 * capture, so it shows under "incomplete orders" in the admin.
 */
final class AbandonedCheckoutFunction extends EdgeFunction
{
    public function handle(Request $request, string $subpath): Response
    {
        $b = json_decode($request->getContent(), true);
        $b = is_array($b) ? $b : [];
        $device = is_string($b['device_id'] ?? null) ? mb_substr(trim($b['device_id']), 0, 200) : '';
        $phone = CreateOrder::phone($b['phone'] ?? null);
        $action = $b['action'] ?? null;
        if ($device === '' || $phone === '' || ! in_array($action, ['save', 'cleanup'], true)) {
            return $this->json(['success' => false, 'message' => 'Invalid request'], 400);
        }
        if ($action === 'cleanup') {
            return $this->forward(['action' => 'cleanup', 'phone' => $phone, 'device_id' => $device], $request);
        }
        $limit = AdvanceDecision::setting('order_limit_config');
        if (($limit['is_enabled'] ?? null) !== false) {
            $recent = DB::table('orders')->where('customer_phone', $phone)->where('is_deleted', 0)->whereNotIn('status', ['cancelled', 'abandoned'])
                ->where('created_at', '>=', now('UTC')->subHours((int) (($limit['time_window_hours'] ?? 0) ?: 24))->format('Y-m-d H:i:s.u'))->count();
            if ($recent >= (int) (($limit['max_orders'] ?? 0) ?: 1)) {
                return $this->json(['success' => true, 'skipped' => true]);
            }
        }
        $cart = [];
        foreach (is_array($b['cart_data'] ?? null) ? array_slice($b['cart_data'], 0, 20) : [] as $item) {
            $id = is_array($item) ? ($item['productId'] ?? $item['product_id'] ?? null) : null;
            $p = is_string($id) ? DB::table('products')->where('id', $id)->where('is_active', 1)->first(['id', 'name', 'name_en', 'price']) : null;
            $q = (int) ($item['quantity'] ?? 0);
            if ($p && $q >= 1 && $q <= 50) {
                $cart[] = ['productId' => $p->id, 'productName' => $p->name_en ?: ($p->name ?: 'Product'), 'price' => (float) $p->price, 'quantity' => $q];
            }
        }
        if ($cart === []) {
            return $this->json(['success' => false, 'message' => 'Invalid cart data'], 400);
        }
        // One draft per visitor, number and day, so typing more updates the same row.
        $h = md5("$device|$phone|".now('Asia/Dhaka')->format('Y-m-d'));
        $draft = substr($h, 0, 8).'-'.substr($h, 8, 4).'-4'.substr($h, 13, 3).'-8'.substr($h, 17, 3).'-'.substr($h, 20, 12);
        $attr = is_array($b['attribution'] ?? null) ? $b['attribution'] : [];

        return $this->forward([
            'action' => 'capture', 'draft_id' => $draft, 'name' => $b['name'] ?? '', 'phone' => $phone, 'address' => $b['address'] ?? '',
            'device_id' => $device, 'cart_data' => $cart, 'shipping_zone' => ($b['shipping_zone'] ?? null) === 'inside_dhaka' ? 'inside_dhaka' : 'outside_dhaka',
            'meta_context' => array_filter(['fbp' => $attr['fbp'] ?? null, 'fbc' => $attr['fbc'] ?? null, 'fbclid' => $attr['fbclid'] ?? null,
                'event_source_url' => $attr['event_source_url'] ?? $attr['landing_page_url'] ?? null]),
        ], $request);
    }

    private function forward(array $body, Request $request): Response
    {
        $inner = Request::create($request->getRequestUri(), 'POST', [], [], [], $request->server->all(), json_encode($body));

        return app(AbandonedCheckout::class)->handle($inner, '');
    }
}
