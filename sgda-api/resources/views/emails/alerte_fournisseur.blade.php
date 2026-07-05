<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<style>
  body  { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
  .card { background: #fff; border-radius: 8px; max-width: 580px; margin: 0 auto;
          padding: 32px; border-top: 4px solid #ef4444; }
  .badge { display: inline-block; background: #fee2e2; color: #991b1b;
           padding: 4px 12px; border-radius: 20px; font-size: 13px; font-weight: 700; }
  .title { font-size: 20px; font-weight: bold; color: #2c3e50; margin: 16px 0 8px; }
  .row   { display: flex; justify-content: space-between; padding: 8px 0;
           border-bottom: 1px solid #f3f4f6; font-size: 14px; }
  .lbl   { color: #6b7280; }
  .val   { font-weight: 600; color: #111827; }
  .alert-box { background: #fef2f2; border: 1px solid #fca5a5; border-radius: 8px;
               padding: 12px 16px; margin: 16px 0; font-size: 13px; color: #991b1b; }
  .btn   { display: inline-block; margin-top: 20px; padding: 11px 24px;
           background: #dc2626; color: white; border-radius: 6px;
           text-decoration: none; font-size: 14px; font-weight: 600; }
  .footer { margin-top: 24px; font-size: 11px; color: #9ca3af; border-top: 1px solid #f3f4f6; padding-top: 12px; }
</style>
</head>
<body>
<div class="card">
  <span class="badge">🏭 Délai fournisseur dépassé</span>
  <div class="title">{{ $fournisseur }} — BL non réceptionné</div>

  <div class="alert-box">
    ⚠️ Le bon de livraison <strong>{{ $referenceBL }}</strong> dépasse de
    <strong>{{ $joursDepasse }} jour(s)</strong> le délai habituel
    de {{ $delaiHabituel }} jours.
  </div>

  <div class="row"><span class="lbl">Fournisseur</span><span class="val">{{ $fournisseur }}</span></div>
  <div class="row"><span class="lbl">Référence BL</span><span class="val">{{ $referenceBL }}</span></div>
  <div class="row"><span class="lbl">Délai habituel</span><span class="val">{{ $delaiHabituel }} jours</span></div>
  <div class="row"><span class="lbl">Dépassement</span><span class="val" style="color:#b91c1c">{{ $joursDepasse }} jour(s)</span></div>

  <a href="{{ config('app.url') }}/admin/fournisseurs" class="btn">Voir dans SGDA</a>

  <div class="footer">
    Email automatique SGDA — Gestion des achats · {{ now()->format('d/m/Y H:i') }}
  </div>
</div>
</body>
</html>