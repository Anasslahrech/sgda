import { useState, useRef } from 'react'
import api from '../../api/axios'

export default function ExportImport({ type, label, canImport = false, onImportDone }) {
  const [importing, setImporting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [toast,     setToast]     = useState(null)
  const fileRef = useRef(null)

  const showToast  = (t, message) => setToast({ type: t, message })
  const closeToast = () => setToast(null)

  const handleExport = async (format) => {
    setExporting(true)
    try {
      const res = await api.get(`/export/${type}`, { params: { format }, responseType: 'blob' })
      const ext  = format === 'csv' ? 'csv' : 'xlsx'
      const url  = URL.createObjectURL(new Blob([res.data]))
      const a    = document.createElement('a')
      a.href     = url
      a.download = `${type}_${new Date().toISOString().slice(0,10)}.${ext}`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      showToast('error', "Erreur export : " + (e.response?.data?.message || e.message))
    } finally { setExporting(false) }
  }

  const handleTemplate = async () => {
    try {
      const res = await api.get(`/export/template/${type}`, { responseType: 'blob' })
      const url  = URL.createObjectURL(new Blob([res.data]))
      const a    = document.createElement('a')
      a.href     = url
      a.download = `template_${type}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch { showToast('error', 'Template non disponible') }
  }

  const handleImport = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImporting(true)
    const fd = new FormData()
    fd.append('file', file)
    try {
      const res = await api.post(`/import/${type}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      showToast('success', res.data.message)
      onImportDone?.()
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Erreur lors de l\'import')
    } finally {
      setImporting(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <>
      {/* Toast modal */}
      {toast && (
        <div className="overlay" onClick={closeToast}>
          <div className="dialog dialog-sm" onClick={e => e.stopPropagation()}>
            <div className={`dialog-head ${toast.type === 'success' ? 'dialog-head-success' : 'dialog-head-error'}`}>
              <h3>{toast.type === 'success' ? '✅ Succès' : '❌ Erreur'}</h3>
              <button onClick={closeToast}>×</button>
            </div>
            <div className="dialog-body">
              <p style={{ fontSize: '.85rem', color: 'var(--text-2)' }}>{toast.message}</p>
            </div>
            <div className="dialog-foot">
              <button className="btn-action ghost" onClick={closeToast}>Fermer</button>
            </div>
          </div>
        </div>
      )}

      {/* Barre compacte */}
      <div className="ei-bar">

        {/* Export groupe */}
        <div className="ei-group">
          <span className="ei-group-label">Export</span>
          <button
            className="ei-btn ei-btn-xlsx"
            onClick={() => handleExport('xlsx')}
            disabled={exporting}
            title="Exporter en Excel"
          >
            <EiIcon d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z M14 2v6h6 M8 13h2m0 0h4m-4 0v4m0-4V9" color="#16a34a" />
            Excel
          </button>
          <button
            className="ei-btn ei-btn-csv"
            onClick={() => handleExport('csv')}
            disabled={exporting}
            title="Exporter en CSV"
          >
            <EiIcon d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5l5 5v11a2 2 0 01-2 2z" color="#2563eb" />
            CSV
          </button>
        </div>

        {canImport && (
          <>
            <div className="ei-sep" />

            {/* Import groupe */}
            <div className="ei-group">
              <span className="ei-group-label">Import</span>
              <button
                className="ei-btn ei-btn-template"
                onClick={handleTemplate}
                title="Télécharger le modèle"
              >
                <EiIcon d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" color="#d97706" />
                Modèle
              </button>
              <button
                className="ei-btn ei-btn-import"
                onClick={() => fileRef.current?.click()}
                disabled={importing}
                title="Importer un fichier Excel ou CSV"
              >
                {importing ? (
                  <>
                    <span className="ei-spinner" />
                    Import…
                  </>
                ) : (
                  <>
                    <EiIcon d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" color="#7c3aed" />
                    Importer
                  </>
                )}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                style={{ display: 'none' }}
                onChange={handleImport}
              />
            </div>
          </>
        )}
      </div>
    </>
  )
}

function EiIcon({ d, color }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}