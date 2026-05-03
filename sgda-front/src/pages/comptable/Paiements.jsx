// src/pages/comptable/Paiements.jsx
import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { DataTable, StatusBadge } from '../../components/UI';

export default function ComptablePaiements() {
  const [paiements, setPaiements] = useState([]);
  const [loading, setLoading]     = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const r       = await api.get('/paiements');
      const payload = r.data?.data;
      setPaiements(payload?.data || payload || []);
    } catch {
      setPaiements([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const columns = [
    { key: 'reference', label: 'Référence',  render: r => <span className="font-mono text-xs text-gray-700">{r.reference_paiement ?? '—'}</span> },
    { key: 'montant',   label: 'Montant',    render: r => `${Number(r.montant).toLocaleString('fr-FR')} MAD` },
    { key: 'mode',      label: 'Mode',       render: r => r.type_paiement ?? '—' },
    { key: 'date',      label: 'Date',       render: r => r.date_paiement ? new Date(r.date_paiement).toLocaleDateString('fr-FR') : '—' },
    { key: 'statut',    label: 'Statut',     render: r => <StatusBadge statut={r.statut} /> },
    { key: 'createur',  label: 'Soumis par', render: r => r.createur?.name ?? '—' },
    { key: 'approbateur', label: 'Approuvé par', render: r => r.approbateur?.name ?? '—' },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-medium text-gray-800">Paiements</h1>
      <DataTable columns={columns} data={paiements} loading={loading} emptyMessage="Aucun paiement" />
    </div>
  );
}