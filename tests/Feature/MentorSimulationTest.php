<?php

namespace Tests\Feature;

use App\Models\MentorSimulation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MentorSimulationTest extends TestCase
{
    use RefreshDatabase;

    public function test_turns_are_private_encrypted_and_revision_checked(): void
    {
        config(['simulation.enabled' => true, 'simulation.engine_token' => str_repeat('x', 32)]);
        Http::preventStrayRequests();
        Http::fake([
            '127.0.0.1:8765/turn' => Http::response(['text' => 'Pourriez-vous me donner un exemple ?', 'emotion' => 'reserved']),
            '127.0.0.1:8765/review' => Http::response(['criteria' => [], 'exercise' => 'Proposer une étape précise.']),
            '127.0.0.1:8765/audio' => Http::response("RIFF\x00\x00\x00\x00WAVE"),
        ]);
        $this->postJson('/simulation', ['character' => 'nadia'])->assertUnauthorized();
        $owner = User::factory()->create();
        $run = $this->actingAs($owner)->postJson('/simulation', ['character' => 'nadia'])->assertCreated()->assertJsonPath('revision', 0)->assertJsonPath('review', null)->json();
        $url = '/simulation/'.$run['id'];
        $message = 'Sami réussit à comparer deux fractions.';
        $this->postJson("$url/bilan", ['revision' => 0])->assertUnprocessable();
        $this->postJson("$url/tour", ['text' => $message, 'revision' => 0])
            ->assertOk()->assertJsonPath('revision', 1);
        $this->postJson("$url/tour", ['text' => $message, 'revision' => 0])->assertConflict();
        $this->assertStringNotContainsString($message, MentorSimulation::findOrFail($run['id'])->getRawOriginal('messages'));
        $this->postJson("$url/tour", ['text' => 'Je proposerai un exercice.', 'revision' => 1])->assertOk();
        Http::assertSent(fn (Request $request) => $request->url() === 'http://127.0.0.1:8765/turn'
            && $request['messages'][1]['text'] === $message && ! isset($request['user_id']));

        $this->actingAs(User::factory()->create())->get("$url/audio/0")->assertNotFound();
        $this->postJson("$url/tour", ['text' => 'Bonjour', 'revision' => 2])->assertNotFound();
        $this->actingAs($owner)->get("$url/audio/0")->assertOk()->assertHeader('Content-Type', 'audio/wav');
        $this->get("$url/audio/1")->assertNotFound();
        $this->postJson("$url/bilan", ['revision' => 2])->assertOk()->assertJsonPath('revision', 3);
        $this->postJson("$url/tour", ['text' => 'Bonjour', 'revision' => 3])->assertConflict();
        $this->deleteJson($url)->assertNoContent();
        $this->get("$url/audio/0")->assertNotFound();
    }

    public function test_failed_engine_call_preserves_the_session_and_expired_runs_are_purged(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->postJson('/simulation', ['character' => 'nadia'])->assertNotFound();
        config(['simulation.enabled' => true, 'simulation.engine_token' => str_repeat('x', 32)]);
        Http::fake(['127.0.0.1:8765/turn' => Http::response([], 502)]);
        $id = $this->postJson('/simulation', ['character' => 'yassine'])->assertCreated()->json('id');
        $this->postJson("/simulation/$id/tour", ['text' => 'Je comprends.', 'revision' => 0])->assertServiceUnavailable();
        $this->assertDatabaseHas('mentor_simulations', ['id' => $id, 'revision' => 0]);
        $this->travel(8)->days();
        $this->get("/simulation/$id/audio/0")->assertNotFound();
        $this->artisan('cap:purge-simulations')->assertSuccessful();
        $this->assertDatabaseMissing('mentor_simulations', ['id' => $id]);
    }
}
