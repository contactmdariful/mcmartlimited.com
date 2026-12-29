<?php

namespace App\Mcmart\Functions;

use App\Functions\EdgeFunction;
use App\Mcmart\CreateOrder;
use App\Support\Db\Rows;
use App\Support\Meta\MetaCapi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

/**
 * MC Mart's visitor record: which ad brought a visitor who then pressed the call button, so an order taken on
 * the phone can be matched to that visit. Actions: track_visit, track_call_click (also sends Meta "Contact"),
 * link_phone. Recorded values are only ever added to, never overwritten.
 */
final class VisitorAttributionFunction extends EdgeFunction
{
    private const SESSION = '/^vs_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    private const FIELDS = ['fbp', 'fbc', 'fbclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
        'landing_page_url', 'event_source_url', 'campaign_id', 'adset_id', 'ad_id', 'referrer', 'user_agent'];

    public function handle(Request $request, string $subpath): Response
    {
        $b = json_decode($request->getContent(), true);
        $action = is_array($b) ? ($b['action'] ?? null) : null;
        if (! in_array($action, ['track_visit', 'track_call_click', 'link_phone'], true)) {
            return $this->json(['error' => 'unknown_action'], 400);
        }
        $text = fn ($v, int $max = 500) => is_scalar($v) && (string) $v !== '' ? mb_substr((string) $v, 0, $max) : null;
        $session = (string) $text($b['session_id'] ?? null, 128);
        if (strlen($session) < 8) {
            return $this->json(['error' => 'session_id_required'], 400);
        }
        $phone = CreateOrder::phone($b['customer_phone'] ?? null) ?: null;
        if ($action === 'link_phone') {
            if ($phone && preg_match(self::SESSION, $session)) {
                DB::table('visitor_attributions')->where('session_id', $session)->whereNull('customer_phone')
                    ->update(['customer_phone' => $phone, 'last_seen_at' => now('UTC')->format('Y-m-d H:i:s.u')]);
            }

            return $this->json(['success' => true]);
        }

        $a = is_array($b['attribution'] ?? null) ? $b['attribution'] : [];
        $row = [];
        foreach (self::FIELDS as $f) {
            $row[$f] = $text($a[$f] ?? null, str_ends_with($f, '_url') || $f === 'referrer' ? 1000 : 255);
        }
        $row['user_agent'] ??= $text($request->userAgent(), 400);
        $row['event_source_url'] ??= $row['landing_page_url'];
        $ua = strtolower((string) $row['user_agent']);
        $row += [
            'ip_address' => $this->clientIp($request),
            'device_type' => $ua === '' ? null : (preg_match('/ipad|tablet/', $ua) ? 'tablet' : (preg_match('/mobile|iphone|android/', $ua) ? 'mobile' : 'desktop')),
            'landing_page_slug' => $text($b['landing_page_slug'] ?? null, 190),
            'product_id' => $text($b['product_id'] ?? null, 36),
            'product_slug' => $text($b['product_slug'] ?? null, 190),
            'product_name' => $text($b['product_name'] ?? null, 255),
        ];
        $call = $action === 'track_call_click';
        $now = now('UTC')->format('Y-m-d H:i:s.u');
        $patch = array_filter($row, fn ($v) => $v !== null && $v !== '') + ['last_seen_at' => $now];
        if ($phone) {
            $patch['customer_phone'] = $phone;
        }
        $button = $text($b['button_location'] ?? null, 100);
        $clicked = $text($b['clicked_phone_number'] ?? null, 30);
        if ($call) {
            $patch += array_filter(['call_clicked' => true, 'call_clicked_at' => $now, 'clicked_phone_number' => $clicked,
                'call_button_location' => $button, 'last_call_button_location' => $button], fn ($v) => $v !== null);
        }
        try {
            $existing = DB::table('visitor_attributions')->where('session_id', $session)->first();
            if (! $existing) {
                Rows::insert('visitor_attributions', ['session_id' => $session, 'first_seen_at' => $now] + $patch);
            } elseif (preg_match(self::SESSION, $session)) {
                $safe = [];
                foreach ($patch as $k => $v) {
                    if (in_array($k, ['last_seen_at', 'call_clicked', 'call_clicked_at', 'last_call_button_location'], true)
                        || ($existing->{$k} ?? null) === null || $existing->{$k} === '') {
                        $safe[$k] = $v;
                    }
                }
                DB::table('visitor_attributions')->where('id', $existing->id)->update($safe);
            }
        } catch (\Throwable $e) {
            Log::warning('MC_VISITOR_SAVE_FAILED', ['error' => $e->getMessage()]);
        }
        if (! $call) {
            return $this->json(['success' => true, 'action' => $action]);
        }

        $eventId = $text($b['event_id'] ?? null, 100) ?? "call_click:$session:".time();
        $sent = false;
        try {
            [$status] = MetaCapi::send([
                'event_name' => 'Contact', 'event_id' => $eventId, 'event_time' => time(), 'event_source_url' => $row['landing_page_url'],
                'user_data' => array_filter(['fbp' => $row['fbp'], 'fbc' => $row['fbc'], 'ph' => $phone, 'country' => 'bd']),
                'custom_data' => array_filter(['currency' => 'BDT', 'content_type' => 'product', 'content_ids' => $row['product_id'] ? [$row['product_id']] : null,
                    'content_name' => $row['product_name'] ?: ($row['landing_page_slug'] ?: 'call_button'), 'button_location' => $button]),
            ], $row['ip_address'], $row['user_agent']);
            $sent = $status === 200;
        } catch (\Throwable $e) {
            Log::warning('MC_CALL_CONTACT_FAILED', ['error' => $e->getMessage()]);
        }
        try {
            $log = array_intersect_key($row, array_flip(['landing_page_slug', 'product_slug', 'product_id', 'fbclid', 'fbc', 'fbp', 'utm_source',
                'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'campaign_id', 'adset_id', 'ad_id', 'event_source_url', 'user_agent', 'ip_address']));
            Rows::insert('call_click_events', array_filter($log + ['session_id' => $session, 'phone_number' => $clicked, 'normalized_phone' => $phone,
                'button_location' => $button, 'event_id' => $eventId, 'meta_contact_sent' => $sent], fn ($v) => $v !== null));
        } catch (\Throwable $e) {
            Log::warning('MC_CALL_LOG_FAILED', ['error' => $e->getMessage()]);
        }

        return $this->json(['success' => true, 'action' => $action]);
    }
}
