<?php

use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->trimStrings(except: ['source']);
        // Render termine le HTTPS devant l'application : faire confiance à son proxy (liens https corrects).
        if (env('RENDER')) {
            $middleware->trustProxies(at: '*');
        }
        // Mode démo : un visiteur non connecté reçoit un compte invité plutôt que l'écran de connexion.
        $middleware->redirectGuestsTo(fn () => config('demo.guest_mode') ? '/essai' : route('login'));
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state', 'cap_locale']);

        $middleware->web(append: [
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
