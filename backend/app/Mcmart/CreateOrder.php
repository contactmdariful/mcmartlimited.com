<?php

namespace App\Mcmart;

use App\Support\Background;
use App\Support\Courier\CourierHistory;
use App\Support\Db\Rows;
use App\Support\Sms\OrderNotifier;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Port of MC Mart's create-order-secure and its decision engine. The rules and their order are MC Mart's:
 * server-side pricing → block list → one active order per phone → courier history (a phone with no delivery
 * history cannot order; only a super admin may place it) → full advance for a 0% record → advance below the
 * rating threshold → rating under 20 blocked → order limit → OTP token → insert.
 *
 * @return array{0: int, 1: array} HTTP status and body, exactly as the storefront expects them.
 */
final class CreateOrder
{
    private const ACTIVE = ['pending', 'confirmed', 'processing', 'hold', 'shipped'];

    private const COUNTED = ['pending', 'confirmed', 'processing', 'hold', 'shipped', 'delivered'];

    private const UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    private const MSG_ACTIVE = 'আপনার একটি অর্ডার প্রসেসে আছে। ডেলিভারি শেষ না হওয়া পর্যন্ত নতুন অর্ডার করা যাবে না।';

    public static function phone(mixed $raw): string
    {
        $d = preg_replace('/\D/', '', is_scalar($raw) ? (string) $raw : '');
        if (str_starts_with($d, '880')) {
        } elseif (str_starts_with($d, '0')) {
            $d = '880'.substr($d, 1);
        } elseif (strlen($d) === 10) {
            $d = '880'.$d;
        }

        return preg_match('/^8801[3-9]\d{8}$/', $d) ? $d : '';
    }

    private static function fail(string $error, string $code, array $extra = []): array
    {
        // Business errors answer 200 with success:false, as the storefront expects.
        return [200, ['success' => false, 'error' => $error, 'code' => $code] + $extra];
    }

    private static function text(mixed $v, int $max = 500): ?string
    {
        return is_scalar($v) && trim((string) $v) !== '' ? mb_substr((string) $v, 0, $max) : null;
    }

    private static function log(array $row): void
    {
        try {
            Rows::insert('fraud_check_logs', $row);
        } catch (\Throwable) {
            Log::error('MC_FRAUD_LOG_E01');
        }
    }

    private static function blockEvent(array $who, array $row): void
    {
        try {
            Rows::insert('security_block_events', ['endpoint' => 'create-order-secure'] + $row + $who);
        } catch (\Throwable) {
            Log::error('MC_BLOCK_EVENT_E01');
        }
    }

