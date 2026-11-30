<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

class MentorEngine
{
    /** @param array<string, mixed> $payload */
    public function request(string $endpoint, array $payload): Response
    {
        $token = config('simulation.engine_token');
        abort_unless(is_string($token) && strlen($token) >= 32, 503, 'Moteur local indisponible.');

        try {
            $response = Http::withToken($token)
                ->withoutRedirecting()
                ->withOptions(['proxy' => ''])
                ->connectTimeout(3)
                ->timeout(170)
                ->post('http://127.0.0.1:'.config('simulation.engine_port').'/'.$endpoint, $payload);
        } catch (ConnectionException) {
            abort(503, 'Moteur local indisponible. Réessayez dans un instant.');
        }

        abort_unless($response->successful(), 503, 'Moteur local indisponible. Réessayez dans un instant.');

        return $response;
    }
}
