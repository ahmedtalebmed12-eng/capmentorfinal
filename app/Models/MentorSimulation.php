<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

/**
 * @property list<array{role: string, text: string, emotion?: string}> $messages
 * @property array<string, mixed>|null $review
 */
class MentorSimulation extends Model
{
    use HasUuids;

    protected $fillable = ['user_id', 'character', 'revision', 'messages', 'review', 'expires_at'];

    protected function casts(): array
    {
        return [
            'revision' => 'integer',
            'messages' => 'encrypted:array',
            'review' => 'encrypted:array',
            'expires_at' => 'datetime',
        ];
    }
}
