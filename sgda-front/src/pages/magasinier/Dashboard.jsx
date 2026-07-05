// src/pages/magasinier/Dashboard.jsx
import { useEffect, useState, useCallback } from 'react'
import { imprimerBonCommande } from '../../components/BonCommandePDF'
import api from '../../api/axios'

const KPI_COLORS = {
  amber:  { bg: '#fffbeb', val: '#92400e', sub: '#d97706', border: '#fde68a' },
  green:  { bg: '#f0fdf4', val: '#15803d', sub: '#16a34a', border: '#bbf7d0' },
  blue:   { bg: '#eff6ff', val: '#1d4ed8', sub: '#3b82f6', border: '#bfdbfe' },
  red:    { bg: '#fef2f2', val: '#b91c1c', sub: '#dc2626', border: '#fecaca' },
}

function Kpi({ label, value, sub, color = 'blue', icon }) {
  const c = KPI_COLORS[color]
  return (
    <div style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: 12, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 38, height: 38, borderRadius: 10, background: '#fff', border: `1px solid ${c.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={c.val} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={icon} />
        </svg>
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 10, fontWeight: 600, color: c.sub, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 2 }}>{label}</p>
        <p style={{ fontSize: 22, fontWeight: 800, color: c.val, letterSpacing: '-.05em', lineHeight: 1 }}>{value ?? '—'}</p>
        {sub && <p style={{ fontSize: 10, color: c.sub, marginTop: 3 }}>{sub}</p>}
      </div>
    </div>
  )
}

const ST_CLS = {
  en_attente: 'badge-amber',
  valide:     'badge-green',
  rejete:     'badge-red',
  en_cours:   'badge-blue',
  livre:      'badge-green',
  annule:     'badge-gray',
}
const ST_LBL = {
  en_attente: 'En attente',
  valide:     'Validé',
  rejete:     'Rejeté',
  en_cours:   'En cours',
  livre:      'Livré',
  annule:     'Annulé',
}

export default function MagasinierDashboard() {
  const [stats,      setStats]      = useState(null)
  const [bcs,        setBcs]        = useState([])
  const [bcLoading,  setBcLoading]  = useState(true)
  const [modal,      setModal]      = useState(null)
  const [selected,   setSelected]   = useState(null)
  const [motif,      setMotif]      = useState('')
  const [processing, setProcessing] = useState(false)
  const [actMsg,     setActMsg]     = useState('')

  const loadStats = useCallback(() => {
    api.get('/stats/magasinier')
      .then(r => setStats(r.data))
      .catch(() => {})
  }, [])

  const loadBcs = useCallback(async () => {
    setBcLoading(true)
    try {
      const r = await api.get('/bons-commande')
      setBcs((r.data.data || []).filter(b => b.statut === 'en_attente'))
    } catch {}
    finally { setBcLoading(false) }
  }, [])

  useEffect(() => { loadStats(); loadBcs() }, [loadStats, loadBcs])

  const flash = msg => { setActMsg(msg); setTimeout(() => setActMsg(''), 4000) }

  const valider = async b => {
    setProcessing(true)
    try {
      await api.post(`/bons-commande/${b.id}/valider`)
      flash(`✅ BC ${b.reference} validé ! Le comptable peut maintenant émettre un chèque.`)
      loadBcs(); loadStats()
      setModal(null)
    } catch (e) { toastError('Erreur', e.response?.data?.message || 'Erreur') }
    finally { setProcessing(false) }
  }

  const rejeter = async () => {
    if (!motif.trim()) return
    setProcessing(true)
    try {
      await api.post(`/bons-commande/${selected.id}/rejeter`, { motif })
      flash(`❌ BC ${selected.reference} rejeté.`)
      setModal(null); setMotif('')
      loadBcs(); loadStats()
    } catch (e) { toastError('Erreur', e.response?.data?.message || 'Erreur') }
    finally { setProcessing(false) }
  }

  if (!stats) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', fontSize: 13 }}>
      Chargement…
    </div>
  )

  const { kpis, statuts_bl, mois_labels, bl_data } = stats
  const maxBL = Math.max(...(bl_data || [1]), 1)
  const maxSt = Math.max(...(statuts_bl?.map(s => s.total) ?? [1]), 1)

  const stColors = { bloque: '#b91c1c', debloque: '#d97706', recu: '#15803d' }
  const stLabels = { bloque: 'Bloqué', debloque: 'Débloqué', recu: 'Reçu' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>

      {/* ── En-tête ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-1)', letterSpacing: '-.03em' }}>
            Tableau de bord — Magasinier
          </h1>
          <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>
            Réception et gestion des livraisons
          </p>
        </div>
        <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--green-darker)', background: 'var(--green-pale)', border: '1px solid var(--border-mid)', padding: '4px 10px', borderRadius: 7 }}>
          {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </span>
      </div>

      {/* ── Message flash ── */}
      {actMsg && (
        <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#166534' }}>
          {actMsg}
        </div>
      )}

      {/* ── KPIs ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10 }}>
        <Kpi label="À réceptionner" value={kpis.bls_debloques} color="amber"
          sub="BL débloqués"
          icon="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        <Kpi label="Bloqués" value={kpis.bls_bloques} color="red"
          sub="En attente chef"
          icon="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        <Kpi label="Reçus" value={kpis.bls_recus} color="green"
          sub="Total réceptionnés"
          icon="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        <Kpi label="Reçus ce mois" value={kpis.recus_ce_mois} color="blue"
          icon="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        <Kpi label="Délai moyen" value={kpis.delai_moyen != null ? `${kpis.delai_moyen}j` : '—'} color="blue"
          sub="livraison → réception"
          icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        <Kpi label="BC en attente" value={bcs.length} color="amber"
          sub="À valider"
          icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </div>

      {/* ── Bons de commande en attente ── */}
      <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>

        {/* En-tête section */}
        <div style={{ padding: '11px 16px', borderBottom: '1px solid var(--border-light)', background: '#fffbeb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)' }}>
              📋 Bons de commande en attente
            </p>
            <p style={{ fontSize: 10, color: '#d97706', marginTop: 2 }}>
              À examiner : valider pour envoi au comptable, ou rejeter vers le chef chantier
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {bcs.length > 0 && (
              <span className="badge badge-amber">{bcs.length} à valider</span>
            )}
            <button className="btn-action ghost" style={{ fontSize: 11 }} onClick={loadBcs}>
              ↻ Actualiser
            </button>
          </div>
        </div>

        {/* Tableau BC */}
        {bcLoading ? (
          <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: 'var(--text-3)' }}>
            Chargement…
          </div>
        ) : bcs.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', fontSize: 12, color: 'var(--text-3)' }}>
            🎉 Aucun bon de commande en attente de validation
          </div>
        ) : (
          <div className="data-table" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Objet / Demande</th>
                  <th>Chef chantier</th>
                  <th>Fournisseur</th>
                  <th>Montant TTC</th>
                  <th>Livraison prévue</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bcs.map(b => (
                  <tr key={b.id}>

                    {/* Référence */}
                    <td><code>{b.reference}</code></td>

                    {/* Objet */}
                    <td>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-1)' }}>
                        {b.demande?.objet || '—'}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-3)' }}>
                        {b.demande?.reference}
                      </div>
                    </td>

                    {/* Chef chantier */}
                    <td>
                      <div className="user-info">
                        <div className="avatar sm">
                          {(b.acheteur?.name || b.chef_chantier?.name || '?').charAt(0)}
                        </div>
                        <span style={{ fontSize: 12 }}>
                          {b.acheteur?.name || b.chef_chantier?.name || '—'}
                        </span>
                      </div>
                    </td>

                    {/* Fournisseur */}
                    <td><strong style={{ fontSize: 12 }}>{b.fournisseur}</strong></td>

                    {/* Montant TTC */}
                    <td>
                      <strong style={{ fontSize: 12 }}>
                        {Number(b.montant_ttc).toLocaleString('fr-FR')} MAD
                      </strong>
                    </td>

                    {/* Date livraison */}
                    <td style={{ fontSize: 12, color: 'var(--text-3)' }}>
                      {b.date_livraison_prevue
                        ? new Date(b.date_livraison_prevue).toLocaleDateString('fr-FR')
                        : '—'}
                    </td>

                    {/* Actions */}
                    <td>
                      <div className="row-actions">
                        <button
                          className="ic-btn"
                          title="Voir le détail"
                          onClick={() => { setSelected(b); setModal('view') }}
                        >👁</button>
                        <button
                          className="ic-btn"
                          title="Imprimer BC"
                          onClick={() => imprimerBonCommande(b)}
                        >🖨️</button>
                        <button
                          className="btn-action success sm"
                          onClick={() => valider(b)}
                          disabled={processing}
                        >✓ Valider</button>
                        <button
                          className="btn-action danger sm"
                          onClick={() => { setSelected(b); setMotif(''); setModal('rejeter') }}
                          disabled={processing}
                        >✕ Rejeter</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Graphiques ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>

        {/* Réceptions par mois */}
        <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '11px 16px', borderBottom: '1px solid var(--border-light)', background: 'var(--green-pale)' }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)' }}>Réceptions par mois</p>
            <p style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2 }}>BL réceptionnés (bons de sortie auto-générés)</p>
          </div>
          <div style={{ flex: 1, padding: '16px', display: 'flex', alignItems: 'flex-end', gap: 4, minHeight: 120 }}>
            {(bl_data || []).map((val, i) => (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 9, color: 'var(--text-3)', fontWeight: 600 }}>{val || ''}</span>
                <div style={{
                  width: '100%', borderRadius: '4px 4px 0 0',
                  height: `${Math.round((val / maxBL) * 100)}%`,
                  minHeight: val > 0 ? 4 : 0,
                  background: val > 0 ? 'linear-gradient(180deg, #10b981, #059669)' : '#f1f5f9',
                  transition: 'height .3s',
                }} />
                <span style={{ fontSize: 9, color: 'var(--text-3)' }}>
                  {mois_labels?.[i]?.slice(0, 3)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Statuts BL */}
        <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 16px', overflow: 'hidden' }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)', marginBottom: 12 }}>Statuts des livraisons</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {statuts_bl?.map(s => (
              <div key={s.statut}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{stLabels[s.statut] ?? s.statut}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: stColors[s.statut] ?? '#64748b' }}>{s.total}</span>
                </div>
                <div style={{ height: 6, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%',
                    width: `${Math.round(s.total / maxSt * 100)}%`,
                    background: stColors[s.statut] ?? '#64748b',
                    borderRadius: 4,
                  }} />
                </div>
              </div>
            ))}
          </div>

          {/* Rappel flux */}
          <div style={{ marginTop: 16, padding: '10px 12px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-2)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.05em' }}>
              Flux de réception
            </p>
            {[
              ['🔴', 'Bloqué',    'Chef chantier doit débloquer'],
              ['🟡', 'Débloqué',  'À réceptionner (vous)'],
              ['🟢', 'Reçu',      'Bon de sortie auto-généré'],
            ].map(([icon, label, desc]) => (
              <div key={label} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 6 }}>
                <span style={{ fontSize: 12, flexShrink: 0, marginTop: 1 }}>{icon}</span>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-1)' }}>{label}</span>
                  <span style={{ fontSize: 10, color: 'var(--text-3)', marginLeft: 4 }}>→ {desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════
          MODAL — Détail BC
      ══════════════════════════════════════════ */}
      {modal === 'view' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog" style={{ maxWidth: 600 }}>
            <div className="dialog-head">
              <h3>BC — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div className="detail-list">
                {[
                  ['Référence',        selected.reference],
                  ['Fournisseur',      selected.fournisseur],
                  ['Montant HT',       `${Number(selected.montant_ht).toLocaleString('fr-FR')} MAD`],
                  ['TVA',              `${selected.tva}%`],
                  ['Montant TTC',      `${Number(selected.montant_ttc).toLocaleString('fr-FR')} MAD`],
                  ['Livraison prévue', selected.date_livraison_prevue
                    ? new Date(selected.date_livraison_prevue).toLocaleDateString('fr-FR')
                    : '—'],
                  ['Chantier',         selected.chantier || '—'],
                  ['Chef Chantier',    selected.acheteur?.name || selected.chef_chantier?.name || '—'],
                  ['Demande',          selected.demande?.objet || '—'],
                  ['Notes',            selected.notes || '—'],
                ].map(([k, v], i) => (
                  <div key={i} className="detail-row">
                    <span>{k}</span><strong>{v}</strong>
                  </div>
                ))}
                <div className="detail-row">
                  <span>Statut</span>
                  <span className={`badge ${ST_CLS[selected.statut]}`}>{ST_LBL[selected.statut]}</span>
                </div>
              </div>

              {/* Lignes de commande */}
              {selected.lignes?.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-2)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                    Lignes de commande
                  </p>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                    <thead>
                      <tr style={{ background: 'var(--green-pale)' }}>
                        {['Désignation', 'Unité', 'Qté', 'P.U', 'TTC'].map(h => (
                          <th key={h} style={{ padding: '5px 8px', border: '1px solid var(--border-mid)', textAlign: h === 'Désignation' ? 'left' : h === 'P.U' || h === 'TTC' ? 'right' : 'center' }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {selected.lignes.map((l, i) => {
                        const pu  = parseFloat(l.prix_unitaire) || 0
                        const qte = parseFloat(l.quantite) || 0
                        const tva = parseFloat(selected.tva) || 20
                        const ttc = l.montant_ttc || (pu * qte * (1 + tva / 100))
                        return (
                          <tr key={i}>
                            <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>{l.designation}</td>
                            <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>{l.unite || 'U'}</td>
                            <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>{qte}</td>
                            <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'right' }}>{pu.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td>
                            <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 600 }}>{ttc.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
                <button className="btn-action ghost" onClick={() => imprimerBonCommande(selected)}>🖨️ Imprimer BC</button>
                {selected.statut === 'en_attente' && (
                  <>
                    <button className="btn-action danger" onClick={() => setModal('rejeter')} disabled={processing}>✕ Rejeter</button>
                    <button className="btn-action success" onClick={() => valider(selected)} disabled={processing}>✓ Valider</button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          MODAL — Rejeter BC
      ══════════════════════════════════════════ */}
      {modal === 'rejeter' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-sm">
            <div className="dialog-head">
              <h3>Rejeter — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 12px', marginBottom: 10, fontSize: 11 }}>
                <strong>{selected.fournisseur}</strong> · {Number(selected.montant_ttc).toLocaleString('fr-FR')} MAD
              </div>
              <div className="fg">
                <label>Motif du rejet *</label>
                <textarea
                  value={motif}
                  onChange={e => setMotif(e.target.value)}
                  placeholder="Expliquez la raison du rejet (quantité incorrecte, mauvais fournisseur…)"
                  rows={4}
                />
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
                <button
                  className="btn-action danger"
                  onClick={rejeter}
                  disabled={!motif.trim() || processing}
                >
                  {processing ? 'Rejet…' : '✕ Confirmer le rejet'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
