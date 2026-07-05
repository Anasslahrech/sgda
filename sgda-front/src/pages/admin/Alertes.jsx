// src/pages/admin/Alertes.jsx
import { useState, useEffect, useCallback, useRef } from 'react'
import { alertesAPI }      from '../../api/alertes'
import { notificationsAPI } from '../../api/notifications'

// ── Méta-configuration des types d'alertes ─────────────────────
const ALERTE_META = {
  facture_echeance: {
    label: 'Factures échues',
    desc:  "Déclenche une alerte quand une facture dépasse sa date d'échéance sans paiement.",
    icon:  '🧾',
    badgeBg: '#fef9c3', badgeColor: '#92400e',
    colorTop: '#f59e0b',
  },
  livraison_retard: {
    label: 'Livraisons en retard',
    desc:  "Alerte quand un bon de commande n'est pas livré à la date prévue.",
    icon:  '🚛',
    badgeBg: '#dbeafe', badgeColor: '#1e40af',
    colorTop: '#3b82f6',
  },
  fournisseur_delai: {
    label: 'Délai fournisseur dépassé',
    desc:  'Alerte quand un fournisseur dépasse son délai habituel de livraison.',
    icon:  '🏭',
    badgeBg: '#fee2e2', badgeColor: '#991b1b',
    colorTop: '#ef4444',
  },
  cheque_echeance: {
    label: 'Chèques à échéance',
    desc:  "Alerte quand un chèque approche ou dépasse sa date d'échéance.",
    icon:  '📑',
    badgeBg: '#f5f3ff', badgeColor: '#6d28d9',
    colorTop: '#8b5cf6',
  },
  stock_faible: {
    label: 'Stock faible',
    desc:  'Alerte quand un article passe sous le seuil de stock minimum.',
    icon:  '📦',
    badgeBg: '#f0fdf4', badgeColor: '#15803d',
    colorTop: '#16a34a',
  },
}

// ── Toggle switch ──────────────────────────────────────────────
function Toggle({ checked, onChange }) {
  return (
    <div
      onClick={() => onChange(!checked)}
      style={{
        width: 38, height: 20, borderRadius: 99,
        background: checked ? '#16a34a' : '#d1d5db',
        cursor: 'pointer', position: 'relative',
        transition: 'background .2s', flexShrink: 0,
      }}
    >
      <div style={{
        position: 'absolute',
        top: 2, left: checked ? 20 : 2,
        width: 16, height: 16, borderRadius: 99,
        background: '#fff',
        transition: 'left .2s',
        boxShadow: '0 1px 3px rgba(0,0,0,.2)',
      }} />
    </div>
  )
}

// ── Hint jours ─────────────────────────────────────────────────
function hintJours(n) {
  if (n === 0) return 'Immédiat'
  if (n === 1) return '1 jour'
  if (n <= 7)  return `${n} jours`
  if (n <= 14) return '2 semaines'
  if (n <= 30) return '1 mois'
  return `${n} jours`
}

// ── Badge notification ─────────────────────────────────────────
function NotifBadge({ color, read }) {
  const colors = {
    red:    { dot: '#ef4444' },
    blue:   { dot: '#3b82f6' },
    amber:  { dot: '#d97706' },
    green:  { dot: '#16a34a' },
    purple: { dot: '#7c3aed' },
    gray:   { dot: '#6b7280' },
  }
  const c = colors[color] ?? colors.gray
  return (
    <div style={{
      width: 8, height: 8, borderRadius: 99,
      background: read ? '#d1d5db' : c.dot,
      flexShrink: 0, marginTop: 5,
    }} />
  )
}

