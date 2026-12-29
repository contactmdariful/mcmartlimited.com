<?php

namespace App\Mcmart\Functions;

use App\Functions\EdgeFunction;
use App\Mcmart\CreateOrder;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** MC Mart's create-order-secure. GET is the warm-up ping the order form sends. */
final class CreateOrderFunction extends EdgeFunction
{
    public function handle(Request $request, string $subpath): Response
    {
        if ($request->isMethod('GET')) {
            return $this->json(['ok' => true]);
        }
        if (! $request->isMethod('POST')) {
            return $this->json(['success' => false, 'error' => 'Method not allowed']);
        }
        $body = json_decode($request->getContent(), true);
        if (! is_array($body)) {
            return $this->json(['success' => false, 'error' => 'Invalid JSON body']);
        }
        $user = str_starts_with((string) $request->header('Authorization'), 'Bearer ') ? $request->user() : null;
        $superAdmin = $user !== null && in_array('super_admin', $user->access()->roles, true);
        [$status, $out] = CreateOrder::run($body, $this->clientIp($request), $request->userAgent(), $superAdmin);

        return $this->json($out, $status);
    }
}
