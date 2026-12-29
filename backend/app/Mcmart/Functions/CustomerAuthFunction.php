<?php

namespace App\Mcmart\Functions;

use App\Functions\CustomerAuth;
use App\Functions\EdgeFunction;
use App\Mcmart\CreateOrder;
use App\Support\Auth\GoTrue;
use App\Support\Db\Rows;
use App\Support\Sms\BulkSmsBd;
use App\Support\Sms\OrderNotifier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

/** MC Mart's checkout OTP (customer-auth: send-otp / verify-otp), including the one-time order token. */
final class CustomerAuthFunction extends EdgeFunction
{
    public function handle(Request $request, string $subpath): Response
    {
        $b = json_decode($request->getContent(), true);
        $b = is_array($b) ? $b : [];
        $config = OrderNotifier::setting('sms_config') ?: [];

        return match ($b['action'] ?? null) {
            'send-otp' => $this->send($b, $request, $config),
            'verify-otp' => $this->verify($b, $request, $config),
            default => $this->json(['error' => 'Invalid action'], 400),
        };
    }

    private function audit(string $phone, string $action, string $outcome, Request $request): void
    {
        try {
            Rows::insert('otp_audit_logs', ['phone' => $phone ?: '(invalid)', 'action' => $action, 'outcome' => $outcome,
                'ip_address' => $this->clientIp($request), 'user_agent' => mb_substr((string) $request->userAgent(), 0, 500), 'metadata' => new \stdClass]);
        } catch (\Throwable) {
            Log::error('MC_OTP_AUDIT_E01');
        }
    }

    private function send(array $b, Request $request, array $config): Response
    {
        $phone = CreateOrder::phone($b['phone'] ?? null);
        if ($phone === '') {
            $this->audit('', 'send', 'invalid_phone', $request);

            return $this->json(['error' => 'সঠিক বাংলাদেশী ফোন নম্বর দিন (01XXXXXXXXX)'], 400);
        }
        $recent = DB::table('customer_otps')->where('phone', $phone)->where('created_at', '>=', now('UTC')->subMinutes(10)->format('Y-m-d H:i:s.u'))->count();
        if ($recent >= (($config['otp_max_requests'] ?? 0) ?: 3)) {
            $this->audit($phone, 'send', 'rate_limited', $request);

            return $this->json(['error' => 'অনেকবার OTP রিকোয়েস্ট হয়েছে। ১০ মিনিট পর আবার চেষ্টা করুন।'], 429);
        }
        $otp = (string) random_int(100000, 999999);
        $row = Rows::insert('customer_otps', ['phone' => $phone, 'otp' => $otp, 'otp_code' => $otp, 'is_used' => false, 'attempts' => 0,
            'expires_at' => now('UTC')->addMinutes((int) (($config['otp_expiry_minutes'] ?? 0) ?: 5))->format('Y-m-d H:i:s.u')]);
        $message = ($config['language'] ?? 'bn') === 'en'
            ? "MC Mart: Your verification code is $otp. Valid for 5 minutes. Do not share."
            : "MC Mart: আপনার ভেরিফিকেশন কোড {$otp}। ৫ মিনিটের জন্য বৈধ। কাউকে শেয়ার করবেন না।";
        $sent = ! empty($config['is_enabled'])
            && BulkSmsBd::send($phone, $message, (string) ($config['api_key'] ?? ''), (string) ($config['sender_id'] ?? ''), false)['success'];
        if (! $sent) {
            DB::table('customer_otps')->where('id', $row['id'])->delete();
            $this->audit($phone, 'send', 'sms_failed', $request);

            return $this->json(['success' => false, 'fallback' => true, 'error' => 'SMS পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন অথবা কল সেন্টারে কল করুন।']);
        }
        $this->audit($phone, 'send', 'success', $request);

        return $this->json(['success' => true, 'sent' => true]);
    }

    private function verify(array $b, Request $request, array $config): Response
    {
        $phone = CreateOrder::phone($b['phone'] ?? null);
        $code = is_scalar($b['otp'] ?? null) ? trim((string) $b['otp']) : '';
        if ($phone === '' || $code === '') {
            return $this->json(['error' => 'ফোন এবং OTP প্রয়োজন'], 400);
        }
        $row = DB::table('customer_otps')->where('phone', $phone)->whereNull('verified_at')->where('is_used', 0)->orderByDesc('created_at')->first();
        if (! $row) {
            return $this->json(['error' => 'এই নম্বরে কোনো সক্রিয় OTP পাওয়া যায়নি। আবার OTP পাঠান।'], 400);
        }
        if ($row->expires_at < now('UTC')->format('Y-m-d H:i:s.u')) {
            return $this->json(['error' => 'OTP মেয়াদ শেষ হয়েছে। নতুন OTP পাঠান।'], 400);
        }
        if ((int) $row->attempts >= (($config['otp_max_attempts'] ?? 0) ?: 5)) {
            return $this->json(['error' => 'অনেকবার ভুল OTP দেওয়া হয়েছে। নতুন OTP পাঠান।'], 400);
        }
        if (! hash_equals((string) ($row->otp_code ?: $row->otp), $code)) {
            DB::table('customer_otps')->where('id', $row->id)->increment('attempts');
            $this->audit($phone, 'verify', 'wrong_code', $request);

            return $this->json(['error' => 'OTP কোড সঠিক নয়।'], 400);
        }
        DB::table('customer_otps')->where('id', $row->id)->update(['verified_at' => now('UTC')->format('Y-m-d H:i:s.u'), 'is_used' => 1]);

        $user = CustomerAuth::findUser($phone);
        $needsPassword = false;
        if (! $user) {
            $user = CustomerAuth::createCustomerUser($phone);
            $needsPassword = true;
            Rows::update('customers', fn ($q) => $q->where('phone', $phone)->whereNull('auth_user_id'), ['auth_user_id' => $user->id]);
        }
        $user->forceFill(['last_sign_in_at' => now()])->save();
        $token = bin2hex(random_bytes(32));
        Rows::insert('otp_verifications', ['phone' => $phone, 'token_hash' => hash('sha256', $token), 'ip_address' => $this->clientIp($request),
            'expires_at' => now('UTC')->addMinutes(10)->format('Y-m-d H:i:s.u')]);
        $this->audit($phone, 'verify', 'success', $request);

        return $this->json(['success' => true, 'session' => GoTrue::newSession($user, $request->userAgent(), $this->clientIp($request)),
            'needs_password_setup' => $needsPassword, 'user_id' => $user->id, 'phone' => $phone, 'otp_token' => $token]);
    }
}
