<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\MentorEngine;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class GuestModeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['demo.guest_mode' => true, 'demo.ai_per_guest_daily' => 2, 'demo.ai_global_daily' => 3,
            'simulation.engine_token' => str_repeat('k', 40)]);
        Cache::flush();
    }

    public function test_visitor_gets_an_isolated_guest_account_with_a_demo_sheet(): void
    {
        $this->get('/essai')->assertRedirect('/dashboard');
        $guest = User::where('is_guest', true)->sole();
        $this->assertAuthenticatedAs($guest);
        $this->assertNotNull($guest->email_verified_at);
        $this->assertSame(1, DB::table('latex_projects')->where('user_id', $guest->id)->count());
        $this->get('/dashboard')->assertOk();
    }

    public function test_protected_page_sends_visitors_to_guest_entry_then_back(): void
    {
        $this->get('/atelier')->assertRedirect('/essai');
        $this->get('/essai')->assertRedirect('/atelier');
    }

    public function test_guest_mode_off_keeps_the_normal_flow(): void
    {
        config(['demo.guest_mode' => false]);
        $this->get('/essai')->assertRedirect('/register');
        $this->get('/atelier')->assertRedirect(route('login'));
        $this->assertSame(0, User::count());
    }

    public function test_expired_guests_are_deleted_with_their_data(): void
    {
        $old = User::factory()->create(['is_guest' => true, 'created_at' => now()->subDays(2)]);
        DB::table('latex_projects')->insert(['user_id' => $old->id, 'title' => 'x', 'revision' => 1, 'created_at' => now(), 'updated_at' => now()]);
        $kept = User::factory()->create(['created_at' => now()->subDays(30)]);

        $this->get('/essai');

        $this->assertNull(User::find($old->id));
        $this->assertSame(0, DB::table('latex_projects')->where('user_id', $old->id)->count());
        $this->assertNotNull(User::find($kept->id));
    }

    public function test_ai_quota_per_guest_and_global_spares_free_endpoints(): void
    {
        Http::fake(['127.0.0.1:*' => Http::response(['ok' => true])]);
        $engine = app(MentorEngine::class);
        $guest = User::factory()->create(['is_guest' => true]);
        $this->actingAs($guest);

        $engine->request('rag', []);
        $engine->request('rag', []);
        $engine->request('audio', []);
        try {
            $engine->request('rag', []);
            $this->fail('Le quota invité aurait dû bloquer.');
        } catch (HttpException $e) {
            $this->assertSame(429, $e->getStatusCode());
        }

        // Le plafond global (3) est déjà atteint : un autre utilisateur est aussi bloqué.
        $this->actingAs(User::factory()->create());
        $this->expectException(HttpException::class);
        $engine->request('mentor', []);
    }
}
