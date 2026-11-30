<?php

use App\Models\MentorSimulation;
use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('cap:role {email} {role}', function () {
    $role = $this->argument('role');
    if (! in_array($role, ['enseignant', 'pedagogique', 'operationnel', 'administrateur'], true)) {
        $this->error('Rôle inconnu.');

        return 1;
    }
    $user = User::where('email', $this->argument('email'))->firstOrFail();
    $user->role = $role;
    $user->save();
    $this->info('Rôle enregistré.');

    return 0;
})->purpose('Attribuer un rôle Cap Mission à un compte existant');

Artisan::command('cap:purge-simulations', function () {
    MentorSimulation::where('expires_at', '<=', now())->delete();
})->purpose('Supprimer les simulations arrivées à échéance');

Schedule::command('cap:purge-simulations')->hourly();
