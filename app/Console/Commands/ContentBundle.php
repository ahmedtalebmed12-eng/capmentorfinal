<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;

/**
 * Paquet de contenu portable (formation + référentiel EEF) : lignes de la base et fichiers privés,
 * sans chemin absolu. Sert à livrer le contenu sur un hébergement dont la base démarre vide (Render).
 */
class ContentBundle extends Command
{
    protected $signature = 'cap:content {action : export ou restore} {dir=deploy/content : Dossier du paquet, relatif au projet}';

    protected $description = 'Exporte ou restaure le contenu de formation et le référentiel EEF';

    /** Ordre d'insertion compatible avec les clés étrangères. */
    private const TABLES = ['training_modules', 'lessons', 'training_quizzes', 'training_readings', 'eef_documents', 'eef_chunks'];

    /** Colonnes contenant un chemin du disque privé « local ». */
    private const FILES = ['lessons' => 'video', 'training_readings' => 'path', 'eef_documents' => 'pdf_path'];

    public function handle(): int
    {
        $dir = base_path($this->argument('dir'));

        return match ($this->argument('action')) {
            'export' => $this->export($dir),
            'restore' => $this->restore($dir),
            default => $this->fail('Action inconnue : export ou restore.'),
        };
    }

    private function export(string $dir): int
    {
        File::ensureDirectoryExists($dir.'/files');
        $data = [];
        foreach (self::TABLES as $table) {
            $rows = DB::table($table)->orderBy('id')->get()->map(fn ($row) => (array) $row)->all();
            if ($table === 'lessons') {
                $rows = array_map(fn ($row) => ['author_id' => null] + $row, $rows);
            }
            foreach ($rows as $row) {
                $path = $row[self::FILES[$table] ?? ''] ?? null;
                if (is_string($path) && $path !== '' && Storage::disk('local')->exists($path)) {
                    File::ensureDirectoryExists(dirname($dir.'/files/'.$path));
                    File::copy(Storage::disk('local')->path($path), $dir.'/files/'.$path);
                }
            }
            $data[$table] = $rows;
            $this->line($table.' : '.count($rows));
        }
        File::put($dir.'/content.json', json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        $this->info('Paquet écrit dans '.$this->argument('dir'));

        return self::SUCCESS;
    }

    private function restore(string $dir): int
    {
        if (! File::exists($dir.'/content.json')) {
            $this->warn('Aucun paquet de contenu : rien à restaurer.');

            return self::SUCCESS;
        }
        if (DB::table('training_modules')->exists() || DB::table('eef_documents')->exists()) {
            $this->line('Contenu déjà présent : restauration ignorée.');

            return self::SUCCESS;
        }
        $data = json_decode(File::get($dir.'/content.json'), true, flags: JSON_THROW_ON_ERROR);
        if (File::isDirectory($dir.'/files')) {
            File::copyDirectory($dir.'/files', Storage::disk('local')->path(''));
        }
        DB::transaction(function () use ($data) {
            foreach (self::TABLES as $table) {
                foreach (array_chunk($data[$table] ?? [], 50) as $chunk) {
                    DB::table($table)->insert($chunk);
                }
                $this->line($table.' : '.count($data[$table] ?? []));
            }
        });
        $this->info('Contenu restauré.');

        return self::SUCCESS;
    }
}
