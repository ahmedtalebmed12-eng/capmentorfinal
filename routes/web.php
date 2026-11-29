<?php

use App\Http\Controllers\TeacherProfileController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [TeacherProfileController::class, 'show'])->name('dashboard');
    Route::patch('mon-parcours/brouillon', [TeacherProfileController::class, 'draft'])->name('parcours.draft');
    Route::put('mon-parcours', [TeacherProfileController::class, 'save'])->name('parcours.save');
});

require __DIR__.'/settings.php';
