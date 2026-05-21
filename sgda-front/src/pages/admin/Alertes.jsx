// src/pages/admin/Alertes.jsx
import { useState, useEffect, useCallback } from 'react';
import { alertesAPI } from '../../api/alertes';
import { notificationsAPI } from '../../api/notifications';

const TYPE_META = {
  facture_echeance: {
    label      : 'Factures échues',
    desc       : 'Alerte quand une facture non payée approche ou dépasse son échéance',
    icon       : '🧾',
    borderLeft : 'border-l-[3px] border-l-amber-400',
    iconBg     : 'bg-orange-50 text-orange-500',
    roleBadge  : 'bg-orange-100 text-orange-700',
    paramBg    : 'bg-orange-50/40',
  },
  livraison_retard: {
    label      : 'Livraisons en retard',
    desc       : "Alerte quand un bon de commande n'est pas livré à la date prévue",
    icon       : '🚛',
    borderLeft : 'border-l-[3px] border-l-yellow-400',
    iconBg     : 'bg-yellow-50 text-yellow-600',
    roleBadge  : 'bg-yellow-100 text-yellow-700',
    paramBg    : 'bg-yellow-50/40',
  },
  fournisseur_delai: {
    label      : 'Délai fournisseur dépassé',
    desc       : 'Alerte quand un BL non réceptionné dépasse le délai habituel du fournisseur',
    icon       : '🏭',
    borderLeft : 'border-l-[3px] border-l-red-400',
    iconBg     : 'bg-red-50 text-red-500',
    roleBadge  : 'bg-red-100 text-red-700',
    paramBg    : 'bg-red-50/30',
  },
};

function hintJours(n) {
  const v = parseInt(n) || 0;
  return v === 0 ? 'Alerte le jour J' : `Alerte ${v}j avant`;
}

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        position: 'relative',
        width: 40,
        height: 22,
        borderRadius: 11,
        background: checked ? '#22c55e' : '#d1d5db',
        border: 'none',
        cursor: 'pointer',
        transition: 'background .2s',
        flexShrink: 0,
        padding: 0,
      }}
    >
      <span style={{
        position: 'absolute',
        top: 3,
        left: checked ? 21 : 3,
        width: 16,
        height: 16,
        borderRadius: '50%',
        background: '#fff',
        boxShadow: '0 1px 3px rgba(0,0,0,.2)',
        transition: 'left .2s',
        display: 'block',
      }} />
    </button>
  );
}

