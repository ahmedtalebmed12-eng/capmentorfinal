<?php

namespace App\Http\Controllers;

use App\Models\MentorSimulation;
use App\Services\MentorEngine;
use App\Services\MentorScenario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Arr;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class MentorSimulationController extends Controller
{
    private const MAX_TURNS = 6;

    public function index(Request $request): InertiaResponse
    {
        $enabled = (bool) config('simulation.enabled');
        $active = $enabled
            ? MentorSimulation::where('user_id', $request->user()->id)
                ->where('expires_at', '>', now())->latest()->orderByDesc('id')->first()
            : null;

        return Inertia::render('simulation', [
            'enabled' => $enabled,
            'characters' => array_map(
                fn (array $card) => Arr::only($card, ['name', 'role', 'scenario']),
                config('simulation.characters'),
            ),
            'active' => $active ? $this->state($active) : null,
        ]);
    }

    public function create(Request $request): JsonResponse
    {
        abort_unless(config('simulation.enabled'), 404);
        $cards = config('simulation.characters');
        $data = $request->validate(['character' => ['required', Rule::in(array_keys($cards))]]);
        $card = $cards[$data['character']];
        $run = MentorSimulation::create([
            'user_id' => $request->user()->id,
            'character' => $data['character'],
            'revision' => 0,
            'review' => null,
            'messages' => [['role' => 'assistant', 'text' => $card['opening'], 'emotion' => $card['initial_emotion']]],
            'expires_at' => now()->addDays(max(1, config('simulation.retention_days'))),
        ]);

        return response()->json($this->state($run), 201);
    }

    public function turn(Request $request, string $simulation, MentorEngine $engine): JsonResponse
    {
        $run = $this->owned($request, $simulation);
        $data = $request->validate(['revision' => 'required|integer|min:0', 'text' => 'required|string|max:1000']);
        $this->checkRevision($run, (int) $data['revision']);
        $messages = $run->messages;
        abort_unless(count($messages) < self::MAX_TURNS * 2 + 1, 409, 'La simulation est prête pour le bilan.');
        $messages[] = ['role' => 'user', 'text' => $data['text']];
        $context = $this->context($run, $messages);
        $childJoins = $run->character === 'premier-contact' && count($messages) === 4;
        if ($childJoins) {
            $context['character'] = 'sami';
            $context['card'] = config('simulation.reference_child');
        }
        $result = $engine->request('turn', $context)->json();
        abort_unless(is_array($result) && is_string($result['text'] ?? null)
            && in_array($result['emotion'] ?? null, ['reserved', 'worried', 'open'], true), 502);
        $line = ['role' => 'assistant', 'text' => $result['text'], 'emotion' => $result['emotion']];
        if ($childJoins) {
            $line['speaker'] = 'sami';
        }
        $messages[] = $line;

        return response()->json($this->update($run, ['messages' => $messages]));
    }

    public function finish(Request $request, string $simulation, MentorEngine $engine): JsonResponse
    {
        $run = $this->owned($request, $simulation);
        $data = $request->validate(['revision' => 'required|integer|min:0']);
        $this->checkRevision($run, (int) $data['revision']);
        abort_unless(count($run->messages) >= 5, 422, 'Répondez au moins deux fois avant le bilan.');
        $review = $engine->request('review', $this->context($run, $run->messages))->json();
        abort_unless(is_array($review) && is_array($review['criteria'] ?? null)
            && is_string($review['exercise'] ?? null), 502);

        return response()->json($this->update($run, ['review' => $review]));
    }

    public function suggest(Request $request, string $simulation, MentorScenario $scenarios): JsonResponse
    {
        $run = $this->owned($request, $simulation);
        abort_if($run->review === null, 409, 'Terminez la simulation pour obtenir une proposition.');

        return response()->json($this->state($scenarios->suggest($run)));
    }

    public function launchSuggestion(Request $request, string $simulation): JsonResponse
    {
        $run = $this->owned($request, $simulation);
        $card = $run->next_scenario;
        abort_if($card === null, 409, 'Générez d’abord une proposition.');

        $next = MentorSimulation::firstOrCreate(
            ['user_id' => $request->user()->id, 'source_simulation_id' => $run->id],
            [
                'character' => $card['voice'],
                'scenario_card' => $card,
                'revision' => 0,
                'messages' => [['role' => 'assistant', 'text' => $card['opening'], 'emotion' => 'reserved']],
                'expires_at' => now()->addDays(max(1, config('simulation.retention_days'))),
            ],
        );

        return response()->json($this->state($next), $next->wasRecentlyCreated ? 201 : 200);
    }

    public function audio(Request $request, string $simulation, int $message, MentorEngine $engine): Response
    {
        $run = $this->owned($request, $simulation);
        $line = $run->messages[$message] ?? null;
        abort_unless(($line['role'] ?? null) === 'assistant', 404);
        $audio = $engine->request('audio', ['character' => $line['speaker'] ?? $run->character, 'text' => $line['text']]);
        abort_unless(str_starts_with($audio->body(), 'RIFF') && substr($audio->body(), 8, 4) === 'WAVE', 502);

        return response($audio->body(), 200, ['Content-Type' => 'audio/wav', 'Cache-Control' => 'private, no-store']);
    }

    public function destroy(Request $request, string $simulation): Response
    {
        $this->owned($request, $simulation)->delete();

        return response()->noContent();
    }

    private function owned(Request $request, string $id): MentorSimulation
    {
        abort_unless(config('simulation.enabled'), 404);

        return MentorSimulation::where('user_id', $request->user()->id)
            ->where('expires_at', '>', now())->findOrFail($id);
    }

    private function checkRevision(MentorSimulation $run, int $revision): void
    {
        abort_unless($run->revision === $revision && $run->review === null, 409, 'Simulation modifiée. Rechargez la page.');
    }

    /**
     * @param  array<string, mixed>  $changes
     * @return array<string, mixed>
     */
    private function update(MentorSimulation $run, array $changes): array
    {
        $previous = $run->revision;
        $run->fill($changes + ['revision' => $previous + 1]);
        // The model serializes encrypted attributes before the conditional SQL update.
        $updated = MentorSimulation::whereKey($run->id)->where('revision', $previous)
            ->where('expires_at', '>', now())->update($run->getDirty());
        abort_unless($updated === 1, 409, 'Simulation modifiée. Rechargez la page.');

        return $this->state($run);
    }

    /**
     * @param  list<array{role: string, text: string, emotion?: string, speaker?: string}>  $messages
     * @return array<string, mixed>
     */
    private function context(MentorSimulation $run, array $messages): array
    {
        return [
            'character' => $run->character,
            'card' => Arr::only($run->scenario_card ?? config('simulation.characters.'.$run->character),
                ['name', 'scenario', 'persona', 'focus', 'success']),
            'messages' => $messages,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function state(MentorSimulation $run): array
    {
        $publicFields = ['name', 'role', 'scenario', 'title', 'focus_label', 'success'];

        return $run->only(['id', 'character', 'revision', 'messages', 'review']) + [
            'maxTurns' => self::MAX_TURNS,
            'scenario' => $run->scenario_card ? Arr::only($run->scenario_card, $publicFields) : null,
            'suggestion' => $run->next_scenario ? Arr::only($run->next_scenario, $publicFields) : null,
        ];
    }
}
