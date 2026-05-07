import { useState, useRef } from 'react'
import { uploadCSV } from '../api/client'

export default function Upload() {
  const [file,     setFile]     = useState(null)
  const [dragover, setDragover] = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [result,   setResult]   = useState(null)
  const [error,    setError]    = useState('')
  const inputRef = useRef()

  const handleFile = (f) => {
    if (!f) return
    if (!f.name.endsWith('.csv')) { setError('Only .csv files are accepted'); return }
    setFile(f)
    setError('')
    setResult(null)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragover(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file) { setError('Please select a CSV file first'); return }
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const { data } = await uploadCSV(file)
      setResult(data)
      setFile(null)
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="topbar">
        <div>
          <div className="topbar-title">Upload CSV Report</div>
          <div className="topbar-sub">Import a payout report to update your dashboard</div>
        </div>
      </div>

      <div className="page-content fade-in">
        <div className="upload-section">
          {result && (
            <div className="success-msg" style={{ marginBottom: 20, padding: '14px 18px' }}>
              ✅ <strong>Upload successful!</strong>
              &nbsp;{result.rows_inserted} rows added, {result.rows_skipped} skipped (duplicates).
            </div>
          )}
          {error && <div className="error-msg" style={{ marginBottom: 20 }}>{error}</div>}

          <form onSubmit={handleSubmit}>
            <div
              id="upload-dropzone"
              className={`upload-zone ${dragover ? 'dragover' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragover(true) }}
              onDragLeave={() => setDragover(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".csv"
                style={{ display: 'none' }}
                onChange={(e) => handleFile(e.target.files[0])}
              />
              <div className="upload-icon">📂</div>
              <div className="upload-title">
                {file ? 'File selected!' : 'Drop your CSV file here'}
              </div>
              <div className="upload-sub">
                {file
                  ? 'Click "Upload" below to import your data'
                  : 'or click to browse — only .csv files are accepted'}
              </div>
              {file && <div className="upload-file-name">📄 {file.name}</div>}
            </div>

            {file && (
              <button
                id="upload-submit-btn"
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ marginTop: 16, minWidth: 160 }}
              >
                {loading ? '⏳ Uploading…' : '📤 Upload Report'}
              </button>
            )}
          </form>

          {/* Format guide */}
          <div className="table-card" style={{ marginTop: 32 }}>
            <div className="table-header">
              <div className="table-title">Expected CSV Format</div>
            </div>
            <div style={{ padding: '16px 22px' }}>
              <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 12 }}>
                Your CSV must have the following columns in this order:
              </p>
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Column Name</th>
                      <th>Example Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['Date',             '"01 Apr, 2026"'],
                      ['App',              'RTV Bangladesh'],
                      ['Requests',         '113647.5'],
                      ['Impressions',      '8122'],
                      ['Impression (80%)', '6497.6'],
                      ['Earning',          '77.97'],
                      ['Impression (20%)', '1624.4'],
                      ['Earning',          '19.49'],
                      ['Viewability Rate', '22.29%'],
                      ['Click',            '149.4'],
                      ['Ctr %',            '2.3'],
                    ].map(([col, ex], i) => (
                      <tr key={i}>
                        <td style={{ color: '#475569' }}>{i + 1}</td>
                        <td style={{ fontWeight: 500 }}>{col}</td>
                        <td style={{ color: '#60a5fa', fontFamily: 'monospace' }}>{ex}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p style={{ fontSize: 12, color: '#475569', marginTop: 12 }}>
                ⚠ "Total" rows and blank rows are automatically skipped. Duplicate date+app entries are also skipped.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
