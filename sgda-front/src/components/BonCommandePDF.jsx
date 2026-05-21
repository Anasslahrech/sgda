// src/components/BonCommandePDF.jsx
// Génère un PDF Bon de Commande — supporte fournisseur texte ET relation fournisseurRelation

export function imprimerBonCommande(bc) {
  const lignes = bc.lignes || [
    {
      designation:   bc.demande?.objet || '—',
      unite:         'U',
      quantite:      1,
      prix_unitaire: bc.montant_ht,
      montant_ttc:   bc.montant_ttc,
    },
  ]

  // ✅ Résolution fournisseur : relation catalogue en priorité, sinon champ texte
  const fournisseurNom     = bc.fournisseurRelation?.nom     || bc.fournisseur     || '—'
  const fournisseurAdresse = bc.adresse_fournisseur          || bc.fournisseurRelation?.adresse || ''
  const fournisseurVille   = bc.fournisseurRelation?.ville   || ''
  const fournisseurTel     = bc.fournisseurRelation?.telephone || ''
  const fournisseurIce     = bc.fournisseurRelation?.ice     || ''

  const montantHT  = Number(bc.montant_ht)  || lignes.reduce((s, l) => s + ((l.quantite || 0) * (l.prix_unitaire || 0)), 0)
  const tva        = Number(bc.tva)         || 20
  const montantTVA = montantHT * tva / 100
  const montantTTC = Number(bc.montant_ttc) || montantHT + montantTVA

  const montantEnLettres = n => `${Math.round(n).toLocaleString('fr-FR')} dirhams`

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8"/>
<title>Bon de Commande — ${bc.reference}</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: Arial, sans-serif; font-size: 11px; color: #000; background:#fff; padding: 20px 30px; }

  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
  .logo-block { display: flex; align-items: center; gap: 12px; }
  .logo-box {
    width: 70px; height: 55px; border: 2px solid #c00;
    display: flex; align-items: center; justify-content: center;
    font-weight: 900; font-size: 13px; color: #c00; letter-spacing: -1px;
  }
  .company-info { font-size: 9px; line-height: 1.5; color: #333; }
  .company-info strong { font-size: 11px; color: #000; }
  .title-bc {
    font-size: 16px; font-weight: 700; letter-spacing: 1px;
    border: 2px solid #000; padding: 6px 18px; align-self: center;
  }

  .info-row { display: flex; gap: 12px; margin-bottom: 10px; }
  .info-box { border: 1px solid #000; padding: 5px 10px; font-size: 10px; min-width: 130px; line-height: 1.6; }
  .info-box strong { display: block; font-size: 11px; }
  .fournisseur-box { border: 1px solid #000; padding: 5px 12px; font-size: 10px; flex: 1; line-height: 1.8; }
  .fournisseur-box strong { font-size: 11px; display: block; margin-bottom: 2px; }

  .intro { font-size: 9px; margin-bottom: 8px; font-style: italic; color: #333; }

  table { width: 100%; border-collapse: collapse; margin-bottom: 0; }
  table th {
    background: #e8e8e8; border: 1px solid #666;
    padding: 5px 6px; font-size: 10px; font-weight: 700; text-align: center;
  }
  table td { border: 1px solid #888; padding: 5px 6px; font-size: 10px; vertical-align: middle; }
  .col-no    { width: 5%;  text-align: center; }
  .col-desig { width: 42%; }
  .col-unite { width: 8%;  text-align: center; }
  .col-qte   { width: 10%; text-align: center; }
  .col-pu    { width: 15%; text-align: right; }
  .col-ttc   { width: 20%; text-align: right; font-weight: 600; }
  .empty-row td { height: 24px; }

  .totaux-block { display: flex; justify-content: space-between; align-items: flex-end; border: 1px solid #888; border-top: none; }
  .montant-lettres { flex: 1; padding: 6px 8px; font-size: 9px; border-right: 1px solid #888; line-height: 1.5; }
  .montant-lettres span { font-style: italic; }
  .totaux-table { width: 220px; }
  .totaux-table td { border: none; border-left: 1px solid #888; border-bottom: 1px solid #ccc; padding: 3px 8px; font-size: 10px; }
  .totaux-table td:first-child { font-weight: 600; }
  .totaux-table td:last-child  { text-align: right; font-weight: 600; }
  .totaux-table tr:last-child td { border-bottom: none; font-weight: 700; font-size: 11px; }

  .signature-block { margin-top: 24px; text-align: right; font-size: 9px; line-height: 1.8; }
  .signature-block .sig-company { font-weight: 700; font-size: 10px; }

  .footer { margin-top: 30px; border-top: 1px solid #ccc; padding-top: 6px; font-size: 8px; color: #555; text-align: center; line-height: 1.6; }

  @media print { body { padding: 10px 15px; } .no-print { display: none; } }
</style>
</head>
<body>

<div class="no-print" style="text-align:right; margin-bottom:12px;">
  <button onclick="window.print()" style="padding:8px 20px;background:#15803d;color:white;border:none;border-radius:6px;font-size:13px;cursor:pointer;font-weight:600;">
    🖨️ Imprimer / PDF
  </button>
</div>

<!-- EN-TÊTE -->
<div class="header">
  <div class="logo-block">
    <div class="logo-box">
      <div style="text-align:center;line-height:1.2;">
        <div style="font-size:8px;font-weight:900;color:#c00;">F.T.P.R</div>
        <div style="font-size:6px;color:#666;">TRAVAUX PUBLICS</div>
      </div>
    </div>
    <div class="company-info">
      <strong>${bc.client_nom || 'FTPR-SARL'}</strong><br/>
      N°16, Avenue Al Aaraar,<br/>
      Résidence Insaf, Hay Ryad - Rabat<br/>
      Tél : 05 37 57 08 67<br/>
      Tél : 06 62 38 83 35
    </div>
  </div>
  <div class="title-bc">BON DE COMMANDE</div>
</div>

<!-- INFO BC + FOURNISSEUR -->
<div class="info-row">
  <div class="info-box">
    <strong>N° BC: ${bc.reference}</strong>
    Date: ${bc.date_bc ? new Date(bc.date_bc).toLocaleDateString('fr-FR') : new Date().toLocaleDateString('fr-FR')}
  </div>
  <div class="fournisseur-box">
    <strong>Fournisseur : ${fournisseurNom}</strong>
    ${fournisseurAdresse ? `${fournisseurAdresse}` : ''}
    ${fournisseurVille   ? ` — ${fournisseurVille}` : ''}
    ${fournisseurTel     ? `<br/>Tél : ${fournisseurTel}` : ''}
    ${fournisseurIce     ? `<br/>ICE : ${fournisseurIce}` : ''}
  </div>
</div>

<!-- INTRO -->
<p class="intro">
  Suite à notre entretien téléphonique, vous trouverez le détail de notre commande dans le tableau ci-dessous :
</p>

<!-- TABLEAU LIGNES -->
<table>
  <thead>
    <tr>
      <th class="col-no">N°</th>
      <th class="col-desig">Désignation</th>
      <th class="col-unite">Unité</th>
      <th class="col-qte">Quantité</th>
      <th class="col-pu">P U</th>
      <th class="col-ttc">Montant TTC</th>
    </tr>
  </thead>
  <tbody>
    ${lignes.map((l, i) => {
      const pu  = parseFloat(l.prix_unitaire) || 0
      const qte = parseFloat(l.quantite)      || 0
      const ttc = l.montant_ttc || (pu * qte * (1 + tva / 100))
      return `
      <tr>
        <td class="col-no">${i + 1}</td>
        <td class="col-desig">${l.designation || '—'}</td>
        <td class="col-unite">${l.unite || 'U'}</td>
        <td class="col-qte">${qte.toLocaleString('fr-FR')}</td>
        <td class="col-pu">${pu.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td>
        <td class="col-ttc">${ttc.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td>
      </tr>`
    }).join('')}
    ${Array(Math.max(0, 5 - lignes.length)).fill('<tr class="empty-row"><td></td><td></td><td></td><td></td><td></td><td></td></tr>').join('')}
  </tbody>
</table>

<!-- TOTAUX -->
<div class="totaux-block">
  <div class="montant-lettres">
    Arrêté Le présent Bon de Commande à la Somme de :<br/>
    <span>${montantEnLettres(montantTTC)}</span>
  </div>
  <table class="totaux-table">
    <tr><td>TOTAL HT :</td><td>${montantHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td></tr>
    <tr><td>TVA ${tva}% :</td><td>${montantTVA.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td></tr>
    <tr><td>Total TTC :</td><td>${montantTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td></tr>
  </table>
</div>

<!-- SIGNATURE -->
<div class="signature-block">
  <div class="sig-company">Sté. ${bc.client_nom || 'FTPR-SARL'}</div>
  <div>Travaux Divers - Construction</div>
  <div>Rabat - Tél : 05 37 57 08 67</div>
  <div>Fax : 05 37 91 02 98</div>
  <div style="margin-top:40px;border-top:1px solid #ccc;display:inline-block;min-width:180px;padding-top:4px;font-size:9px;color:#666;">
    Cachet et Signature
  </div>
</div>

<!-- FOOTER -->
<div class="footer">
  Au capital de : 5 000.000 DHS · Affiliée à la CNSS sous le n° 7788691 ·
  Inscrit au registre du commerce Rabat, sous le n° 71445 ·
  N° de patente : 26398166 · ICE : 000048032000026
</div>

</body>
</html>`

  const win = window.open('', '_blank', 'width=900,height=700')
  win.document.write(html)
  win.document.close()
}