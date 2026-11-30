<?php

namespace App\Services;

use App\Models\MentorSimulation;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class MentorScenario
{
    private const FOCUS = [
        'ecoute' => ['Écoute et reformulation', ['premier appel après une interruption', 'désaccord sur les attentes', 'appel après une séance difficile']],
        'clarte' => ['Clarté et précision', ['restitution d’un progrès concret', 'explication d’une méthode inconnue', 'comparaison de deux observations']],
        'suite' => ['Prochaine étape concrète', ['décision avant la deuxième séance', 'révision d’un objectif sur deux semaines', 'ajustement d’un plan après un imprévu']],
    ];

    public function __construct(private MentorEngine $engine) {}

    public function suggest(MentorSimulation $run): MentorSimulation
    {
        if ($run->next_scenario !== null) {
            return $run;
        }

        $focus = $this->focus($run);
        [$label, $settings] = self::FOCUS[$focus];
        $recent = MentorSimulation::where('user_id', $run->user_id)->where('expires_at', '>', now())
            ->where(fn ($query) => $query->whereNotNull('scenario_card')->orWhereNotNull('next_scenario'))
            ->latest()->limit(12)->get()
            ->flatMap(fn (MentorSimulation $item) => array_filter([$item->scenario_card, $item->next_scenario]));
        $used = $recent->pluck('setting')->all();
        $setting = Arr::first(array_diff($settings, $used)) ?? $settings[count(array_intersect($settings, $used)) % count($settings)];
        $previous = $recent->pluck('title')->merge($recent->pluck('scenario'))
            ->push($run->scenario_card['scenario'] ?? config('simulation.characters.'.$run->character.'.scenario'))
            ->filter()->map(fn (string $value) => $this->normalized($value))->all();

        for ($attempt = 0; $attempt < 2; $attempt++) {
            $result = $this->engine->request('scenario', [
                'focus' => $focus,
                'setting' => $setting,
                'variation' => $attempt,
                'recent_titles' => $recent->pluck('title')->unique()->take(3)->values()->all(),
            ])->json();
            if (! is_array($result)) {
                continue;
            }
            $validator = Validator::make($result, [
                'title' => 'required|string|min:8|max:90',
                'name' => 'required|string|max:40',
                'role' => 'required|string|max:65',
                'scenario' => 'required|string|min:25|max:500',
                'persona' => 'required|string|min:15|max:1000',
                'opening' => 'required|string|min:15|max:420',
                'success' => 'required|string|min:15|max:220',
                'focus' => ['required', Rule::in([$focus])],
                'voice' => ['required', Rule::in(['nadia', 'yassine'])],
            ]);
            if ($validator->fails()) {
                continue;
            }
            $card = $validator->validated();
            if (in_array($this->normalized($card['title']), $previous, true)
                || in_array($this->normalized($card['scenario']), $previous, true)) {
                continue;
            }

            $run->next_scenario = $card + ['focus_label' => $label, 'setting' => $setting];
            MentorSimulation::whereKey($run->id)->where('expires_at', '>', now())
                ->whereNull('next_scenario')->update($run->getDirty());

            $run->refresh();
            abort_if($run->next_scenario === null || $run->expires_at->isPast(), 409, 'La simulation a expiré.');

            return $run;
        }

        abort(502, 'Aucune situation distincte n’a pu être générée. Réessayez ou choisissez une situation du catalogue.');
    }

    private function focus(MentorSimulation $run): string
    {
        $criteria = collect($run->review['criteria'] ?? [])->keyBy('key');
        foreach (array_keys(self::FOCUS) as $key) {
            if (blank($criteria->get($key)['quote'] ?? null)) {
                return $key;
            }
        }

        return $run->scenario_card['focus'] ?? 'suite';
    }

    private function normalized(string $value): string
    {
        return Str::slug($value);
    }
}
