<?php

use App\Http\Controllers\DiagnosticController;
use App\Http\Controllers\MentorSimulationController;
use App\Http\Controllers\TeacherProfileController;
use App\Http\Controllers\TrainingController;
use App\Http\Controllers\WorkshopController;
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

Route::middleware(['auth', 'verified'])->controller(TrainingController::class)->group(function () {
    Route::get('/formation', 'index')->name('formation.index');
    Route::middleware('can:publish-training')->group(function () {
        Route::get('/formation/gestion', 'manage')->name('formation.manage');
        Route::post('/formation/gestion', 'create');
        Route::post('/formation/gestion/{lesson}/video', 'attach')->whereNumber('lesson');
        Route::put('/formation/gestion/{lesson}', 'publish')->whereNumber('lesson');
    });
    Route::get('/formation/{lesson}', 'show')->whereNumber('lesson');
    Route::get('/formation/{lesson}/video', 'video')->whereNumber('lesson');
    Route::put('/formation/{lesson}/progression', 'progress')->whereNumber('lesson');
});

Route::middleware(['auth', 'verified'])->controller(WorkshopController::class)->group(function () {
    Route::get('/atelier', 'index');
    Route::post('/atelier', 'create');
    Route::get('/atelier/{project}', 'show')->whereNumber('project')->name('atelier.show');
    Route::put('/atelier/{project}', 'save')->whereNumber('project');
    Route::get('/atelier/{project}/sources/{revision}', 'download')->whereNumber(['project', 'revision']);
});

Route::middleware(['auth', 'verified', 'throttle:30,1'])
    ->controller(MentorSimulationController::class)->prefix('simulation')->group(function () {
        Route::get('/', 'index')->name('simulation.index');
        Route::post('/', 'create');
        Route::post('/{simulation}/tour', 'turn')->whereUuid('simulation');
        Route::post('/{simulation}/scenario', 'suggest')->whereUuid('simulation');
        Route::post('/{simulation}/scenario/lancer', 'launchSuggestion')->whereUuid('simulation');
        Route::post('/{simulation}/bilan', 'finish')->whereUuid('simulation');
        Route::get('/{simulation}/audio/{message}', 'audio')->whereUuid('simulation')->whereNumber('message');
        Route::delete('/{simulation}', 'destroy')->whereUuid('simulation');
    });
