<?php

namespace App\Mcmart\Functions;

use App\Functions\EdgeFunction;
use App\Functions\TiktokEvents;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** MC Mart's storefront TikTok event, sent through ChinaStoreBD's TikTok relay (Admin → Tracking hub). */
final class TiktokFunction extends EdgeFunction
{
    public function handle(Request $request, string $subpath): Response
    {
        $b = json_decode($request->getContent(), true);
        $b = is_array($b) ? $b : [];
        $name = $b['event_name'] ?? '';
        if (! in_array($name, TiktokEvents::EVENTS, true)) {
            return $this->json(['skipped' => 'event']);
        }
        $inner = Request::create($request->getRequestUri(), 'POST', [], $request->cookies->all(), [], $request->server->all(), json_encode([
            'event' => $name, 'event_id' => $b['event_id'] ?? null, 'url' => $b['event_source_url'] ?? '', 'params' => $b['properties'] ?? [],
        ]));
        $inner->headers->set('Content-Type', 'application/json');

        return app(TiktokEvents::class)->handle($inner, '');
    }
}
