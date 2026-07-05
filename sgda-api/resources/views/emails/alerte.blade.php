<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <style>
        body  { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
        .card { background: white; border-radius: 8px; max-width: 560px;
                margin: 0 auto; padding: 32px;
                border-top: 4px solid {{ $couleur === 'red' ? '#e74c3c' : ($couleur === 'blue' ? '#3498db' : '#e67e22') }}; }
        .title  { font-size: 18px; font-weight: bold; color: #2c3e50; margin-bottom: 12px; }
        .msg    { font-size: 14px; color: #555; line-height: 1.6; }
        .btn    { display: inline-block; margin-top: 20px; padding: 10px 20px;
                  background: #2d7a3a; color: white; border-radius: 6px;
                  text-decoration: none; font-size: 14px; }
        .footer { margin-top: 24px; font-size: 12px; color: #999; }
    </style>
</head>
<body>
    <div class="card">
        <div class="title">⚠️ {{ $titre }}</div>
        <div class="msg">{{ $corps }}</div>   {{-- ✅ $corps --}}
        @if($lien)
            <a href="{{ $lien }}" class="btn">Voir dans SGDA</a>
        @endif
        <div class="footer">
            Cet email est envoyé automatiquement par SGDA — Gestion des achats.<br>
            {{ now()->format('d/m/Y H:i') }}
        </div>
    </div>
</body>
</html>php artisan optimize:clear