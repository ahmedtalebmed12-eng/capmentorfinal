<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class MentorEngine
{
    /** Appels locaux sans coût de génération (voix, transcription, état). */
    private const FREE_ENDPOINTS = ['audio', 'transcribe', 'health', 'embed'];

    /**
     * Mode démo : plafonne les appels de génération par invité et pour tout le site, par jour.
     * Les comptes non invités ne sont pas limités ici.
     */
    private function enforceDemoQuota(string $endpoint): void
    {
        if (! config('demo.guest_mode') || in_array(strtok($endpoint, '/'), self::FREE_ENDPOINTS, true)) {
            return;
        }
        $day = now()->format('Y-m-d');
        $global = 'demo-ai:'.$day;
        Cache::add($global, 0, now()->endOfDay());
        abort_if(Cache::increment($global) > config('demo.ai_global_daily'), 429,
            'La démo a atteint sa limite d’utilisation de l’IA pour aujourd’hui. Revenez demain.');

        $user = auth()->user();
        if ($user?->is_guest) {
            $key = 'demo-ai:'.$day.':'.$user->id;
            Cache::add($key, 0, now()->endOfDay());
            abort_if(Cache::increment($key) > config('demo.ai_per_guest_daily'), 429,
                'Vous avez atteint la limite quotidienne de questions de la démo. Revenez demain.');
        }
    }

    /** @param array<string, mixed> $payload */
    public function request(string $endpoint, array $payload): Response
    {
        $token = config('simulation.engine_token');
        abort_unless(is_string($token) && strlen($token) >= 32, 503, 'Le moteur d’IA n’est pas configuré.');
        $this->enforceDemoQuota($endpoint);

        try {
            $response = Http::withToken($token)
                ->withoutRedirecting()
                ->withOptions(['proxy' => ''])
                ->connectTimeout(3)
                ->timeout(170)
                ->post('http://127.0.0.1:'.config('simulation.engine_port').'/'.$endpoint, $payload);
        } catch (ConnectionException $exception) {
            // cURL signale le dépassement de délai par l'erreur 28.
            abort(503, str_contains($exception->getMessage(), 'cURL error 28')
                ? 'Le moteur d’IA n’a pas répondu à temps. Votre texte est conservé, réessayez.'
                : 'Le moteur d’IA est arrêté. Démarrez-le puis réessayez.');
        }

        if ($endpoint === 'transcribe') {
            abort_if($response->status() === 422, 422, 'Aucune phrase exploitable. Réessayez avec une phrase courte.');
            abort_unless($response->successful(), 503, 'La transcription locale a échoué. Réessayez ou utilisez le clavier.');
        }

        abort_unless($response->successful(), 503, 'Le moteur d’IA n’a pas pu produire de réponse. Réessayez dans un instant.');

        return $response;
    }
}
