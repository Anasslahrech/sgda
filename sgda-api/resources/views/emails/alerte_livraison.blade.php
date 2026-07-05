<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<style>
  body  { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
  .card { background: #fff; border-radius: 8px; max-width: 580px; margin: 0 auto;
          padding: 32px; border-top: 4px solid #3b82f6; }
  .badge { display: inline-block; background: #dbeafe; color: #1e40af;
           padding: 4px 12px; border-radius: 20px; font-size: 13px; font-weight: 700; }
  .title { font-size: 20px; font-weight: bold; color: #2c3e50; margin: 16px 0 8px; }
  .row   { display: flex; justify-content: space-between; padding: 8px 0;
           border-bottom: 1px solid #f3f4f6; font-size: 14px; }
  .lbl   { color: #6b7280; }
  .val   { font-weight: 600; color: #111827; }
  .alert-box { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px;
               padding: 12px 16px; margin: 16px 0; font-size: 13px; color: #1e40af; }
  .btn   { display: inline-block; margin-top: 20px; padding: 11px 24px;
           background: #2563eb; color: white; border-radius: 6px;
           text-decoration: none; font-size: 14px; font-weight: 600; }
  .footer { margin-top: 24px; font-size: 11px; color: #9ca3af; border-top: 1px solid #f3f4f6; padding-top: 12px; }
</style>
</head>
<body>
<div class="card">
  <span class="badge">🚛 Livraison en retard</span>
  <div class="title">BC {{ $reference }} non livré</div>

  <div class="alert-box">
    ⚠️ La livraison prévue le <strong>{{ $datePrevue }}</strong> accuse
    <strong>{{ $joursRetard }} jour(s)</strong> de retard.
  </div>

  <div class="row"><span class="lbl">Référence BC</span><span class="val">{{ $reference }}</span></div>
  <div class="row"><span class="lbl">Fournisseur</span><span class="val">{{ $fournisseur }}</span></div>
  <div class="row"><span class="lbl">Date prévue</span><span class="val">{{ $datePrevue }}</span></div>
  <div class="row"><span class="lbl">Retard</span><span class="val" style="color:#b91c1c">{{ $joursRetard }} jour(s)</span></div>
  @if($chantier)
  <div class="row"><span class="lbl">Chantier</span><span class="val">{{ $chantier }}</span></div>
  @endif

  <a href="{{ config('app.url') }}/magasinier/bons-commande" class="btn">Voir dans SGDA</a>

  <div class="footer">
    Email automatique SGDA — Gestion des achats · {{ now()->format('d/m/Y H:i') }}
  </div>
</div>
</body>
</html>