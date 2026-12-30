<?php

namespace Tests\Feature;

use App\Support\Rest\TableMeta;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

/** MC Mart's order rules (app/Mcmart), as the storefront calls them. */
class McStorefrontTest extends TestCase
{
    use RefreshDatabase;

    private string $product;

    /** @var array<string, array{0: int, 1: int}> phone => [delivered, cancelled] the courier service knows */
    private array $history = [];

    private array $gateway = [];

    protected function setUp(): void
    {
        parent::setUp();
        TableMeta::flush();
        DB::table('storefront_revision')->insertOrIgnore(['id' => 1, 'rev' => 1]);
        $this->product = (string) Str::uuid();
        DB::table('products')->insert(['id' => $this->product, 'name' => 'Capsule', 'name_en' => 'Capsule', 'slug' => 'capsule', 'price' => 1000, 'is_landing_product' => 1]);
        $this->setting('fraud_check_config', ['is_enabled' => true, 'bdcourier_api_key' => 'k', 'bdcourier_enabled' => true]);
        $this->setting('advance_payment_config', ['is_enabled' => true, 'payment_type' => 'shipping', 'threshold_percentage' => 60]);
        $this->setting('payment_gateway', ['is_enabled' => true, 'uddoktapay_api_key' => 'k']);
        $this->setting('order_limit_config', ['is_enabled' => true, 'max_orders' => 1, 'time_window_hours' => 72]);
        $this->setting('shipping_rates', ['inside_dhaka' => 60, 'outside_dhaka' => 120]);
        Http::fake(function ($request) {
            if (str_contains($request->url(), 'pay.test')) {
                return Http::response($this->gateway, 200);
            }
            if (! str_contains($request->url(), 'bdcourier')) {
                return Http::response([], 200);
            }
            [$ok, $bad] = $this->history['880'.substr($request['phone'], 1)] ?? [0, 0];

            return Http::response(['status' => 'success', 'data' => ['pathao' => ['name' => 'Pathao', 'success_parcel' => $ok, 'cancelled_parcel' => $bad]]]);
        });
    }

    private function setting(string $key, array $value): void
    {
        DB::table('site_settings')->where('key', $key)->delete();
        DB::table('site_settings')->insert(['id' => (string) Str::uuid(), 'key' => $key, 'value' => json_encode($value)]);
    }

    private function fn(string $name, array $body)
    {
        $this->app['auth']->forgetGuards();

        return $this->call('POST', "/functions/v1/$name", [], [], [], ['CONTENT_TYPE' => 'application/json', 'REMOTE_ADDR' => '198.51.100.7',
            'HTTP_USER_AGENT' => 'Mozilla/5.0 (Android) Mobile'], json_encode($body));
    }

    private function order(string $phone, array $over = [])
    {
        return $this->fn('mc-create-order', $over + ['name' => 'Rahim', 'phone' => $phone, 'address' => 'House 1, Road 2, Mirpur, Dhaka',
            'subtotal' => 1000, 'shipping_cost' => 120, 'total' => 1120, 'shipping_zone' => 'outside_dhaka', 'device_id' => 'device-'.$phone,
            'items' => [['product_id' => $this->product, 'product_name' => 'x', 'product_price' => 1, 'quantity' => 1]],
            'attribution' => ['fbclid' => 'abc', 'utm_source' => 'facebook']]);
    }

    public function test_a_customer_with_a_good_record_orders_cash_on_delivery(): void
    {
        $this->history['8801712345678'] = [9, 1];
        $r = $this->order('01712345678')->assertOk()->assertJson(['success' => true, 'customer_type' => 'good', 'requires_advance_payment' => false]);
        $this->assertMatchesRegularExpression('/^SM-[0-9A-Z]+$/', $r->json('order_number'));
        $o = DB::table('orders')->where('id', $r->json('order_id'))->first();
        $this->assertSame(['8801712345678', 'pending', '1120.00', 'cod', 'facebook', 'not_required'],
            [$o->customer_phone, $o->status, $o->total, $o->payment_method, $o->traffic_source, $o->advance_payment_status]);
        $this->assertNotNull($o->customer_id);
        $this->assertSame(1, DB::table('order_items')->where('order_id', $o->id)->count());
        $this->assertSame(1, DB::table('order_attribution_snapshot')->where('order_id', $o->id)->count());
        $this->assertSame('dead', DB::table('meta_sync_queue')->where('order_id', $o->id)->value('status'));

        // one active order per phone
        $this->order('01712345678')->assertStatus(409)->assertJson(['error' => 'ACTIVE_ORDER_EXISTS']);
        // after delivery the order limit (1 per 72 h) still holds
        DB::table('orders')->where('id', $o->id)->update(['status' => 'delivered']);
        $this->order('01712345678')->assertOk()->assertJson(['success' => false, 'code' => 'ORDER_LIMIT_EXCEEDED']);
    }

