<?php

namespace App\Services\Latex;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

/**
 * Compile une fiche via un service HTTP compatible latex-on-http
 * (API publique YtoTech ou instance auto-hébergée de la même image).
 *
 * Aucun binaire ni chemin local : fonctionne sous Linux, Windows et Vercel.
 * La source de la fiche est envoyée au service configuré.
 */
class RemoteCompiler
{
    /** @return array{0: string, 1: string, 2: string|null, 3: int} statut, journal, PDF, durée en ms */
    public function run(string $source, string $engine): array
    {
        $started = hrtime(true);
        $request = Http::timeout((int) config('latex.timeout') + 15)->acceptJson();
        if ($token = config('latex.remote.token')) {
            $request = $request->withToken((string) $token);
        }

        try {
            $response = $request->post((string) config('latex.remote.url'), [
                'compiler' => $engine,
                'resources' => [['main' => true, 'content' => $source]],
            ]);
        } catch (ConnectionException $e) {
            $timedOut = str_contains(strtolower($e->getMessage()), 'timed out');

            return [$timedOut ? 'delai' : 'echec', $timedOut ? '' : 'Service de compilation injoignable.', null, $this->since($started)];
        }

        $duration = $this->since($started);
        if ($response->successful() && str_contains((string) $response->header('Content-Type'), 'pdf')) {
            return ['reussi', '', $response->body(), $duration];
        }

        // latex-on-http nomme la source __main_document__ ; LogReader attend main.tex.
        $log = str_replace('__main_document__', 'main', $this->log($response->json(), $response->body()));

        return ['echec', $log, null, $duration];
    }

    private function log(mixed $json, string $body): string
    {
        if (is_array($json)) {
            $logs = $json['log_files'] ?? null;
            if (is_array($logs) && $logs !== []) {
                return implode("\n", array_map('strval', $logs));
            }
            if (isset($json['logs']) && is_string($json['logs'])) {
                return $json['logs'];
            }

            return trim(($json['error'] ?? 'Erreur de compilation').' '.($json['message'] ?? ''));
        }

        return mb_substr($body, 0, 5000);
    }

    private function since(int $started): int
    {
        return (int) ((hrtime(true) - $started) / 1_000_000);
    }
}
