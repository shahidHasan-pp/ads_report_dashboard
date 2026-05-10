import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  ResponsiveContainer, ComposedChart, Bar, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts'
import { fetchPublishers, fetchSummary, fetchChart, fetchTable } from '../api/client'
import { format } from 'date-fns'

/* ── helpers ── */
const fmt = (n, dec = 2) => (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })
const fmtK = (n) => {
  const v = Number(n) || 0
  if (v >= 1_000_000) return (v / 1_000_000).toFixed(1) + 'M'
  if (v >= 1_000)     return (v / 1_000).toFixed(1) + 'K'
  return v.toLocaleString()
}

/* ── Stat Card ── */
function StatCard({ icon, label, value, sub, accentColor, iconBg }) {
  return (
    <div className="stat-card" style={{ '--card-accent': accentColor, '--icon-bg': iconBg }}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-label">{label}</div>
      <div className={`stat-value${String(value).length > 8 ? ' small' : ''}`}>{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

/* ── Custom Tooltip ── */
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: '#1a2235', border: '1px solid rgba(99,179,237,0.2)',
      borderRadius: 8, padding: '12px 16px', fontSize: 13,
    }}>
      <p style={{ fontWeight: 600, marginBottom: 8, color: '#f1f5f9' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color, marginBottom: 4 }}>
          {p.name}: <strong>৳{fmt(p.value)}</strong>
        </p>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const today      = format(new Date(), 'yyyy-MM-dd')
  const monthStart = format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd')

  const user = JSON.parse(localStorage.getItem('rtv_user') || '{}')
  const isAdmin = user.role === 'admin'

  const [publishers,  setPublishers]  = useState([])
  const [summary,    setSummary]    = useState(null)
  const [chartData,  setChartData]  = useState([])
  const [tableData,  setTableData]  = useState([])
  const [total,      setTotal]      = useState(0)
  const [page,       setPage]       = useState(1)
  const [loading,    setLoading]    = useState(true)
  const [filters, setFilters] = useState({
    start_date: monthStart,
    end_date: today,
    publisher: '',
  })

  useEffect(() => {
    if (isAdmin) fetchPublishers().then(r => setPublishers(r.data.publishers)).catch(() => {})
  }, [isAdmin])

  const loadAll = useCallback(async (f, p = 1) => {
    setLoading(true)
    try {
      const params = { ...f, page: p, page_size: 15 }
      const [s, c, t] = await Promise.all([
        fetchSummary(f),
        fetchChart(f),
        fetchTable(params),
      ])
      setSummary(s.data)
      setChartData(c.data.map(d => ({
        ...d,
        date: format(new Date(d.date), 'dd MMM'),
      })))
      setTableData(t.data.data)
      setTotal(t.data.total)
    } catch {
      /* silently fail, user may have no data yet */
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadAll(filters, page) }, [filters, page, loadAll])

  const handleFilter = (e) => {
    const { name, value } = e.target
    setFilters(f => ({ ...f, [name]: value }))
    setPage(1)
  }

  const handleReset = () => {
    setFilters({ start_date: monthStart, end_date: today, publisher: '' })
    setPage(1)
  }

  const totalPages = Math.ceil(total / 15)

  return (
    <>
      {/* Top bar */}
      <div className="topbar">
        <div>
          <div className="topbar-title">Analytics Dashboard</div>
          <div className="topbar-sub">AdTech Payout Overview — Filtered view</div>
        </div>
        <Link to="/upload" className="btn btn-secondary btn-sm">📤 Upload CSV</Link>
      </div>

      <div className="page-content fade-in">
        {/* Filters */}
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">From Date</label>
            <input id="filter-start" type="date" name="start_date" className="filter-input"
              value={filters.start_date} onChange={handleFilter} />
          </div>
          <div className="filter-group">
            <label className="filter-label">To Date</label>
            <input id="filter-end" type="date" name="end_date" className="filter-input"
              value={filters.end_date} onChange={handleFilter} />
          </div>
          {isAdmin && (
            <div className="filter-group">
              <label className="filter-label">Publisher</label>
              <select id="filter-publisher" name="publisher" className="filter-select"
                value={filters.publisher} onChange={handleFilter}>
                <option value="">All Publishers</option>
                {publishers.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          )}
          <div className="filter-actions">
            <button id="reset-filter-btn" className="btn btn-secondary btn-sm" onClick={handleReset}>↺ Reset</button>
          </div>
        </div>

        {/* KPI Summary Cards */}
        {loading ? (
          <div className="spinner-wrap"><div className="spinner" /></div>
        ) : summary ? (
          <>
            <div className="stats-grid">
              <StatCard icon="📶" label="Total Requests" value={fmtK(summary.total_requests)}
                accentColor="#3b82f6" iconBg="rgba(59,130,246,0.15)" />
              <StatCard icon="👁️" label="Impression (80%)"
                value={fmtK(summary.total_impressions)}
                sub={`Total: ${fmtK(summary.total_impressions)}`}
                accentColor="#14b8a6" iconBg="rgba(20,184,166,0.15)" />
              <StatCard icon="💡" label="CPM"
                value={`৳12.00`}
                accentColor="#34d399" iconBg="rgba(52,211,153,0.15)" />
              <StatCard icon="💰" label="Total Earning (80%)"
                value={`৳${fmt(summary.total_earning_80pct)}`}
                accentColor="#f59e0b" iconBg="rgba(245,158,11,0.15)" />
              <StatCard icon="📈" label="Avg Viewability"
                value={`${fmt(summary.avg_viewability)}%`}
                accentColor="#8b5cf6" iconBg="rgba(139,92,246,0.15)" />
              <StatCard icon="🖱️" label="Total Clicks"
                value={fmtK(summary.total_clicks)}
                accentColor="#22c55e" iconBg="rgba(34,197,94,0.15)" />
              <StatCard icon="📊" label="Avg CTR"
                value={`${fmt(summary.avg_ctr)}%`}
                accentColor="#f43f5e" iconBg="rgba(244,63,94,0.15)" />
            </div>

            {/* Chart */}
            {chartData.length > 0 && (
              <div className="chart-card">
                <div className="chart-header">
                  <div className="chart-title">Daily Earning & Impressions Trend</div>
                  <div className="chart-legend">
                    <div className="legend-item">
                      <div className="legend-dot" style={{ background: '#f59e0b' }} />
                      Earning (80%)
                    </div>
                    <div className="legend-item">
                      <div className="legend-dot" style={{ background: '#3b82f6' }} />
                      Earning (20%)
                    </div>
                    <div className="legend-item">
                      <div className="legend-dot" style={{ background: '#14b8a6' }} />
                      Clicks
                    </div>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={280}>
                  <ComposedChart data={chartData} margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} width={50} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="earning_80pct" name="Earning (80%)" fill="#f59e0b" radius={[3,3,0,0]} fillOpacity={0.85} />
                    <Bar dataKey="earning_20pct" name="Earning (20%)" fill="#3b82f6" radius={[3,3,0,0]} fillOpacity={0.7} />
                    <Line dataKey="clicks"       name="Clicks"        stroke="#14b8a6" strokeWidth={2} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Data Table */}
            <div className="table-card">
              <div className="table-header">
                <div className="table-title">Date-wise Payout Report</div>
                <div className="table-count">{total} record{total !== 1 ? 's' : ''}</div>
              </div>

              {tableData.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📭</div>
                  <div className="empty-title">No data found</div>
                  <div className="empty-sub">Try adjusting the filters or upload a CSV file</div>
                </div>
              ) : (
                <>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>App / Publisher</th>
                          <th>Requests</th>
                          <th>Impression (80%)</th>
                          <th>CPM</th>
                          <th>Earning (৳)</th>
                          <th>Viewability Rate</th>
                          <th>Clicks</th>
                          <th>CTR %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tableData.map((row, i) => (
                          <tr key={i}>
                            <td style={{ color: '#94a3b8', fontWeight: 500 }}>
                              {format(new Date(row.date), 'dd MMM, yyyy')}
                            </td>
                            <td><span className="badge">{row.app_name}</span></td>
                            <td>{fmtK(row.requests)}</td>
                            <td style={{ color: '#60a5fa' }}>{fmtK(row.impression_80pct)}</td>
                            <td style={{ color: '#34d399', fontWeight: 600 }}>{fmt(row.cpm)}</td>
                            <td style={{ color: '#fbbf24', fontWeight: 600 }}>৳{fmt(row.earning_80pct)}</td>
                            <td>
                              <span style={{ color: row.viewability_rate > 50 ? '#22c55e' : row.viewability_rate > 35 ? '#f59e0b' : '#f43f5e' }}>
                                {fmt(row.viewability_rate)}%
                              </span>
                            </td>
                            <td>{fmtK(row.clicks)}</td>
                            <td style={{ color: '#a78bfa' }}>{fmt(row.ctr)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="pagination">
                      <span className="page-info">Page {page} of {totalPages}</span>
                      <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹</button>
                      {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                        const p = i + 1
                        return (
                          <button key={p} className={`page-btn ${page === p ? 'active' : ''}`}
                            onClick={() => setPage(p)}>{p}</button>
                        )
                      })}
                      <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>›</button>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📁</div>
            <div className="empty-title">No data yet</div>
            <div className="empty-sub">
              <Link to="/upload" style={{ color: '#60a5fa' }}>Upload a CSV file</Link> to get started
            </div>
          </div>
        )}
      </div>
    </>
  )
}
