<?php

use App\Http\Controllers\DiagnosticController;
use App\Http\Controllers\TeacherProfileController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [TeacherProfileController::class, 'show'])->name('dashboard');
    Route::get('diagnostic', [DiagnosticController::class, 'show'])->name('diagnostic.show');
    Route::post('diagnostic/{situation}', [DiagnosticController::class, 'answer'])->name('diagnostic.answer');
    Route::patch('mon-parcours/brouillon', [TeacherProfileController::class, 'draft'])->name('parcours.draft');
    Route::put('mon-parcours', [TeacherProfileController::class, 'save'])->name('parcours.save');
});

require __DIR__.'/settings.php';
