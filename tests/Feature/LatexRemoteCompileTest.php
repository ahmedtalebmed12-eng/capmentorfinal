<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Pilote distant (latex-on-http) : aucun appel réseau réel, le service est simulé.
 */
class LatexRemoteCompileTest extends TestCase
{
    use RefreshDatabase;

    private int $project;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        config([
            'latex.enabled' => true,
            'latex.driver' => 'remote',
            'latex.remote.url' => 'https://compile.test/builds/sync',
            'latex.remote.token' => null,
            'latex.bwrap' => '/introuvable/bwrap',
        ]);
        $this->user = User::factory()->create();
        $this->actingAs($this->user)->post('/atelier', ['title' => 'Fiche', 'template' => 'fiche']);
        $this->project = (int) DB::table('latex_projects')->value('id');
    }

    public function test_remote_success_stores_a_private_pdf_without_bubblewrap(): void
    {
        Http::fake(['compile.test/*' => Http::response('%PDF-1.5 faux', 201, ['Content-Type' => 'application/pdf'])]);

        $response = $this->postJson('/atelier/'.$this->project.'/compiler', ['source' => '\\documentclass{article}\\begin{document}x\\end{document}'])
            ->assertOk()->assertJsonPath('status', 'reussi');

        $this->get($response->json('pdf'))->assertOk()->assertHeader('Content-Type', 'application/pdf');
        Http::assertSent(fn (Request $r) => $r['compiler'] === 'pdflatex' && $r['resources'][0]['main'] === true);
    }

    public function test_profcollege_is_sent_to_lualatex(): void
    {
        Http::fake(['compile.test/*' => Http::response('%PDF', 201, ['Content-Type' => 'application/pdf'])]);

        $this->postJson('/atelier/'.$this->project.'/compiler', ['source' => '\\documentclass{article}\\usepackage{ProfCollege}\\begin{document}x\\end{document}'])
            ->assertOk();

        Http::assertSent(fn (Request $r) => $r['compiler'] === 'lualatex');
    }

    public function test_remote_failure_returns_the_log(): void
    {
        Http::fake(['compile.test/*' => Http::response([
            'error' => 'COMPILATION_ERROR',
            'log_files' => ['main.log' => "./main.tex:3: Undefined control sequence.\nl.3 \\foo"],
        ], 400)]);

        $this->postJson('/atelier/'.$this->project.'/compiler', ['source' => '\\documentclass{article}\\begin{document}\\foo\\end{document}'])
            ->assertOk()->assertJsonPath('status', 'echec')
            ->assertJsonPath('log', fn (string $log) => str_contains($log, 'Undefined control sequence'));
    }
}
