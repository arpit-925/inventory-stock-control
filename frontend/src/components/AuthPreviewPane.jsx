export default function AuthPreviewPane({ eyebrow, title, subtitle }) {
  return (
    <aside className="auth-right-pane" aria-hidden="true">
      <div className="auth-right-inner">
        <div className="auth-right-copy">
          <span className="eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>

        <div className="auth-preview-card">
          <h3>Your business, at a glance</h3>
          <div className="auth-preview-kpis">
            <div className="auth-preview-kpi">
              <span>Products</span>
              <strong>2,480</strong>
            </div>
            <div className="auth-preview-kpi">
              <span>Movements</span>
              <strong>1,420</strong>
            </div>
            <div className="auth-preview-kpi">
              <span>Locations</span>
              <strong>8</strong>
            </div>
          </div>

          <div
            style={{
              padding: '12px',
              background: '#f8fafc',
              borderRadius: '10px',
              border: '1px solid #f1f5f9',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '10px',
                fontSize: '11px',
                color: '#64748b',
              }}
            >
              <strong style={{ color: '#0f172a', fontSize: '12px' }}>Stock movement</strong>
              <span style={{ display: 'flex', gap: '10px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <i style={{ width: 6, height: 6, borderRadius: '50%', background: '#2563eb' }} />
                  Stock in
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <i style={{ width: 6, height: 6, borderRadius: '50%', background: '#93c5fd' }} />
                  Stock out
                </span>
              </span>
            </div>

            <svg viewBox="0 0 320 88" style={{ width: '100%', height: '84px', display: 'block' }}>
              <line x1="0" y1="20" x2="320" y2="20" stroke="#e2e8f0" strokeDasharray="3 4" />
              <line x1="0" y1="48" x2="320" y2="48" stroke="#e2e8f0" strokeDasharray="3 4" />
              <line x1="0" y1="76" x2="320" y2="76" stroke="#e2e8f0" strokeDasharray="3 4" />
              <polyline
                fill="none"
                stroke="#93c5fd"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points="6,70 48,60 92,66 136,50 180,54 224,38 268,44 314,28"
              />
              <polyline
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points="6,56 48,44 92,49 136,33 180,38 224,22 268,26 314,12"
              />
            </svg>
          </div>
        </div>

        <div className="auth-quote-box">
          <blockquote>
            “We spend less time counting stock and more time building the business we love.”
          </blockquote>
          <cite>Jamie Chen · Operations Lead, Layers</cite>
        </div>

        <div className="auth-right-tagline">Simple to start. Built to scale.</div>
      </div>
    </aside>
  );
}
