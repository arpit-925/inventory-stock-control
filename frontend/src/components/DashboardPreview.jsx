import { Activity, ArrowDownRight, ArrowLeftRight, ArrowUpRight, Boxes, CircleAlert, MapPin, Package } from 'lucide-react';

export default function DashboardPreview() {
  return (
    <div className="dashboard-mockup-wrapper">
      {/* Browser chrome header */}
      <div className="mockup-window-bar">
        <div className="mockup-dots">
          <span className="mockup-dot" />
          <span className="mockup-dot" />
          <span className="mockup-dot" />
        </div>
        <div className="mockup-url-bar">
          <span style={{ color: '#94A3B8' }}>https://</span>
          <span>app.stockroom.internal/app/dashboard</span>
        </div>
        <div className="mockup-status-pill">
          <span className="mockup-status-dot" />
          <span>Replica Set Live</span>
        </div>
      </div>

      {/* Actual Mockup Dashboard View */}
      <div className="mockup-content">
        {/* KPI Strip */}
        <div className="dashboard-kpis" style={{ marginBottom: '16px' }}>
          <div className="dashboard-kpi">
            <div className="dashboard-kpi-top">
              <span>Active items</span>
              <span className="dashboard-kpi-icon"><Package size={16} /></span>
            </div>
            <strong>15</strong>
            <small>Across active catalog</small>
          </div>

          <div className="dashboard-kpi amber">
            <div className="dashboard-kpi-top">
              <span>Low stock alerts</span>
              <span className="dashboard-kpi-icon"><CircleAlert size={16} /></span>
            </div>
            <strong style={{ color: '#B45309' }}>1</strong>
            <small>Below reorder threshold</small>
          </div>

          <div className="dashboard-kpi teal">
            <div className="dashboard-kpi-top">
              <span>Movements today</span>
              <span className="dashboard-kpi-icon"><Activity size={16} /></span>
            </div>
            <strong style={{ color: '#0F766E' }}>18</strong>
            <small>Receipts, issues & transfers</small>
          </div>

          <div className="dashboard-kpi violet">
            <div className="dashboard-kpi-top">
              <span>Active SKUs</span>
              <span className="dashboard-kpi-icon"><Boxes size={16} /></span>
            </div>
            <strong style={{ color: '#7C3AED' }}>12</strong>
            <small>Moved past 7 days</small>
          </div>
        </div>

        {/* Charts and Status Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '14px', marginBottom: '14px' }}>
          {/* Movement activity summary card */}
          <div className="panel" style={{ margin: 0, padding: '16px' }}>
            <div className="panel-heading" style={{ marginBottom: '12px' }}>
              <h2>Movement Volume Trend</h2>
              <span className="subtle-label">Last 4 weeks</span>
            </div>
            {/* Visual Bar representation */}
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', height: '110px', paddingTop: '10px' }}>
              {[
                { week: 'W1', receipts: 64, issues: 28 },
                { week: 'W2', receipts: 82, issues: 45 },
                { week: 'W3', receipts: 50, issues: 39 },
                { week: 'W4', receipts: 95, issues: 52 },
              ].map((item, i) => (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'flex-end', height: '85px', width: '100%', justifyContent: 'center' }}>
                    <div style={{ width: '14px', height: `${item.receipts * 0.8}%`, background: '#2563EB', borderRadius: '3px 3px 0 0' }} />
                    <div style={{ width: '14px', height: `${item.issues * 0.8}%`, background: '#93C5FD', borderRadius: '3px 3px 0 0' }} />
                  </div>
                  <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 600 }}>{item.week}</span>
                </div>
              ))}
            </div>
            <div className="chart-legend" style={{ marginTop: '8px' }}>
              <span><i className="blue-dot" />Receipts</span>
              <span><i className="pale-dot" />Issues</span>
            </div>
          </div>

          {/* Location breakdown card */}
          <div className="panel" style={{ margin: 0, padding: '16px' }}>
            <div className="panel-heading" style={{ marginBottom: '12px' }}>
              <h2>Stock by Location</h2>
              <span className="subtle-label">3 active sites</span>
            </div>
            <div className="location-stock-list" style={{ gap: '10px' }}>
              {[
                { name: 'Central Warehouse', code: 'CENTRAL', count: 418, percent: '85%' },
                { name: 'North Retail', code: 'NORTH', count: 112, percent: '38%' },
                { name: 'South Project Site', code: 'SOUTH', count: 84, percent: '28%' },
              ].map((loc, i) => (
                <div key={i} className="location-stock-row">
                  <div className="location-stock-head" style={{ marginBottom: '4px' }}>
                    <span style={{ fontSize: '11px' }}>
                      <strong style={{ fontSize: '9px', padding: '2px 5px', background: '#EFF6FF', color: '#2563EB', borderRadius: '4px' }}>
                        {loc.code}
                      </strong>
                      <span style={{ color: '#0F172A', fontWeight: 600 }}>{loc.name}</span>
                    </span>
                    <b>{loc.count} units</b>
                  </div>
                  <div className="location-stock-track" style={{ height: '5px' }}>
                    <span style={{ width: loc.percent, background: i === 0 ? '#2563EB' : i === 1 ? '#0F766E' : '#7C3AED' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Attention Row: Low stock & Recent Ledger activity */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '14px' }}>
          <div className="panel" style={{ margin: 0, padding: '16px' }}>
            <div className="panel-heading" style={{ marginBottom: '10px' }}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CircleAlert size={14} color="#D97706" /> Low Stock Warning
              </h2>
              <span className="badge warning">Immediate Attention</span>
            </div>
            <div style={{ padding: '10px', background: '#FFFBEB', border: '1px solid #FEF3C7', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <strong style={{ fontSize: '12px', color: '#92400E', display: 'block' }}>Shipping carton (STK-015)</strong>
                <small style={{ color: '#B45309', fontSize: '10px' }}>Packaging · Reorder trigger at 25</small>
              </div>
              <div style={{ textAlign: 'right' }}>
                <strong style={{ fontSize: '13px', color: '#DC2626' }}>4 on hand</strong>
                <span style={{ display: 'block', fontSize: '9px', color: '#B45309' }}>Below limit</span>
              </div>
            </div>
          </div>

          <div className="panel" style={{ margin: 0, padding: '16px' }}>
            <div className="panel-heading" style={{ marginBottom: '10px' }}>
              <h2>Recent Ledger Entries</h2>
              <span className="subtle-label">Immutable trail</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              {[
                { type: 'receipt', title: 'Cable ties (STK-001)', qty: '+30', loc: 'CENTRAL', ref: 'RECEIPT-402' },
                { type: 'transfer', title: 'Safety gloves (STK-002)', qty: '6', loc: 'CENTRAL → NORTH', ref: 'TRF-109' },
                { type: 'issue', title: 'Pipe sealant (STK-004)', qty: '-4', loc: 'CENTRAL', ref: 'ISSUE-088' },
              ].map((row, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 8px', background: '#F8FAFC', borderRadius: '6px', fontSize: '11px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    {row.type === 'receipt' && <ArrowDownRight size={13} color="#15803D" />}
                    {row.type === 'transfer' && <ArrowLeftRight size={13} color="#2563EB" />}
                    {row.type === 'issue' && <ArrowUpRight size={13} color="#B45309" />}
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>{row.title}</span>
                  </span>
                  <span style={{ color: '#64748B', fontSize: '10px' }}>{row.loc}</span>
                  <strong style={{ color: row.type === 'receipt' ? '#15803D' : row.type === 'issue' ? '#B45309' : '#2563EB' }}>
                    {row.qty}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