    public static function run(array $body, ?string $ip, ?string $userAgent, bool $superAdmin): array
    {
        $phone = self::phone($body['phone'] ?? null);
        $name = is_string($body['name'] ?? null) ? trim($body['name']) : '';
        $address = is_string($body['address'] ?? null) ? trim($body['address']) : '';
        if ($phone === '') {
            return self::fail('সঠিক বাংলাদেশী ফোন নম্বর দিন (01XXXXXXXXX)', 'INVALID_PHONE');
        }
        if (mb_strlen($name) < 2 || mb_strlen($name) > 200) {
            return self::fail('নাম লিখুন', 'INVALID_NAME');
        }
        if (mb_strlen($address) < 10 || mb_strlen($address) > 1000) {
            return self::fail('সম্পূর্ণ ঠিকানা দিন', 'INVALID_ADDRESS');
        }
        $items = $body['items'] ?? null;
        if (! is_array($items) || $items === [] || ! array_is_list($items)) {
            return self::fail('অর্ডার আইটেম পাওয়া যায়নি', 'NO_ITEMS');
        }
        if (! is_numeric($body['total'] ?? null) || $body['total'] < 0) {
            return self::fail('অর্ডার টোটাল ভুল', 'BAD_TOTAL');
        }
        $device = self::text($body['device_id'] ?? null, 200);
        $device = $device === null ? null : trim($device);

        // ── Server-side pricing: browser prices are never trusted ──
        $priced = self::price($body, $items);
        if (isset($priced['error'])) {
            return $priced['error'];
        }
        ['items' => $lines, 'subtotal' => $subtotal, 'shipping' => $shipping, 'total' => $total, 'zone' => $zone, 'sample' => $sample] = $priced;

        $who = ['ip_address' => $ip, 'device_id' => $device, 'phone' => $phone, 'user_agent' => $userAgent];
        $logBase = ['phone' => $phone, 'ip_address' => $ip, 'user_agent' => $userAgent];

        // ── 1. Block list ──
        $fingerprint = self::text($body['device_fingerprint'] ?? null, 200);
        $candidates = array_filter(['phone' => [$phone], 'ip' => $ip ? [$ip] : [], 'device' => array_values(array_filter([$device, $fingerprint]))]);
        $match = DB::table('blocked_entries')
            ->where(function ($q) use ($candidates) {
                foreach ($candidates as $type => $values) {
                    $q->orWhere(fn ($q) => $q->whereRaw('COALESCE(type, entry_type) = ?', [$type])->whereIn('value', $values));
                }
            })
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now('UTC')->format('Y-m-d H:i:s.u')))
            ->first(['id', 'value', 'type', 'entry_type', 'reason']);
        $blockedCustomer = DB::table('customers')->where('phone', $phone)->where('is_blocked', 1)->exists();
        if ($match || $blockedCustomer) {
            $type = $match ? ($match->type ?? $match->entry_type) : 'phone';
            self::blockEvent($who, ['reason' => $type === 'ip' ? 'IP_BLOCKED' : ($type === 'device' ? 'DEVICE_BLOCKED' : 'PHONE_BLOCKED'),
                'security_block_status' => 'BLOCKED', 'matched_value' => $match->value ?? $phone, 'matched_type' => $type,
                'blocked_entry_id' => $match->id ?? null, 'circuit_state' => 'closed']);
            self::log($logBase + ['customer_type' => 'blocked', 'action_taken' => 'blocked', 'blocked_reason' => ($match->reason ?? null) ?: "blocked_$type"]);

            return [403, ['success' => false, 'error' => 'BLOCKED_USER', 'message' => 'আপনার ডিভাইস বা IP ব্লক করা হয়েছে']];
        }

        // ── 2. One active order per phone ──
        if ($active = self::activeOrder($phone)) {
            self::blockEvent($who, ['reason' => 'ACTIVE_ORDER_EXISTS', 'security_block_status' => 'ACTIVE_ORDER_EXISTS', 'matched_type' => 'phone',
                'matched_value' => $phone, 'failure_reason' => "existing_order_id={$active->id};order_number={$active->order_number};status={$active->status}", 'circuit_state' => 'closed']);
            self::log($logBase + ['customer_type' => 'duplicate_active', 'action_taken' => 'blocked', 'blocked_reason' => 'active_order_'.$active->status]);

            return [409, ['success' => false, 'error' => 'ACTIVE_ORDER_EXISTS', 'message' => self::MSG_ACTIVE]];
        }

        // ── 3. Courier delivery history ──
        [, $rate] = CourierCheck::full($phone, $total, $shipping);
        if (($rate['success'] ?? null) !== true) {
            $c = DB::table('fraud_check_cache')->where('phone', $phone)->first(['rating', 'total_deliveries', 'successful_deliveries']);
            $rate = $c && (int) $c->total_deliveries > 0
                ? ['rating' => (float) $c->rating, 'totalDeliveries' => (int) $c->total_deliveries, 'successfulDeliveries' => (int) $c->successful_deliveries, 'isFallback' => false]
                : ['isFallback' => true];
            if (! $rate['isFallback']) {
                $rate += AdvanceDecision::compute($rate['rating'], $rate['totalDeliveries'], false, $total, $shipping);
            }
        }
        $totalOrders = (int) ($rate['totalDeliveries'] ?? 0);
        $delivered = (int) ($rate['successfulDeliveries'] ?? 0);
        $rating = $rate['rating'] ?? null;
        $threshold = $rate['thresholdPercentage'] ?? 60;
        $successRate = $totalOrders > 0 ? (int) round($delivered / $totalOrders * 100) : 0;
        $engineRisk = $rating !== null ? max(0, 100 - $rating) : 0;
        $stats = ['success_rate' => $successRate, 'threshold' => $threshold, 'total_orders' => $totalOrders, 'delivered_orders' => $delivered];

        // ── 4. Decision table ──
        $isNew = ($rate['isFallback'] ?? false) === true || $totalOrders === 0;
        $advanceType = null;
        $requireAdvance = false;
        if ($isNew && ! $superAdmin) {
            self::log($logBase + ['customer_type' => 'new', 'action_taken' => 'blocked', 'blocked_reason' => 'new_customer_not_allowed']);

            return [403, ['success' => false, 'error' => 'NEW_CUSTOMER_NOT_ALLOWED', 'message' => 'নতুন কাস্টমার অর্ডার করতে পারবেন না। আগে টিমের সাথে যোগাযোগ করুন।']];
        }
        if ($isNew) {
            $customerType = 'new';
        } elseif ($delivered === 0) {
            $customerType = 'risky_zero';
            $requireAdvance = true;
            $advanceType = 'full';
        } elseif (($rate['requiresAdvancePayment'] ?? false) === true) {
            $customerType = 'low';
            $requireAdvance = true;
            $advanceType = $rate['advancePaymentType'] ?? 'shipping';
        } else {
            $customerType = 'good';
        }
        if ($engineRisk > 80) {
            self::log($logBase + $stats + ['customer_type' => 'blocked', 'action_taken' => 'blocked', 'blocked_reason' => "high_risk_score=$engineRisk"]);

            return [403, ['success' => false, 'error' => 'BLOCKED_USER', 'message' => 'আপনার ডিভাইস বা IP ব্লক করা হয়েছে']];
        }
        $gateway = ($rate['gatewayConfigured'] ?? true) !== false;
        $advance = ! $requireAdvance ? 0 : max(0, (int) round($advanceType === 'full' ? $total : $shipping));
        if ($requireAdvance && ! $gateway) {
            self::log($logBase + $stats + ['customer_type' => $customerType, 'action_taken' => 'gateway_missing', 'advance_required' => true, 'advance_amount' => $advance]);

            return [200, ['success' => false, 'error' => 'BLOCKED_USER', 'message' => 'অগ্রিম পেমেন্ট প্রয়োজন কিন্তু পেমেন্ট গেটওয়ে কনফিগার নেই। আমাদের হটলাইনে কল করুন।']];
        }
        if ($sample && $requireAdvance) {
            self::log($logBase + ['customer_type' => $customerType, 'action_taken' => 'blocked', 'blocked_reason' => 'sample_requires_manual_eligibility_review']);

            return self::fail('এই স্যাম্পল অফারে অগ্রিম পেমেন্ট নেওয়া হয় না। আপনার ডেলিভারি যাচাইয়ের জন্য কল সেন্টারে যোগাযোগ করুন।', 'SAMPLE_ELIGIBILITY_REVIEW');
        }

        // ── 5. Order limit (site_settings order_limit_config) ──
        $limit = AdvanceDecision::setting('order_limit_config');
        if (($limit['is_enabled'] ?? null) !== false) {
            $max = (int) ($limit['max_orders'] ?? $limit['max_orders_per_24h'] ?? $limit['max_per_phone_24h'] ?? 3);
            $hours = (int) ($limit['time_window_hours'] ?? 24);
            if ($max > 0 && $hours > 0) {
                $recent = DB::table('orders')->where('customer_phone', $phone)->where('is_deleted', 0)->whereIn('status', self::COUNTED)
                    ->where('created_at', '>=', now('UTC')->subHours($hours)->format('Y-m-d H:i:s.u'))->count();
                if ($recent >= $max) {
                    self::log($logBase + ['customer_type' => 'blocked', 'action_taken' => 'rate_limited', 'blocked_reason' => "$recent orders in last {$hours}h (limit $max)"]);

                    return self::fail('এই নাম্বার দিয়ে নির্ধারিত সময়ের মধ্যে অর্ডার করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।', 'ORDER_LIMIT_EXCEEDED',
                        ['retry_after_seconds' => max(60, $hours * 3600)]);
                }
            }
        }

        // ── 6. OTP token (only for a new customer who has one) ──
        $otpRow = null;
        if ($customerType === 'new' && ! empty($body['otp_token']) && is_string($body['otp_token'])) {
            $otpRow = DB::table('otp_verifications')->where('token_hash', hash('sha256', trim($body['otp_token'])))->first(['id', 'phone', 'expires_at', 'consumed_at']);
            if (! $otpRow || $otpRow->phone !== $phone || $otpRow->consumed_at || $otpRow->expires_at <= now('UTC')->format('Y-m-d H:i:s.u')) {
                return self::fail('OTP ভেরিফিকেশন মেয়াদ শেষ। আবার OTP নিন।', 'OTP_INVALID');
            }
        }

        // Customer record (same rules as the old "upsert" call; never blocks the order)
        $customerId = null;
        try {
            [, $up] = CourierHistory::handle(['action' => 'upsert', 'phone' => $phone, 'name' => $name, 'address' => $address]);
            $customerId = $up['customerId'] ?? null;
        } catch (\Throwable) {
            Log::error('MC_CUSTOMER_UPSERT_E01');
        }

        // ── 7. Insert, one checkout at a time per phone ──
        $orderId = (string) Str::uuid();
        // MC Mart's order number format: SM-<milliseconds in base 36>
        $number = 'SM-'.strtoupper(base_convert((string) (int) floor(microtime(true) * 1000), 10, 36));
        $attr = is_array($body['attribution'] ?? null) ? $body['attribution'] : [];
        $row = self::orderRow($body, $attr, compact('orderId', 'number', 'customerId', 'name', 'phone', 'address', 'zone', 'shipping', 'subtotal',
            'total', 'device', 'ip', 'userAgent', 'requireAdvance', 'advance', 'customerType', 'successRate', 'threshold', 'sample'));

        $lock = 'mc:'.md5('order_slot:'.$phone);
        if ((int) DB::scalar('SELECT GET_LOCK(?, 20)', [$lock]) !== 1) {
            return [500, ['error' => 'অর্ডার তৈরি করা যায়নি। আবার চেষ্টা করুন।', 'code' => 'ORDER_INSERT_FAILED']];
        }
        try {
            if (self::activeOrder($phone)) {
                self::log($logBase + ['customer_type' => 'duplicate_active', 'action_taken' => 'blocked', 'blocked_reason' => 'active_order_race']);

                return [409, ['success' => false, 'error' => 'ACTIVE_ORDER_EXISTS', 'message' => self::MSG_ACTIVE]];
            }
            DB::transaction(function () use ($row, $lines, $otpRow) {
                $score = OrderRisk::score($row);
                Rows::insert('orders', array_filter($row + ['risk_score' => $score, 'is_flagged' => $score >= 50], fn ($v) => $v !== null));
                foreach ($lines as $line) {
                    Rows::insert('order_items', ['order_id' => $row['id']] + $line);
                }
                if ($otpRow) {
                    DB::table('otp_verifications')->where('id', $otpRow->id)->update(['consumed_at' => now('UTC')->format('Y-m-d H:i:s.u')]);
                }
            });
        } catch (\Throwable $e) {
            Log::error('MC_ORDER_INSERT_E01', ['error' => \App\Support\Import\SafeError::message($e)]);

            return [500, ['error' => 'অর্ডার তৈরি করা যায়নি। আবার চেষ্টা করুন।', 'code' => 'ORDER_INSERT_FAILED']];
        } finally {
            DB::scalar('SELECT RELEASE_LOCK(?)', [$lock]);
        }

        Background::run('MC_ORDER_NOTIFY_E01', fn () => OrderNotifier::handle(['order_id' => $orderId, 'new_status' => 'pending', 'order_created' => true], true));
        Background::run('MC_ORDER_ATTRIBUTION_E01', fn () => Attribution::afterOrder($row, $body, $attr, $lines));
        Background::run('MC_ORDER_LOG_E01', fn () => self::log($logBase + $stats + ['customer_type' => $customerType,
            'action_taken' => $requireAdvance ? 'require_advance' : 'allowed', 'advance_required' => $requireAdvance,
            'advance_amount' => $requireAdvance ? $advance : null, 'otp_required' => false, 'otp_satisfied' => $otpRow ? true : null,
            'order_id' => $orderId, 'metadata' => ['advance_type' => $advanceType]]));

        return [200, ['success' => true, 'order_id' => $orderId, 'order_number' => $number, 'customer_type' => $customerType,
            'success_rate' => $successRate, 'threshold' => $threshold, 'requires_advance_payment' => $requireAdvance,
            'advance_amount' => $advance, 'advance_type' => $advanceType, 'gateway_configured' => $gateway]];
    }

    private static function activeOrder(string $phone): ?object
    {
        return DB::table('orders')->where('customer_phone', $phone)->where('is_deleted', 0)->whereIn('status', self::ACTIVE)
            ->first(['id', 'order_number', 'status']);
    }

    /** @return array{error?: array, items?: list<array>, subtotal?: float, shipping?: float, total?: float, zone?: ?string, sample?: ?object} */
    private static function price(array $body, array $items): array
    {
        $ids = array_values(array_filter(array_map(fn ($i) => is_array($i) && is_string($i['product_id'] ?? null) && preg_match(self::UUID, $i['product_id']) ? strtolower($i['product_id']) : null, $items)));
        $products = DB::table('products')->whereIn('id', $ids)
            ->get(['id', 'slug', 'price', 'cost_price', 'name', 'name_en', 'is_active', 'is_landing_product', 'free_shipping', 'metadata'])->keyBy('id');
        $isSample = fn (object $p) => (json_decode((string) $p->metadata, true)['offer_type'] ?? null) === 'FREE_SAMPLE';
        $wants = ($body['offer_type'] ?? null) === 'FREE_SAMPLE';
        if (! $wants && $products->contains($isSample)) {
            return ['error' => self::fail('স্যাম্পল অর্ডারের জন্য স্যাম্পল পেজ ব্যবহার করুন।', 'SAMPLE_FLOW_REQUIRED')];
        }
        if ($wants) {
            $one = count($items) === 1 && is_array($items[0]) && (int) ($items[0]['quantity'] ?? 0) === 1 && empty($items[0]['product_price']);
            if (! $one || empty($body['device_id'])) {
                return ['error' => self::fail('স্যাম্পল অর্ডারের তথ্য সঠিকভাবে পূরণ করুন।', 'VALIDATION_ERROR')];
            }
            $product = $products->first();
            if (! $product || $product->slug !== SampleOffer::SLUG) {
                return ['error' => self::fail('স্যাম্পল অফার এখন পাওয়া যাচ্ছে না। কল সেন্টারে যোগাযোগ করুন।', 'SAMPLE_UNAVAILABLE')];
            }
            $charge = SampleOffer::deliveryCharge($product);
            if (is_string($charge)) {
                return ['error' => self::fail($charge, 'SAMPLE_UNAVAILABLE')];
            }
            if ((float) ($body['subtotal'] ?? -1) !== 0.0 || (float) ($body['shipping_cost'] ?? -1) !== (float) $charge
                || (float) $body['total'] !== (float) $charge || ! empty($body['free_shipping'])) {
                return ['error' => self::fail('ডেলিভারি চার্জ পরিবর্তিত হয়েছে। পেজটি আবার খুলুন।', 'SAMPLE_PRICE_CHANGED')];
            }

            return ['items' => [['product_id' => $product->id, 'product_name' => 'PROSTA GENIX PLUS Sample', 'product_price' => 0, 'quantity' => 1, 'total' => 0, 'cost_price' => 0]],
                'subtotal' => 0, 'shipping' => $charge, 'total' => $charge, 'zone' => 'outside_dhaka', 'sample' => $product];
        }

        if (count($items) > 20) {
            return ['error' => self::fail('অর্ডার আইটেম সঠিক নয়', 'BAD_ITEMS')];
        }
        $lines = [];
        $subtotal = 0;
        $allFree = true;
        foreach ($items as $it) {
            $q = is_array($it) && is_numeric($it['quantity'] ?? null) ? $it['quantity'] + 0 : null;
            if ($q === null || floor($q) != $q || $q < 1 || $q > 50) {
                return ['error' => self::fail('পরিমাণ সঠিক নয়', 'BAD_ITEMS')];
            }
            $p = $products->get(strtolower((string) ($it['product_id'] ?? '')));
            if (! $p || ! $p->is_active) {
                return ['error' => self::fail('পণ্যটি এখন পাওয়া যাচ্ছে না।', 'PRODUCT_UNAVAILABLE')];
            }
            $price = max(0, (float) $p->price);
            $subtotal += $price * $q;
            $allFree = $allFree && (bool) $p->free_shipping;
            $lines[] = ['product_id' => $p->id, 'product_name' => $p->name_en ?: ($p->name ?: 'Product'), 'product_price' => $price,
                'quantity' => (int) $q, 'total' => $price * $q, 'cost_price' => max(0, (float) $p->cost_price)];
        }
        $zone = ($body['shipping_zone'] ?? null) === 'inside_dhaka' ? 'inside_dhaka' : 'outside_dhaka';
        $shipping = 0;
        if (! $allFree) {
            $v = AdvanceDecision::setting('shipping_rates')[$zone] ?? null;
            $shipping = is_int($v) || is_float($v) ? max(0, $v) : ($zone === 'inside_dhaka' ? 60 : 120);
        }
        $total = $subtotal + $shipping;
        foreach (['subtotal' => $subtotal, 'shipping_cost' => $shipping, 'total' => $total] as $k => $v) {
            if (! is_numeric($body[$k] ?? null) || abs($body[$k] - $v) > 0.5) {
                return ['error' => self::fail('দাম বা ডেলিভারি চার্জ পরিবর্তিত হয়েছে। পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।', 'PRICE_CHANGED')];
            }
        }

        return ['items' => $lines, 'subtotal' => $subtotal, 'shipping' => $shipping, 'total' => $total,
            'zone' => $allFree ? 'inside_dhaka' : $zone, 'sample' => null];
    }

    private static function orderRow(array $body, array $attr, array $v): array
    {
        $lc = fn (string $k) => mb_strtolower((string) self::text($attr[$k] ?? null));
        $get = fn (string $k) => self::text($attr[$k] ?? null, 500);
        $fbAd = $get('fbclid') || $get('fbc') || str_contains($lc('utm_source'), 'facebook');
        $source = $fbAd ? 'facebook' : match (true) {
            $lc('utm_source') === 'google' => 'google',
            $lc('utm_source') === 'tiktok' => 'tiktok',
            $get('utm_source') !== null || $get('referrer') !== null => 'referral',
            default => 'direct',
        };
        $mobile = preg_match('/mobile|iphone|android/i', (string) $v['userAgent']) === 1;
        $medium = $fbAd ? ($mobile ? 'facebook_mobile' : 'facebook_desktop') : ($lc('utm_medium') === 'cpc' ? 'cpc' : 'organic');
        $pageId = self::text($body['landing_page_id'] ?? null, 36);

        return [
            'id' => $v['orderId'], 'order_number' => $v['number'], 'customer_id' => $v['customerId'],
            'customer_name' => $v['name'], 'customer_phone' => $v['phone'], 'customer_email' => self::text($body['email'] ?? null, 200),
            'customer_address' => $v['address'], 'shipping_district' => self::text($body['district'] ?? null, 100), 'shipping_area' => self::text($body['area'] ?? null, 100),
            'shipping_zone' => $v['zone'], 'shipping_cost' => $v['shipping'], 'subtotal' => $v['subtotal'], 'total' => $v['total'],
            'discount_amount' => 0, 'paid_amount' => 0, 'due_amount' => $v['total'], 'payment_status' => 'unpaid', 'status' => 'pending',
            'is_deleted' => false, 'status_locked' => false, 'notes' => self::text($body['notes'] ?? null, 2000),
            'device_id' => $v['device'], 'ip_address' => $v['ip'], 'user_agent' => self::text($v['userAgent'], 500),
            'requires_advance_payment' => $v['requireAdvance'], 'advance_payment_status' => $v['requireAdvance'] ? 'pending' : 'not_required',
            'advance_payment_amount' => $v['requireAdvance'] ? $v['advance'] : null, 'advance_payment' => $v['advance'],
            'payment_method' => $v['requireAdvance'] ? 'advance_partial' : 'cod',
            'fbp' => $get('fbp'), 'fbc' => $get('fbc'), 'utm_source' => $get('utm_source'), 'utm_medium' => $get('utm_medium'), 'utm_campaign' => $get('utm_campaign'),
            'attribution_data' => $attr ?: new \stdClass,
            'purchase_event_id' => 'purchase:'.$v['number'], 'purchase_event_status' => 'pending',
            'landing_page_id' => $pageId && preg_match(self::UUID, $pageId) ? $pageId : null,
            'source' => $v['sample'] ? 'free_sample' : (self::text($body['source'] ?? null, 100) ?: 'landing'),
            'order_source' => 'website_checkout', 'traffic_source' => $source, 'traffic_medium' => $medium, 'campaign_name' => $get('utm_campaign'),
            'metadata' => ($v['sample'] ? ['offer_type' => 'FREE_SAMPLE', 'sample_product_id' => $v['sample']->id, 'delivery_charge' => $v['shipping']] : []) + [
                'created_via' => 'create-order-secure', 'customer_type' => $v['customerType'], 'success_rate' => $v['successRate'],
                'threshold' => $v['threshold'], 'otp_required' => false,
                'source_attribution' => ['order_source' => 'website_checkout', 'attribution_source' => 'matched_by_checkout',
                    'landing_page_slug' => self::text($body['landing_page_slug'] ?? null, 120), 'product_slug' => self::text($body['product_slug'] ?? null, 120),
                    'campaign_name' => $get('utm_campaign'), 'adset_name' => $get('utm_content'), 'ad_name' => $get('utm_term'),
                    'fbclid' => $get('fbclid'), 'fbp' => $get('fbp'), 'fbc' => $get('fbc')],
            ],
        ];
    }
}
