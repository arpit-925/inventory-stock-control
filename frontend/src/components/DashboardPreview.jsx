import {
  Activity,
  Bell,
  Box,
  ChevronRight,
  LayoutDashboard,
  MapPin,
  Package,
  Search,
  Settings,
  Users,
} from 'lucide-react';

export default function DashboardPreview() {
  return (
    <div className="dashboard-mockup-wrapper" aria-hidden="true">
      <div className="mockup-shell">
        {/* Mini Sidebar */}
        <aside className="mockup-sidebar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '2px 4px' }}>
            <span
              style={{
                display: 'grid',
                placeItems: 'center',
                width: '24px',
                height: '24px',
                background: '#2563EB',
                color: '#FFFFFF',
                borderRadius: '6px',
              }}
            >
              <Box size={14} />
            </span>
            <strong style={{ fontFamily: "'Manrope', sans-serif", fontSize: '14px', fontWeight: 800 }}>
              stockroom
            </strong>
          </div>

          <div
            style={{
              padding: '7px 9px',
              border: '1px solid #E2E8F0',
              borderRadius: '8px',
              fontSize: '10.5px',
            }}
          >
            <strong style={{ display: 'block', color: '#0F172A' }}>Main workspace</strong>
            <span style={{ color: '#64748B', fontSize: '9.5px' }}>Manager access</span>
          </div>

          <div className="mockup-nav-list">
            <div className="mockup-nav-item active">
              <LayoutDashboard size={13} />
              <span>Overview</span>
            </div>
            <div className="mockup-nav-item">
              <Package size={13} />
              <span>Inventory</span>
            </div>
            <div className="mockup-nav-item">
              <MapPin size={13} />
              <span>Locations</span>
            </div>
            <div className="mockup-nav-item">
              <Activity size={13} />
              <span>Stock movements</span>
            </div>
            <div className="mockup-nav-item">
              <Bell size={13} />
              <span>Stock alerts</span>
            </div>
            <div className="mockup-nav-item">
              <Users size={13} />
              <span>Team members</span>
            </div>
            <div className="mockup-nav-item">
              <Settings size={13} />
              <span>Settings</span>
            </div>
          </div>
        </aside>

        {/* Mini Main Area */}
        <div className="mockup-main">
          <div className="mockup-topbar">
            <span>
              Workspace / <strong style={{ color: '#0F172A' }}>Overview</strong>
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 10px',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '6px',
                  fontSize: '10.5px',
                  color: '#94A3B8',
                }}
              >
                <Search size={11} />
                <span>Search products, SKUs...</span>
              </div>
              <Bell size={14} color="#64748B" />
            </div>
          </div>

          <div className="mockup-content">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontFamily: "'Manrope', sans-serif", fontSize: '16px', fontWeight: 800, color: '#0F172A' }}>
                  Inventory overview
                </div>
                <div style={{ fontSize: '11px', color: '#64748B' }}>
                  A clear view of your stock. A better way to work.
                </div>
              </div>
              <div
                style={{
                  padding: '6px 12px',
                  background: '#2563EB',
                  color: '#FFFFFF',
                  borderRadius: '7px',
                  fontSize: '11px',
                  fontWeight: 600,
                }}
              >
                + Receive stock
              </div>
            </div>

            {/* 4 KPI Cards */}
            <div className="mockup-kpi-row">
              <div className="mockup-kpi-card">
                <span>Active items</span>
                <strong>2,480</strong>
                <small>Across active catalog</small>
              </div>
              <div className="mockup-kpi-card">
                <span>Low-stock items</span>
                <strong>24</strong>
                <small style={{ color: '#D97706' }}>Needs attention</small>
              </div>
              <div className="mockup-kpi-card">
                <span>Movements today</span>
                <strong>48</strong>
                <small>Receipts & issues</small>
              </div>
              <div className="mockup-kpi-card">
                <span>Active locations</span>
                <strong>8</strong>
                <small>All synced</small>
              </div>
            </div>

            {/* Chart + Needs Attention */}
            <div className="mockup-mid-grid">
              <div className="mockup-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div>
                    <strong style={{ fontSize: '12px', color: '#0F172A', display: 'block' }}>Stock movement</strong>
                    <span style={{ fontSize: '10px', color: '#64748B' }}>Incoming and outgoing units</span>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', fontSize: '10px', color: '#64748B' }}>
                    <span>● Received</span>
                    <span style={{ color: '#60A5FA' }}>● Issued</span>
                  </div>
                </div>
                <svg viewBox="0 0 380 105" style={{ width: '100%', height: '100px', display: 'block' }}>
                  <line x1="0" y1="22" x2="380" y2="22" stroke="#F1F5F9" />
                  <line x1="0" y1="55" x2="380" y2="55" stroke="#F1F5F9" />
                  <line x1="0" y1="88" x2="380" y2="88" stroke="#F1F5F9" />
                  <polyline
                    fill="none"
                    stroke="#93C5FD"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points="8,86 58,72 110,78 162,58 214,64 266,44 318,50 372,30"
                  />
                  <polyline
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points="8,68 58,52 110,58 162,38 214,44 266,24 318,28 372,12"
                  />
                </svg>
              </div>

              <div className="mockup-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <strong style={{ fontSize: '12px', color: '#0F172A' }}>Needs attention</strong>
                  <span
                    style={{
                      padding: '2px 7px',
                      background: '#FEF3C7',
                      color: '#B45309',
                      borderRadius: '6px',
                      fontSize: '10px',
                      fontWeight: 600,
                    }}
                  >
                    3 alerts
                  </span>
                </div>
                <div style={{ display: 'grid', gap: '8px' }}>
                  {[
                    { name: 'Shipping Carton', detail: '8 left · Min. 20 units' },
                    { name: 'Safety Gloves XL', detail: '12 left · Min. 25 units' },
                    { name: 'Cable Ties 200mm', detail: '5 left · Min. 15 units' },
                  ].map((item) => (
                    <div
                      key={item.name}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        background: '#F8FAFC',
                        borderRadius: '8px',
                      }}
                    >
                      <div>
                        <strong style={{ display: 'block', fontSize: '11px', color: '#0F172A' }}>{item.name}</strong>
                        <span style={{ fontSize: '9.5px', color: '#64748B' }}>{item.detail}</span>
                      </div>
                      <ChevronRight size={13} color="#94A3B8" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
