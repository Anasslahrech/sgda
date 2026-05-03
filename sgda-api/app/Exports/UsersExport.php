<?php

namespace App\Exports;

use App\Models\User;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class UsersExport implements FromCollection, WithHeadings, WithMapping, WithStyles, ShouldAutoSize
{
    public function collection()
    {
        return User::with('roles')->latest()->get();
    }

    public function headings(): array
    {
        return ['ID', 'Nom', 'Email', 'Rôle', 'Statut', 'Date Création'];
    }

    public function map($u): array
{
    return [
        $u->id,
        $u->name,
        $u->email,
        $u->roles->first()?->name ?? '—',
        $u->is_active ? 'ACTIF' : 'INACTIF',
        $u->created_at?->format('d/m/Y') ?? '—',  // ✅ opérateur nullsafe
    ];
    }

    public function styles(Worksheet $sheet)
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => ['fillType' => 'solid', 'startColor' => ['rgb' => '7C3AED']],
            ],
        ];
    }
}