<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class WorkshopController extends Controller
{
    private const TEMPLATES = ['fiche' => 'Fiche de cours', 'exercices' => 'Exercices', 'correction' => 'Correction', 'evaluation' => 'Évaluation', 'revision' => 'Fiche de révision', 'seance' => 'Support de séance'];

    private function owned(Request $request)
    {
        return DB::table('latex_projects')->where('user_id', $request->user()->id);
    }

    public function index(Request $request)
    {
        return Inertia::render('atelier', ['templates' => self::TEMPLATES, 'projects' => $this->owned($request)->orderByDesc('updated_at')->get(['id', 'title', 'revision'])]);
    }

    public function create(Request $request)
    {
        $data = $request->validate(['title' => 'required|string|max:180', 'template' => ['sometimes', 'required', Rule::in(array_keys(self::TEMPLATES))]]);
        $id = DB::transaction(function () use ($request, $data) {
            $id = $this->owned($request)->insertGetId(['user_id' => $request->user()->id, 'title' => $data['title'], 'revision' => 1, 'created_at' => now(), 'updated_at' => now()]);
            DB::table('latex_versions')->insert(['project_id' => $id, 'revision' => 1, 'source' => file_get_contents(resource_path('latex/'.($data['template'] ?? 'fiche').'.tex')), 'created_at' => now()]);

            return $id;
        });

        return to_route('atelier.show', $id);
    }

    public function show(Request $request, int $project)
    {
        $row = $this->owned($request)->where('id', $project)->firstOrFail(['id', 'title', 'revision']);
        $source = DB::table('latex_versions')->where(['project_id' => $project, 'revision' => $row->revision])->value('source');

        return Inertia::render('projet', ['project' => $row, 'source' => $source]);
    }

    public function save(Request $request, int $project)
    {
        $this->owned($request)->where('id', $project)->firstOrFail();
        $data = $request->validate(['title' => 'required|string|max:180', 'revision' => 'required|integer|min:1', 'source' => 'required|string|max:200000']);
        $written = DB::transaction(function () use ($request, $project, $data) {
            $next = $data['revision'] + 1;
            $changed = $this->owned($request)->where('id', $project)->where('revision', $data['revision'])
                ->update(['title' => $data['title'], 'revision' => $next, 'updated_at' => now()]);
            if ($changed) {
                DB::table('latex_versions')->insert(['project_id' => $project, 'revision' => $next, 'source' => $data['source'], 'created_at' => now()]);
            }

            return $changed;
        });

        return $written ? to_route('atelier.show', $project) : back()->withErrors(['revision' => 'Une version plus récente existe. Conservez vos modifications avant de recharger.']);
    }

    public function download(Request $request, int $project, int $revision)
    {
        $this->owned($request)->where('id', $project)->firstOrFail();
        $version = DB::table('latex_versions')->where(['project_id' => $project, 'revision' => $revision])->firstOrFail();

        return response($version->source, 200, ['Content-Type' => 'text/plain; charset=UTF-8', 'Content-Disposition' => 'attachment; filename="fiche-v'.$revision.'.tex"', 'Cache-Control' => 'private, no-store']);
    }
}
