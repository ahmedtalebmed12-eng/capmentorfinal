<?php

/*
 * Mode démo public : accès direct au tableau de bord via un compte invité
 * anonyme, isolé et temporaire. Désactivé par défaut.
 */
return [
    'guest_mode' => (bool) env('CAP_GUEST_MODE', false),
    // Durée de vie d'un compte invité ; les comptes expirés sont supprimés (cascade).
    'guest_ttl_hours' => (int) env('CAP_GUEST_TTL_HOURS', 24),
    // Appels de génération IA par invité et par jour, puis pour tout le site.
    'ai_per_guest_daily' => (int) env('CAP_GUEST_AI_DAILY', 30),
    'ai_global_daily' => (int) env('CAP_DEMO_AI_GLOBAL_DAILY', 500),
];