export default function Alertes() {
  const [configs, setConfigs]     = useState([]);
  const [notifs, setNotifs]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(null);
  const [testing, setTesting]     = useState(null);
  const [toast, setToast]         = useState(null);
  const [activeTab, setActiveTab] = useState('config');

  const charger = useCallback(async () => {
    setLoading(true);
    try {
      const [configsRes, notifsRes] = await Promise.all([
        alertesAPI.getConfigs(),
        notificationsAPI.getAll().catch(() => ({ data: [] })),
      ]);
      setConfigs(Array.isArray(configsRes.data) ? configsRes.data : []);
      const raw = notifsRes.data?.data ?? notifsRes.data ?? [];
      setNotifs(Array.isArray(raw) ? raw.filter(n => n.data?.type === 'alerte_auto') : []);
    } catch {
      afficherToast('Erreur lors du chargement.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  const afficherToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const mettreAJour = async (config, champ, valeur) => {
    setConfigs(prev => prev.map(c => c.id === config.id ? { ...c, [champ]: valeur } : c));
    setSaving(config.id);
    try {
      await alertesAPI.updateConfig(config.id, { [champ]: valeur });
      afficherToast('Configuration sauvegardée.');
    } catch {
      setConfigs(prev => prev.map(c => c.id === config.id ? { ...c, [champ]: config[champ] } : c));
      afficherToast('Erreur lors de la sauvegarde.', 'error');
    } finally {
      setSaving(null);
    }
  };

  const testerAlerte = async (type) => {
    setTesting(type);
    try {
      await alertesAPI.testerAlerte(type);
      afficherToast(`Alerte "${TYPE_META[type]?.label}" déclenchée. Vérifiez vos notifications.`);
      setTimeout(charger, 1500);
    } catch {
      afficherToast('Erreur lors du test.', 'error');
    } finally {
      setTesting(null);
    }
  };

  const stats = {
    total      : notifs.length,
    nonLues    : notifs.filter(n => !n.read).length,
    factures   : notifs.filter(n => n.data?.dedup?.startsWith('facture')).length,
    livraisons : notifs.filter(n => n.data?.dedup?.startsWith('livraison')).length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-green-600" />
        <span className="ml-3 text-sm text-gray-500">Chargement des alertes...</span>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">

      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-green-50 border-green-200 text-green-700'
          }`}
        >
          <span>{toast.type === 'error' ? '✕' : '✓'}</span>
          {toast.message}
        </div>
      )}

      {/* En-tête */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Moteur d'alertes</h1>
          <p className="text-sm text-gray-500 mt-1">
            Configuration et historique des alertes automatiques
          </p>
        </div>
        <button
          onClick={charger}
          className="flex items-center gap-2 px-4 py-2 text-sm border border-gray-200 rounded-lg bg-white text-gray-600 hover:bg-gray-50 transition-colors shrink-0"
        >
          <span>↻</span> Actualiser
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-gray-50 rounded-xl p-4">
          <p className="text-xs uppercase tracking-wide text-gray-400 mb-1">Total alertes</p>
          <p className="text-3xl font-semibold text-gray-800">{stats.total}</p>
        </div>
        <div className="bg-red-50 rounded-xl p-4">
          <p className="text-xs uppercase tracking-wide text-red-400 mb-1">Non lues</p>
          <p className="text-3xl font-semibold text-red-600">{stats.nonLues}</p>
        </div>
        <div className="bg-orange-50 rounded-xl p-4">
          <p className="text-xs uppercase tracking-wide text-orange-400 mb-1">Factures</p>
          <p className="text-3xl font-semibold text-orange-600">{stats.factures}</p>
        </div>
        <div className="bg-yellow-50 rounded-xl p-4">
          <p className="text-xs uppercase tracking-wide text-yellow-500 mb-1">Livraisons</p>
          <p className="text-3xl font-semibold text-yellow-600">{stats.livraisons}</p>
        </div>
      </div>

      {/* Onglets */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-1">
          <button
            onClick={() => setActiveTab('config')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === 'config'
                ? 'border-green-600 text-green-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            ⚙️ Configuration
          </button>
          <button
            onClick={() => setActiveTab('historique')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === 'historique'
                ? 'border-green-600 text-green-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            🔔 Historique ({stats.total})
          </button>
        </nav>
      </div>

      {/* ── CONFIGURATION ── */}
      {activeTab === 'config' && (
        <div className="space-y-4">
          {configs.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <p className="text-4xl mb-3">🔕</p>
              <p className="font-medium">Aucune configuration trouvée.</p>
              <p className="text-sm mt-1">
                Lancez{' '}
                <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">
                  php artisan migrate
                </code>{' '}
                pour initialiser.
              </p>
            </div>
          )}

          {configs.map(config => {
            const meta      = TYPE_META[config.type] ?? {};
            const isSaving  = saving === config.id;
            const isTesting = testing === config.type;

            return (
              <div
                key={config.id}
                className="bg-white rounded-xl overflow-hidden shadow-sm"
                style={{
                  borderTop: '1px solid #f3f4f6',
                  borderRight: '1px solid #f3f4f6',
                  borderBottom: '1px solid #f3f4f6',
                  borderLeft: `4px solid ${
                    config.type === 'facture_echeance' ? '#fbbf24'
                    : config.type === 'livraison_retard' ? '#eab308'
                    : '#f87171'
                  }`,
                }}
              >
                {/* Header carte */}
                <div className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-xl shrink-0"
                      style={{
                        background:
                          config.type === 'facture_echeance' ? '#fff7ed'
                          : config.type === 'livraison_retard' ? '#fefce8'
                          : '#fef2f2',
                      }}
                    >
                      {meta.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900">{meta.label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{meta.desc}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {isSaving && (
                      <span className="text-xs text-gray-400 animate-pulse">Sauvegarde...</span>
                    )}
                    <Toggle
                      checked={!!config.actif}
                      onChange={v => mettreAJour(config, 'actif', v)}
                    />
                    <span
                      className="text-xs font-medium"
                      style={{ minWidth: 40, color: config.actif ? '#15803d' : '#9ca3af' }}
                    >
                      {config.actif ? 'Actif' : 'Inactif'}
                    </span>
                  </div>
                </div>

                {/* Paramètres */}
                {config.actif && (
                  <>
                    <div
                      className="grid grid-cols-1 sm:grid-cols-3 gap-5 px-5 py-4 border-t border-gray-100"
                      style={{ background: '#fafafa' }}
                    >
                      {/* Seuil */}
                      <div>
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                          Seuil d'alerte (jours)
                        </p>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            max={90}
                            value={config.seuil_jours}
                            onChange={e =>
                              mettreAJour(config, 'seuil_jours', parseInt(e.target.value) || 0)
                            }
                            className="w-16 px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-400 text-center"
                          />
                          <span className="text-xs text-gray-400">
                            {hintJours(config.seuil_jours)}
                          </span>
                        </div>
                      </div>

                      {/* Notification in-app */}
                      <div>
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                          Notification in-app
                        </p>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!config.notification_actif}
                            onChange={e =>
                              mettreAJour(config, 'notification_actif', e.target.checked)
                            }
                            className="w-4 h-4 accent-green-600"
                          />
                          <span className="text-sm text-gray-700">Activer</span>
                          <span
                            className="text-xs px-2 py-0.5 rounded-full font-medium"
                            style={{
                              background: config.notification_actif ? '#dcfce7' : '#f3f4f6',
                              color: config.notification_actif ? '#15803d' : '#9ca3af',
                            }}
                          >
                            {config.notification_actif ? 'ON' : 'OFF'}
                          </span>
                        </label>
                      </div>

                      {/* Email */}
                      <div>
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                          Envoi par email
                        </p>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!config.email_actif}
                            onChange={e =>
                              mettreAJour(config, 'email_actif', e.target.checked)
                            }
                            className="w-4 h-4 accent-green-600"
                          />
                          <span className="text-sm text-gray-700">Activer</span>
                          <span
                            className="text-xs px-2 py-0.5 rounded-full font-medium"
                            style={{
                              background: config.email_actif ? '#dbeafe' : '#f3f4f6',
                              color: config.email_actif ? '#1d4ed8' : '#9ca3af',
                            }}
                          >
                            {config.email_actif ? 'ON' : 'OFF'}
                          </span>
                        </label>
                      </div>
                    </div>

                    {/* Footer carte */}
                    <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-gray-100 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-gray-400">Destinataires :</span>
                        {(config.roles_destinataires ?? []).map(role => (
                          <span
                            key={role}
                            className="text-xs px-2.5 py-0.5 rounded-full font-semibold"
                            style={{
                              background:
                                config.type === 'facture_echeance' ? '#ffedd5'
                                : config.type === 'livraison_retard' ? '#fef9c3'
                                : '#fee2e2',
                              color:
                                config.type === 'facture_echeance' ? '#c2410c'
                                : config.type === 'livraison_retard' ? '#a16207'
                                : '#b91c1c',
                            }}
                          >
                            {role}
                          </span>
                        ))}
                      </div>
                      <button
                        onClick={() => testerAlerte(config.type)}
                        disabled={isTesting}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
                      >
                        {isTesting
                          ? <><span className="animate-spin inline-block">↻</span> Test en cours...</>
                          : <><span className="text-green-600">▶</span> Tester maintenant</>
                        }
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── HISTORIQUE ── */}
      {activeTab === 'historique' && (
        <div className="space-y-3">
          {notifs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <span className="text-5xl">✅</span>
              <p className="font-medium text-gray-500">Aucune alerte déclenchée pour le moment</p>
              <p className="text-sm text-gray-400">
                Les alertes apparaîtront ici dès qu'une anomalie sera détectée.
              </p>
            </div>
          ) : (
            notifs.map(notif => (
              <div
                key={notif.id}
                className={`flex items-start gap-4 p-4 rounded-xl border ${!notif.read ? 'font-medium' : 'opacity-70'}`}
                style={{
                  background: notif.color === 'red' ? '#fef2f2' : '#fff7ed',
                  borderColor: notif.color === 'red' ? '#fecaca' : '#fed7aa',
                  color: notif.color === 'red' ? '#b91c1c' : '#c2410c',
                }}
              >
                <span className="text-xl mt-0.5 shrink-0">
                  {notif.color === 'red' ? '🔴' : '🟠'}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm">{notif.title}</p>
                  <p className="text-xs opacity-75 mt-1 leading-relaxed">{notif.message}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs opacity-60">
                    {new Date(notif.created_at).toLocaleDateString('fr-FR', {
                      day: '2-digit', month: 'short',
                      hour: '2-digit', minute: '2-digit',
                    })}
                  </p>
                  {!notif.read && (
                    <span className="inline-block mt-1.5 text-xs bg-red-500 text-white px-2 py-0.5 rounded-full font-medium">
                      Nouveau
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

    </div>
  );
}