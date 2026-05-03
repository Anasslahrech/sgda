<?php

namespace App\Imports;

use App\Models\User;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Maatwebsite\Excel\Concerns\SkipsOnError;
use Maatwebsite\Excel\Concerns\SkipsErrors;
use Maatwebsite\Excel\Concerns\WithBatchInserts;
use Maatwebsite\Excel\Concerns\WithChunkReading;

class UsersImport implements ToModel, WithHeadingRow, WithValidation, SkipsOnError, WithBatchInserts, WithChunkReading
{
    use SkipsErrors;

    public function model(array $row)
    {
        return new User([
            'name'      => $row['nom'] ?? $row['name'] ?? 'Utilisateur',
            'email'     => $row['email'],
            'password'  => bcrypt($row['mot_de_passe'] ?? $row['password'] ?? 'password123'),
            'is_active' => true,
        ]);
    }

    public function rules(): array
    {
        return [
            'email' => 'required|email|unique:users,email',
        ];
    }

    public function batchSize(): int { return 100; }
    public function chunkSize(): int { return 100; }
}