<?php

namespace App\Mcmart\Functions;

use App\Functions\EdgeFunction;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** MC Mart has no GA4 server setup (no google_tracking_config), so server events are accepted and not sent. */
final class Ga4Function extends EdgeFunction
{
    public function handle(Request $request, string $subpath): Response
    {
        return $this->json(['skipped' => true, 'reason' => 'not_configured']);
    }
}