// ── Page ───────────────────────────────────────────────────────
export default function AdminAlertes() {
  const [activeTab,   setActiveTab]   = useState('config')
  const [configs,     setConfigs]     = useState([])
  const [notifs,      setNotifs]      = useState([])
  const [loadingCfg,  setLoadingCfg]  = useState(true)
  const [loadingNtf,  setLoadingNtf]  = useState(true)
  const [isSaving,    setIsSaving]    = useState(false)
  const [isTesting,   setIsTesting]   = useState(false)
  const [testResult,  setTestResult]  = useState(null)
  const [search,      setSearch]      = useState('')
  const [filterColor, setFilterColor] = useState('')
  const [showUnread,  setShowUnread]  = useState(false)
  const saveTimer = useRef(null)

  // ── Chargement configs ─────────────────────────────────────
  const loadConfigs = useCallback(() => {
    setLoadingCfg(true)
    alertesAPI.list()
      .then(r => setConfigs(r.data))
      .catch(() => {})
      .finally(() => setLoadingCfg(false))
  }, [])

  // ── Chargement notifications ───────────────────────────────
  const loadNotifs = useCallback(() => {
    setLoadingNtf(true)
    notificationsAPI.list()
      .then(r => {
        const all = r.data?.notifications?.data ?? r.data?.notifications ?? r.data ?? []
       // ✅ Filtrer par data.type ou par couleur (ignore type: "tracking")
const alertes = all.filter(n => {
  const dataType = typeof n.data === 'string'
    ? JSON.parse(n.data || '{}')?.type
    : n.data?.type
  return dataType === 'alerte_auto'
    || n.color === 'red'
    || n.color === 'amber'
})
        setNotifs(alertes)
      })
      .catch(() => {})
      .finally(() => setLoadingNtf(false))
  }, [])

  useEffect(() => {
    loadConfigs()
    loadNotifs()
  }, [loadConfigs, loadNotifs])

  // ── Auto-save debounced ────────────────────────────────────
  function mettreAJour(config, field, value) {
    setConfigs(prev => prev.map(c =>
      c.id === config.id ? { ...c, [field]: value } : c
    ))
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      setIsSaving(true)
      try {
        await alertesAPI.update(config.id, { ...config, [field]: value })
      } catch {}
      setIsSaving(false)
    }, 800)
  }

  // ── Test d'alerte ──────────────────────────────────────────
  async function testerAlerte(type) {
    setIsTesting(true)
    setTestResult(null)
    try {
      await alertesAPI.test(type)
      setTestResult({ type, success: true, msg: 'Alerte de test envoyée avec succès !' })
      setTimeout(() => loadNotifs(), 1500)
    } catch {
      setTestResult({ type, success: false, msg: 'Échec du test — vérifiez la configuration.' })
    } finally {
      setIsTesting(false)
      setTimeout(() => setTestResult(null), 4000)
    }
  }

  // ── Marquer tout lu ────────────────────────────────────────
  async function marquerToutLu() {
    try {
      await notificationsAPI.markAllRead()
      setNotifs(prev => prev.map(n => ({ ...n, read: true })))
    } catch {}
  }

  // ── Supprimer une notif ────────────────────────────────────
  async function supprimerNotif(id) {
    try {
      await notificationsAPI.delete(id)
      setNotifs(prev => prev.filter(n => n.id !== id))
    } catch {}
  }

  // ── Supprimer toutes ───────────────────────────────────────
  async function supprimerToutes() {
    try {
      await notificationsAPI.deleteAll()
      setNotifs([])
    } catch {}
  }

  // ── Filtrage historique ────────────────────────────────────
  const notifsFiltrees = notifs.filter(n => {
    const matchSearch = !search
      || n.title?.toLowerCase().includes(search.toLowerCase())
      || n.message?.toLowerCase().includes(search.toLowerCase())
    const matchColor  = !filterColor || n.color === filterColor
    const matchUnread = !showUnread || !n.read
    return matchSearch && matchColor && matchUnread
  })

  const unreadCount = notifs.filter(n => !n.read).length

  // Types réellement pertinents pour ce rôle (configs est déjà filtré par l'API)
  const typesVisibles = configs.length > 0
    ? Object.entries(ALERTE_META).filter(([type]) => configs.some(c => c.type === type))
    : Object.entries(ALERTE_META)

  // ── Tabs ───────────────────────────────────────────────────
  const tabs = [
    { id: 'config',     label: 'Configuration', icon: '⚙️' },
    { id: 'historique', label: `Historique${unreadCount > 0 ? ` (${unreadCount})` : ''}`, icon: '📋' },
    { id: 'stats',      label: 'Statistiques',  icon: '📊' },
  ]

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>

      {/* ── En-tête ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>
            Gestion des alertes
          </h1>
          <p style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
            Configuration et historique des alertes automatiques
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {isSaving && (
            <span style={{ fontSize: 11, color: '#9ca3af', fontStyle: 'italic' }}>Sauvegarde…</span>
          )}
          {testResult && (
            <div style={{
              fontSize: 11, fontWeight: 600,
              padding: '5px 12px', borderRadius: 8,
              background: testResult.success ? '#dcfce7' : '#fee2e2',
              color: testResult.success ? '#15803d' : '#991b1b',
              border: `1px solid ${testResult.success ? '#bbf7d0' : '#fca5a5'}`,
            }}>
              {testResult.success ? '✅' : '❌'} {testResult.msg}
            </div>
          )}
        </div>
      </div>

      {/* ── Tabs ── */}
      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid #e5e7eb', flexShrink: 0 }}>
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{
              padding: '8px 16px', border: 'none', cursor: 'pointer',
              fontSize: 12, fontWeight: 600,
              background: activeTab === t.id ? '#f0fdf4' : 'transparent',
              color: activeTab === t.id ? '#166534' : '#6b7280',
              borderBottom: activeTab === t.id ? '2px solid #16a34a' : '2px solid transparent',
              borderRadius: '6px 6px 0 0',
              transition: 'all .15s',
              display: 'flex', alignItems: 'center', gap: 5,
            }}
          >
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {/* ── CONFIGURATION ── */}
      {activeTab === 'config' && (
        <div style={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          paddingBottom: 16,
        }}>
          {loadingCfg ? (
            <div style={{ textAlign: 'center', padding: '48px', color: '#9ca3af', fontSize: 13 }}>
              Chargement…
            </div>
          ) : configs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '64px 0', color: '#9ca3af' }}>
              <div style={{ fontSize: 40, marginBottom: 10 }}>⚙️</div>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#6b7280' }}>
                Aucune configuration d'alerte disponible
              </p>
              <p style={{ fontSize: 12, marginTop: 4 }}>
                Les alertes seront disponibles après la première synchronisation.
              </p>
            </div>
          ) : (
            configs.map(config => {
              const meta = ALERTE_META[config.type] ?? {
                label: config.type, desc: '', icon: '🔔',
                badgeBg: '#f3f4f6', badgeColor: '#374151',
                colorTop: '#6b7280',
              }
              return (
                <div
                  key={config.id}
                  style={{
                    background: '#fff',
                    border: '1px solid #e5e7eb',
                    borderTop: `3px solid ${meta.colorTop}`,
                    borderRadius: 12,
                    // ✅ overflow: hidden supprimé — empêchait l'affichage du footer/bouton
                  }}
                >
                  {/* Header card */}
                  <div style={{
                    display: 'flex', alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '14px 18px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                      <div style={{
                        width: 38, height: 38, borderRadius: 10,
                        background: meta.badgeBg,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 18, flexShrink: 0,
                      }}>
                        {meta.icon}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                          {meta.label}
                        </p>
                        <p style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                          {meta.desc}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                      <Toggle
                        checked={!!config.actif}
                        onChange={v => mettreAJour(config, 'actif', v)}
                      />
                      <span style={{
                        fontSize: 11, fontWeight: 600,
                        minWidth: 44, color: config.actif ? '#15803d' : '#9ca3af',
                      }}>
                        {config.actif ? 'Actif' : 'Inactif'}
                      </span>
                    </div>
                  </div>

                  {/* Paramètres — visibles si actif */}
                  {config.actif && (
                    <>
                      <div style={{
                        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: 16, padding: '14px 18px',
                        borderTop: '1px solid #f3f4f6',
                        background: '#fafafa',
                      }}>
                        {/* Seuil */}
                        <div>
                          <p style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>
                            Seuil (jours)
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <input
                              type="number" min={0} max={90}
                              value={config.seuil_jours ?? 0}
                              onChange={e => mettreAJour(config, 'seuil_jours', parseInt(e.target.value) || 0)}
                              style={{
                                width: 56, padding: '5px 8px', fontSize: 13, fontWeight: 600,
                                border: '1px solid #e5e7eb', borderRadius: 8,
                                background: '#fff', textAlign: 'center', outline: 'none',
                              }}
                            />
                            <span style={{ fontSize: 11, color: '#6b7280' }}>
                              {hintJours(config.seuil_jours ?? 0)}
                            </span>
                          </div>
                        </div>

                        {/* Notif in-app */}
                        <div>
                          <p style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>
                            Notification in-app
                          </p>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={!!config.notification_actif}
                              onChange={e => mettreAJour(config, 'notification_actif', e.target.checked)}
                              style={{ width: 15, height: 15, accentColor: '#16a34a' }}
                            />
                            <span style={{ fontSize: 12, color: '#374151' }}>Activer</span>
                            <span style={{
                              fontSize: 10, fontWeight: 700,
                              padding: '2px 8px', borderRadius: 99,
                              background: config.notification_actif ? '#dcfce7' : '#f3f4f6',
                              color: config.notification_actif ? '#15803d' : '#9ca3af',
                            }}>
                              {config.notification_actif ? 'ON' : 'OFF'}
                            </span>
                          </label>
                        </div>

                        {/* Email */}
                        <div>
                          <p style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>
                            Email
                          </p>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={!!config.email_actif}
                              onChange={e => mettreAJour(config, 'email_actif', e.target.checked)}
                              style={{ width: 15, height: 15, accentColor: '#16a34a' }}
                            />
                            <span style={{ fontSize: 12, color: '#374151' }}>Activer</span>
                            <span style={{
                              fontSize: 10, fontWeight: 700,
                              padding: '2px 8px', borderRadius: 99,
                              background: config.email_actif ? '#dbeafe' : '#f3f4f6',
                              color: config.email_actif ? '#1d4ed8' : '#9ca3af',
                            }}>
                              {config.email_actif ? 'ON' : 'OFF'}
                            </span>
                          </label>
                        </div>
                      </div>

                      {/* ✅ Footer card avec bouton "Tester maintenant" */}
                      <div style={{
                        display: 'flex', alignItems: 'center',
                        justifyContent: 'space-between', gap: 8,
                        padding: '10px 18px',
                        borderTop: '1px solid #f3f4f6',
                        background: '#fff',
                        borderRadius: '0 0 12px 12px',
                        flexWrap: 'wrap',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 11, color: '#9ca3af' }}>Destinataires :</span>
                          {(typeof config.roles_destinataires === 'string'
  ? JSON.parse(config.roles_destinataires || '[]')
  : (config.roles_destinataires ?? [])
).map(role => (
                            <span key={role} style={{
                              fontSize: 10, fontWeight: 700,
                              padding: '3px 10px', borderRadius: 99,
                              background: meta.badgeBg,
                              color: meta.badgeColor,
                              letterSpacing: '.02em',
                            }}>
                              {role.toUpperCase()}
                            </span>
                          ))}
                        </div>
                        <button
                          onClick={() => testerAlerte(config.type)}
                          disabled={isTesting}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 6,
                            padding: '7px 16px', fontSize: 12, fontWeight: 600,
                            border: '1px solid #bbf7d0', borderRadius: 8,
                            background: '#f0fdf4', color: '#166534',
                            cursor: isTesting ? 'not-allowed' : 'pointer',
                            opacity: isTesting ? .5 : 1,
                            transition: 'all .15s',
                          }}
                        >
                          <span>▶</span>
                          {isTesting ? 'Test en cours…' : 'Tester maintenant'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )
            })
          )}
        </div>
      )}

      {/* ── HISTORIQUE ── */}
      {activeTab === 'historique' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>

          {/* Barre d'outils */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0, flexWrap: 'wrap' }}>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher dans les alertes…"
              style={{
                flex: 1, minWidth: 160, border: '1px solid #d1fae5', borderRadius: 8,
                padding: '6px 12px', fontSize: 12, outline: 'none', background: '#f9fafb',
              }}
            />
            <select
              value={filterColor}
              onChange={e => setFilterColor(e.target.value)}
              style={{
                border: '1px solid #d1fae5', borderRadius: 8, padding: '6px 10px',
                fontSize: 12, background: '#f9fafb', cursor: 'pointer',
              }}
            >
              <option value="">Toutes les couleurs</option>
              <option value="red">🔴 Rouge</option>
              <option value="amber">🟠 Orange</option>
              <option value="blue">🔵 Bleu</option>
              <option value="green">🟢 Vert</option>
            </select>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer', color: '#374151' }}>
              <input
                type="checkbox"
                checked={showUnread}
                onChange={e => setShowUnread(e.target.checked)}
                style={{ accentColor: '#16a34a' }}
              />
              Non lues seulement
            </label>
            {unreadCount > 0 && (
              <button
                onClick={marquerToutLu}
                style={{
                  padding: '5px 12px', borderRadius: 8, border: '1px solid #bbf7d0',
                  background: '#f0fdf4', color: '#166534', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                }}
              >
                ✓ Tout marquer lu ({unreadCount})
              </button>
            )}
            {notifs.length > 0 && (
              <button
                onClick={supprimerToutes}
                style={{
                  padding: '5px 12px', borderRadius: 8, border: '1px solid #fca5a5',
                  background: '#fef2f2', color: '#991b1b', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                }}
              >
                🗑 Tout supprimer
              </button>
            )}
            <button
              onClick={loadNotifs}
              style={{
                padding: '5px 10px', borderRadius: 8, border: '1px solid #e5e7eb',
                background: '#f9fafb', color: '#6b7280', fontSize: 11, cursor: 'pointer',
              }}
            >↻</button>
          </div>

          {/* Compteur */}
          <div style={{ fontSize: 11, color: '#6b7280', flexShrink: 0 }}>
            {notifsFiltrees.length} alerte(s) affichée(s)
            {unreadCount > 0 && (
              <span style={{ color: '#ef4444', fontWeight: 700, marginLeft: 6 }}>
                · {unreadCount} non lue(s)
              </span>
            )}
          </div>

          {/* Liste */}
          <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {loadingNtf ? (
              <div style={{ textAlign: 'center', padding: '48px', color: '#9ca3af', fontSize: 13 }}>
                Chargement…
              </div>
            ) : notifsFiltrees.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '64px 0', color: '#9ca3af' }}>
                <div style={{ fontSize: 40, marginBottom: 10 }}>✅</div>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#6b7280' }}>
                  Aucune alerte trouvée
                </p>
                <p style={{ fontSize: 12, marginTop: 4 }}>
                  {search || filterColor || showUnread
                    ? 'Essayez de modifier vos filtres.'
                    : "Les alertes apparaîtront ici dès qu'une anomalie est détectée."}
                </p>
              </div>
            ) : (
              notifsFiltrees.map(notif => {
                const colorMap = {
                  red:    { bg: '#fef2f2', border: '#fca5a5', titleColor: '#991b1b' },
                  amber:  { bg: '#fff7ed', border: '#fed7aa', titleColor: '#92400e' },
                  blue:   { bg: '#eff6ff', border: '#bfdbfe', titleColor: '#1e40af' },
                  green:  { bg: '#f0fdf4', border: '#bbf7d0', titleColor: '#15803d' },
                  purple: { bg: '#f5f3ff', border: '#ddd6fe', titleColor: '#6d28d9' },
                }
                const cm = colorMap[notif.color] ?? { bg: '#f9fafb', border: '#e5e7eb', titleColor: '#374151' }
                return (
                  <div
                    key={notif.id}
                    style={{
                      display: 'flex', alignItems: 'flex-start', gap: 10,
                      padding: '10px 14px', borderRadius: 10,
                      border: `1px solid ${cm.border}`,
                      background: notif.read ? '#fafafa' : cm.bg,
                      opacity: notif.read ? 0.75 : 1,
                      transition: 'opacity .2s',
                    }}
                  >
                    <NotifBadge color={notif.color} read={notif.read} />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{
                        fontSize: 12, fontWeight: 700,
                        color: notif.read ? '#6b7280' : cm.titleColor,
                        margin: 0,
                      }}>
                        {notif.icon && <span style={{ marginRight: 5 }}>{notif.icon}</span>}
                        {notif.title}
                      </p>
                      <p style={{ fontSize: 11, color: '#6b7280', marginTop: 3, lineHeight: 1.5 }}>
                        {notif.message}
                      </p>
                      {(() => {
  const d = typeof notif.data === 'string' ? JSON.parse(notif.data || '{}') : (notif.data ?? {})
  return d.type ? (
    <span style={{
      display: 'inline-block', marginTop: 4,
      fontSize: 10, color: '#9ca3af',
      background: '#f3f4f6', padding: '2px 6px',
      borderRadius: 4,
    }}>{d.type}</span>
  ) : null
})()}
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>
                      <p style={{ fontSize: 10, color: '#9ca3af', margin: 0 }}>
                        {new Date(notif.created_at).toLocaleDateString('fr-FR', {
                          day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                        })}
                      </p>
                      {!notif.read && (
                        <span style={{
                          fontSize: 9, fontWeight: 700,
                          padding: '2px 6px', borderRadius: 99,
                          background: '#ef4444', color: '#fff',
                        }}>
                          NEW
                        </span>
                      )}
                      <button
                        onClick={() => supprimerNotif(notif.id)}
                        style={{
                          padding: '2px 8px', borderRadius: 6, border: '1px solid #e5e7eb',
                          background: '#f9fafb', color: '#9ca3af',
                          fontSize: 10, cursor: 'pointer',
                        }}
                      >🗑</button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* ── STATISTIQUES ── */}
      {activeTab === 'stats' && (
        <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>

          {/* KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {[
              { label: 'Total alertes',  value: notifs.length,                                     bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
              { label: 'Non lues',       value: unreadCount,                                        bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
              { label: 'Alertes rouges', value: notifs.filter(n => n.color === 'red').length,       bg: '#fef2f2', color: '#dc2626', border: '#fca5a5' },
              { label: 'Alertes orange', value: notifs.filter(n => n.color === 'amber').length,     bg: '#fff7ed', color: '#d97706', border: '#fed7aa' },
            ].map(k => (
              <div key={k.label} style={{
                background: k.bg, border: `1px solid ${k.border}`,
                borderRadius: 10, padding: '10px 14px',
              }}>
                <p style={{ fontSize: 10, fontWeight: 600, color: k.color, textTransform: 'uppercase', letterSpacing: '.06em', margin: 0 }}>{k.label}</p>
                <p style={{ fontSize: 26, fontWeight: 800, color: k.color, margin: '2px 0 0', lineHeight: 1 }}>{k.value}</p>
              </div>
            ))}
          </div>

          {/* Répartition par type */}
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: '16px' }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>
              Répartition par type d'alerte
            </p>
            {typesVisibles.map(([type, meta]) => {
              const count = notifs.filter(n => n.type === type || n.type === 'alerte_auto').length
              const max   = Math.max(...typesVisibles.map(([t]) => notifs.filter(n => n.type === t).length), 1)
              return (
                <div key={type} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, color: '#374151' }}>{meta.icon} {meta.label}</span>
                    <span style={{ fontWeight: 700, color: '#0f172a' }}>{count}</span>
                  </div>
                  <div style={{ height: 5, background: '#f3f4f6', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${Math.round(count / max * 100)}%`,
                      background: meta.colorTop,
                      borderRadius: 3,
                    }} />
                  </div>
                </div>
              )
            })}
          </div>

          {/* État des configurations */}
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: '16px' }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>
              État des configurations
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {configs.map(c => {
                const meta = ALERTE_META[c.type] ?? { label: c.type, icon: '🔔', badgeBg: '#f3f4f6', badgeColor: '#374151' }
                return (
                  <div key={c.id} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 12px', borderRadius: 8,
                    background: c.actif ? meta.badgeBg : '#f9fafb',
                    border: `1px solid ${c.actif ? '#e5e7eb' : '#f3f4f6'}`,
                    opacity: c.actif ? 1 : 0.6,
                  }}>
                    <span style={{ fontSize: 16 }}>{meta.icon}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 11, fontWeight: 600, color: '#374151', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {meta.label}
                      </p>
                      <p style={{ fontSize: 10, color: '#9ca3af', margin: '2px 0 0' }}>
                        Seuil : {c.seuil_jours ?? 0}j · Email : {c.email_actif ? '✅' : '❌'} · Notif : {c.notification_actif ? '✅' : '❌'}
                      </p>
                    </div>
                    <span style={{
                      fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 99,
                      background: c.actif ? '#dcfce7' : '#f3f4f6',
                      color: c.actif ? '#15803d' : '#9ca3af',
                    }}>
                      {c.actif ? 'Actif' : 'Off'}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}