    public function test_a_weak_record_pays_the_delivery_charge_and_a_zero_record_is_blocked(): void
    {
        $this->history['8801712345671'] = [2, 2];
        $this->order('01712345671')->assertOk()->assertJson(['success' => true, 'customer_type' => 'low', 'requires_advance_payment' => true,
            'advance_amount' => 120, 'advance_type' => 'shipping']);
        // nothing delivered: rating 0 → risk 100 → blocked (as on the old site)
        $this->history['8801712345672'] = [0, 4];
        $this->order('01712345672')->assertStatus(403)->assertJson(['error' => 'BLOCKED_USER']);
    }

    public function test_new_blocked_and_tampered_checkouts_are_refused(): void
    {
        $this->order('01712345673')->assertStatus(403)->assertJson(['error' => 'NEW_CUSTOMER_NOT_ALLOWED']);
        $this->history['8801712345674'] = [5, 0];
        $this->order('01712345674', ['total' => 10, 'subtotal' => 10, 'shipping_cost' => 0])->assertOk()->assertJson(['code' => 'PRICE_CHANGED']);
        DB::table('blocked_entries')->insert(['id' => (string) Str::uuid(), 'type' => 'phone', 'value' => '8801712345674']);
        $this->order('01712345674')->assertStatus(403)->assertJson(['error' => 'BLOCKED_USER']);
        $this->assertSame(0, DB::table('orders')->count());
    }

    public function test_the_public_rating_answer_hides_the_counts(): void
    {
        $this->history['8801712345675'] = [1, 3];
        $this->fn('mc-courier-check', ['phone' => '01712345675', 'orderTotal' => 1120, 'shippingCost' => 120])->assertOk()
            ->assertJson(['customerType' => 'low', 'advancePaymentAmount' => 120])->assertJsonMissingPath('totalDeliveries')->assertJsonMissingPath('courierData');
    }

    public function test_an_unfinished_form_becomes_an_incomplete_order_and_is_cleared_by_the_real_one(): void
    {
        $this->history['8801712345676'] = [5, 0];
        $body = ['action' => 'save', 'phone' => '01712345676', 'name' => 'Karim', 'address' => 'Mirpur 10, Dhaka', 'device_id' => 'device-01712345676',
            'cart_data' => [['productId' => $this->product, 'quantity' => 1]], 'shipping_zone' => 'outside_dhaka'];
        $this->fn('mc-abandoned-checkout', $body)->assertOk()->assertJson(['success' => true]);
        $this->assertSame(1, DB::table('orders')->where('status', 'abandoned')->where('is_deleted', 0)->count());
        $this->order('01712345676')->assertOk()->assertJson(['success' => true]);
        $this->assertSame(0, DB::table('orders')->where('status', 'abandoned')->where('is_deleted', 0)->count());
    }

    public function test_the_checkout_otp_gives_a_one_time_token(): void
    {
        $this->setting('sms_config', ['is_enabled' => true, 'api_key' => 'k', 'sender_id' => 's']);
        Http::swap(new \Illuminate\Http\Client\Factory);
        Http::fake(['*' => Http::response(['response_code' => 202])]);
        $this->fn('mc-customer-auth', ['action' => 'send-otp', 'phone' => '01712345677'])->assertOk()->assertJson(['success' => true]);
        $code = DB::table('customer_otps')->where('phone', '8801712345677')->value('otp');
        $this->fn('mc-customer-auth', ['action' => 'verify-otp', 'phone' => '01712345677', 'otp' => '000000'])->assertStatus(400);
        $r = $this->fn('mc-customer-auth', ['action' => 'verify-otp', 'phone' => '01712345677', 'otp' => $code])->assertOk();
        $this->assertNotEmpty($r->json('session.access_token'));
        $this->assertSame(hash('sha256', $r->json('otp_token')), DB::table('otp_verifications')->value('token_hash'));
    }

    public function test_tracking_shows_details_only_with_the_phone_digits(): void
    {
        $this->history['8801712345676'] = [9, 1];
        $this->order('01712345676')->assertOk();
        $number = DB::table('orders')->value('order_number');
        $this->fn('mc-track-order', ['order_number' => $number])->assertStatus(400);
        $this->fn('mc-track-order', ['order_number' => $number, 'phone_last_4' => '0000'])->assertOk()->assertJson(['orders' => []]);
        $this->fn('mc-track-order', ['order_number' => $number, 'phone_last_4' => '5676'])->assertOk()->assertJsonPath('orders.0.order_number', $number);
        $r = $this->fn('mc-track-order', ['phone' => '01712345676'])->assertOk()->assertJson(['limited' => true]);
        $this->assertArrayNotHasKey('customer_address', $r->json('orders.0'));
    }

