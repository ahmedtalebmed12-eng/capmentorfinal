<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TeacherProfileController extends Controller
{
    public function show(Request $request): Response
    {
        $profile = DB::table('teacher_profiles')->where('user_id', $request->user()->id)
            ->first(['experience', 'years', 'objective']);

        return Inertia::render('dashboard', ['profile' => $profile, 'teacher' => $request->user()->name]);
    }

    public function save(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'experience' => ['required', Rule::in(['debut', 'pratique'])],
            'years' => ['exclude_unless:experience,pratique', 'required', 'integer', 'between:0,80'],
            'objective' => ['nullable', Rule::in(['confiance', 'comprehension', 'feedback'])],
        ]);
        $now = now();
        DB::table('teacher_profiles')->upsert([[
            'user_id' => $request->user()->id,
            'experience' => $data['experience'],
            'years' => $data['years'] ?? null,
            'objective' => $data['objective'] ?? null,
            'created_at' => $now,
            'updated_at' => $now,
        ]], ['user_id'], ['experience', 'years', 'objective', 'updated_at']);

        return to_route('dashboard');
    }
}
