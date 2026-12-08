<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Mode démo : crée un compte invité anonyme et isolé, puis ouvre le tableau de bord.
 * Chaque visiteur a son propre espace ; les invités expirés sont supprimés.
 */
class GuestController extends Controller
{
    public function start(Request $request): RedirectResponse
    {
        if ($request->user()) {
            return redirect()->intended('/dashboard');
        }
        if (! config('demo.guest_mode')) {
            return redirect('/register');
        }

        $this->pruneExpired();
        $user = DB::transaction(function () {
            $user = new User;
            $user->forceFill([
                'name' => 'Invité',
                'email' => 'invite-'.Str::uuid().'@demo.invalid',
                'password' => Str::random(48),
                'email_verified_at' => now(),
                'is_guest' => true,
            ])->save();
            $this->seedDemoContent($user);

            return $user;
        });

        Auth::login($user);
        $request->session()->regenerate();

        return redirect()->intended('/dashboard');
    }

    private function pruneExpired(): void
    {
        // Les tables liées à users sont en cascadeOnDelete.
        User::where('is_guest', true)
            ->where('created_at', '<', now()->subHours(config('demo.guest_ttl_hours')))
            ->limit(200)->get()->each->delete();
    }

    /** Une fiche de démonstration ProfCollege, compilable, pour voir l'atelier tout de suite. */
    private function seedDemoContent(User $user): void
    {
        $id = DB::table('latex_projects')->insertGetId([
            'user_id' => $user->id, 'title' => 'Démo — Empilements de cubes', 'revision' => 1,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        DB::table('latex_versions')->insert([
            'project_id' => $id, 'revision' => 1,
            'source' => file_get_contents(resource_path('latex/demo-cubes.tex')), 'created_at' => now(),
        ]);
    }
}