    public function test_the_storefront_gets_no_secret_settings_after_finalize(): void
    {
        $this->setting('meta_tracking_config', ['pixel_id' => '123456', 'capi_access_token' => 'very-secret', 'server_capi_enabled' => true]);
        $this->setting('payment_gateway', ['is_enabled' => true, 'is_sandbox' => false, 'uddoktapay_api_key' => 'gateway-secret']);
        $this->artisan('mcmart:finalize')->assertExitCode(0);
        $this->artisan('mcmart:finalize')->assertExitCode(0);
        $body = $this->getJson('/rest/v1/site_settings?select=key,value', ['apikey' => 'public-anon-key'])->assertOk()->getContent();
        $this->assertStringContainsString('payment_gateway_public', $body);
        $this->assertStringNotContainsString('very-secret', $body);
        $this->assertStringNotContainsString('gateway-secret', $body);
        $config = $this->postJson('/rest/v1/rpc/get_public_tracking_config', [])->assertOk();
        $config->assertJsonPath('meta.pixel_id', '123456');
        $this->assertStringNotContainsString('very-secret', $config->getContent());
        $this->assertStringContainsString('very-secret', (string) DB::table('site_settings')->where('key', 'meta_tracking_secrets')->value('value'));
    }

    public function test_the_visitor_record_keeps_the_first_values(): void
    {
        $session = 'vs_11111111-2222-3333-4444-555555555555';
        $this->fn('mc-visitor-attribution', ['action' => 'track_visit', 'session_id' => $session, 'attribution' => ['fbclid' => 'first']])->assertOk();
        $this->fn('mc-visitor-attribution', ['action' => 'track_call_click', 'session_id' => $session, 'attribution' => ['fbclid' => 'second'], 'clicked_phone_number' => '01700000000'])->assertOk();
        $row = DB::table('visitor_attributions')->where('session_id', $session)->first();
        $this->assertSame('first', $row->fbclid);
        $this->assertSame(1, (int) $row->call_clicked);
        $this->assertSame(1, DB::table('call_click_events')->count());
    }

    public function test_finalize_moves_the_courier_keys(): void
    {
        DB::table('couriers')->updateOrInsert(['code' => 'steadfast'], ['id' => (string) Str::uuid(), 'name' => 'Steadfast', 'slug' => 'steadfast-mc', 'is_active' => 1, 'api_key' => null]);
        DB::table('courier_provider_settings')->insert(['id' => (string) Str::uuid(), 'provider' => 'steadfast', 'credentials' => json_encode(['api_key' => 'k1', 'secret_key' => 's1'])]);
        $this->artisan('mcmart:finalize')->assertExitCode(0);
        $c = DB::table('couriers')->where('code', 'steadfast')->first();
        $this->assertSame(['k1', 's1'], [$c->api_key, $c->api_secret]);
    }

    public function test_advance_payment_stays_successful_when_the_webhook_came_first(): void
    {
        DB::table('site_settings')->updateOrInsert(['key' => 'payment_gateway'], ['id' => (string) Str::uuid(),
            'value' => json_encode(['is_enabled' => true, 'uddoktapay_api_key' => 'k', 'uddoktapay_api_url' => 'https://pay.test/api'])]);
        $id = (string) Str::uuid();
        DB::table('orders')->insert(['id' => $id, 'order_number' => 'SM-PAY1', 'customer_name' => 'R', 'customer_phone' => '01712345678',
            'customer_address' => 'Mirpur 10, Dhaka', 'subtotal' => 1000, 'total' => 1060, 'requires_advance_payment' => 1, 'advance_payment_amount' => 100]);
        DB::table('payments')->insert(['id' => (string) Str::uuid(), 'order_id' => $id, 'amount' => 100, 'method' => 'uddoktapay', 'transaction_id' => 'INV1', 'status' => 'pending']);
        $this->gateway = ['status' => 'COMPLETED', 'amount' => '100', 'metadata' => ['order_id' => $id]];

        $this->postJson('/functions/v1/uddoktapay?action=webhook', ['status' => 'COMPLETED', 'invoice_id' => 'INV1', 'metadata' => ['order_id' => $id]])->assertOk();
        $this->assertSame('paid', DB::table('orders')->where('id', $id)->value('payment_status'));
        $this->postJson('/functions/v1/uddoktapay', ['action' => 'verify', 'invoice_id' => 'INV1'])
            ->assertOk()->assertJsonPath('success', true)->assertJsonPath('order_number', 'SM-PAY1');
    }
}
