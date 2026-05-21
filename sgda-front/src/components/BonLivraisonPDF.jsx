// src/components/BonLivraisonPDF.jsx

export function imprimerBonLivraison(bl) {
  const bc = bl.bon_commande || {}

  // lignes : d'abord sur le BL (champ JSON propre), sinon sur le BC
  const lignes = (bl.lignes && bl.lignes.length > 0)
    ? bl.lignes
    : (bc.lignes && bc.lignes.length > 0)
      ? bc.lignes
      : [{ designation: bc.demande?.objet || '—', unite: 'UN', quantite: 1 }]

  // Champs directs du BL (propres au modèle BonLivraison)
  const chantier     = bl.chantier     || bc.chantier     || '—'
  const depart       = bl.depart       || 'DEPART'
  const transporteur = bl.transporteur || 'LUI MÊME'
  const matricule    = bl.matricule    || ''
  const clientNom    = bl.client_nom   || bc.client_nom   || 'FTPR-FILALI TRAVAUX PUBLIC ET RENOISSEMENT'

  // Champs du BC lié
  const fournisseur  = bc.fournisseur  || '—'
  const bcReference  = bc.reference    || '—'
  const chefChantier = bc.chef_chantier?.name || bc.acheteur?.name || '—'

  const dateDoc = bl.date_reception
    ? new Date(bl.date_reception).toLocaleDateString('fr-FR')
    : bl.date_livraison
      ? new Date(bl.date_livraison).toLocaleDateString('fr-FR')
      : new Date().toLocaleDateString('fr-FR')

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8"/>
<title>Bon de Livraison — ${bl.reference}</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: Arial, sans-serif; font-size: 11px; color: #000; background: #fff; padding: 24px 32px; }

  .header { display: flex; justify-content: space-between; align-items: center; border: 1px solid #999; }
  .logo-area { padding: 10px 16px; border-right: 1px solid #999; min-width: 160px; text-align: center; }
  .logo-circle { width: 44px; height: 44px; border: 2px solid #c00; border-radius: 50%; margin: 0 auto 4px; display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: 900; color: #c00; }
  .logo-name { font-size: 8px; font-weight: 700; letter-spacing: 1px; }
  .title-center { flex: 1; text-align: center; font-size: 15px; font-weight: 700; letter-spacing: 2px; padding: 14px; border-right: 1px solid #999; }
  .bl-ref-box { min-width: 150px; padding: 8px 14px; text-align: center; }
  .bl-ref-label { font-size: 9px; color: #555; }
  .bl-ref-value { font-size: 17px; font-weight: 900; letter-spacing: 1px; margin-top: 2px; }

  .info-grid { border: 1px solid #999; border-top: none; display: grid; }
  .info-grid.cols3 { grid-template-columns: 1fr 1fr 1fr; }
  .info-grid.cols2 { grid-template-columns: 1fr 1fr; }
  .info-grid.cols21 { grid-template-columns: 2fr 1fr; }
  .info-cell { border-right: 1px solid #999; }
  .info-cell:last-child { border-right: none; }
  .info-label { font-size: 8px; color: #555; font-weight: 600; padding: 3px 8px; border-bottom: 1px solid #ddd; text-transform: uppercase; letter-spacing:.3px; }
  .info-value { font-size: 11px; font-weight: 700; padding: 5px 8px; min-height: 24px; }
  .info-value.big { font-size: 13px; }

  .lines-table { width: 100%; border-collapse: collapse; border: 1px solid #999; border-top: none; }
  .lines-table th { background: #f0f0f0; border: 1px solid #999; padding: 6px 8px; font-size: 10px; font-weight: 700; text-align: center; }
  .lines-table td { border: 1px solid #ccc; padding: 5px 8px; font-size: 10px; vertical-align: middle; }
  .col-qte { width: 12%; text-align: center; }
  .col-unite { width: 10%; text-align: center; }
  .col-desig { width: 78%; }
  .empty-row td { height: 22px; }

  .reception-note { margin-top: 14px; font-size: 10px; line-height: 2; }
  .reception-note b { font-weight: 700; }

  .sig-row { display: flex; border: 1px solid #999; margin-top: 20px; }
  .sig-col { flex: 1; border-right: 1px solid #999; padding: 8px 10px; min-height: 80px; }
  .sig-col:last-child { border-right: none; }
  .sig-title { font-size: 9px; font-weight: 700; border-bottom: 1px solid #ddd; padding-bottom: 4px; margin-bottom: 6px; text-transform: uppercase; }
  .sig-content { font-size: 10px; min-height: 50px; }

  .page-info { text-align: right; font-size: 8px; color: #888; margin-top: 6px; }
  .footer { margin-top: 14px; border-top: 1px solid #ccc; padding-top: 6px; font-size: 8px; color: #555; text-align: center; line-height: 1.7; }
  @media print { body { padding: 10px 16px; } .no-print { display: none; } }
</style>
</head>
<body>

<div class="no-print" style="text-align:right;margin-bottom:12px;">
  <button onclick="window.print()" style="padding:8px 20px;background:#1d4ed8;color:white;border:none;border-radius:6px;font-size:13px;cursor:pointer;font-weight:600;">🖨️ Imprimer / PDF</button>
</div>

<!-- EN-TÊTE -->
<div class="header">
  <div class="logo-area">
    <div class="logo-circle">FTPR</div>
    <div class="logo-name">FTPR-SARL</div>
    <div style="font-size:7px;color:#888;margin-top:2px;">TRAVAUX PUBLICS</div>
  </div>
  <div class="title-center">BON DE LIVRAISON</div>
  <div class="bl-ref-box">
    <div class="bl-ref-label">BL N°</div>
    <div class="bl-ref-value">${bl.reference}</div>
  </div>
</div>

<!-- Client | BC N° | Date -->
<div class="info-grid cols3">
  <div class="info-cell">
    <div class="info-label">Client</div>
    <div class="info-value">${clientNom}</div>
  </div>
  <div class="info-cell">
    <div class="info-label">B.C N°</div>
    <div class="info-value big">${bcReference}</div>
  </div>
  <div class="info-cell">
    <div class="info-label">Date</div>
    <div class="info-value big">${dateDoc}</div>
  </div>
</div>

<!-- Chantier | Chef Chantier -->
<div class="info-grid cols2" style="border-top:none;">
  <div class="info-cell">
    <div class="info-label">Chantier</div>
    <div class="info-value">${chantier}</div>
  </div>
  <div class="info-cell">
    <div class="info-label">Chef Chantier</div>
    <div class="info-value">${chefChantier}</div>
  </div>
</div>

<!-- Fournisseur | Départ -->
<div class="info-grid cols2" style="border-top:none;">
  <div class="info-cell">
    <div class="info-label">Fournisseur</div>
    <div class="info-value">${fournisseur}</div>
  </div>
  <div class="info-cell">
    <div class="info-label">Départ</div>
    <div class="info-value">${depart}</div>
  </div>
</div>

<!-- TABLEAU LIGNES -->
<table class="lines-table">
  <thead>
    <tr>
      <th class="col-qte">Quantité</th>
      <th class="col-unite">Unité</th>
      <th class="col-desig" style="text-align:left;">Désignation</th>
    </tr>
  </thead>
  <tbody>
    ${lignes.map(l => `
    <tr>
      <td class="col-qte">${parseFloat(l.quantite) || ''}</td>
      <td class="col-unite">${l.unite || 'UN'}</td>
      <td class="col-desig">${l.designation || '—'}</td>
    </tr>`).join('')}
    ${Array(Math.max(0, 8 - lignes.length)).fill(`<tr class="empty-row"><td></td><td></td><td></td></tr>`).join('')}
  </tbody>
</table>

<!-- NOTE RÉCEPTION -->
<div class="reception-note">
  Reçu les marchandises ci-dessus conforme à la commande.<br/>
  <b>Matricule :</b> ${matricule || '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <b>Transporteur :</b> ${transporteur}
  ${bl.observations ? `<br/><b>Observations :</b> ${bl.observations}` : ''}
</div>

<!-- SIGNATURES -->
<div class="sig-row">
  <div class="sig-col">
    <div class="sig-title">Signature du chauffeur</div>
    <div class="sig-content">&nbsp;</div>
  </div>
  <div class="sig-col">
    <div class="sig-title">Signature du responsable</div>
    <div class="sig-content">${bl.receptionnaire?.name || '&nbsp;'}</div>
  </div>
  <div class="sig-col">
    <div class="sig-title">Cachet et Signature Client</div>
    <div class="sig-content">&nbsp;</div>
  </div>
</div>

<div class="page-info">Page 1/1</div>

<div class="footer">
  S.A.R.L.A.U au capital de 5 000.000 DHS · N°16, Avenue Al Aaraar, Résidence Insaf, Hay Ryad - Rabat<br/>
  Tél : 05 37 57 08 67 · Fax : 05 37 91 02 98 · RC : 71445 · ICE : 000048032000026
</div>

</body>
</html>`

  const win = window.open('', '_blank', 'width=860,height=700')
  win.document.write(html)
  win.document.close()
}