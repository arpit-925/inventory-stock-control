import { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowDownLeft, ArrowDownRight, ArrowLeftRight, ArrowUpRight, BellRing, Boxes, CalendarDays, CircleAlert, MapPin, Package, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { api, messageFrom } from '../api.js';
import { useAuth } from '../auth.jsx';
import { EmptyState, PageHeader, Panel } from '../components.jsx';

const chartColors = ['#2563eb', '#60a5fa', '#0f766e', '#f59e0b', '#8b5cf6', '#94a3b8'];
const number = (value) => Number(value || 0).toLocaleString();
const normalizeDashboard = (payload = {}) => ({
  ...payload,
  metrics: {
    activeItems: 0,
    lowStock: 0,
    movementsToday: 0,
    distinctItemsMovedThisWeek: 0,
    ...(payload.metrics || {}),
  },
  categoryStock: Array.isArray(payload.categoryStock) ? payload.categoryStock : [],
  locationStock: Array.isArray(payload.locationStock) ? payload.locationStock : [],
  movementWeeks: Array.isArray(payload.movementWeeks) ? payload.movementWeeks : [],
  lowStockItems: Array.isArray(payload.lowStockItems) ? payload.lowStockItems : [],
  recentMovements: Array.isArray(payload.recentMovements) ? payload.recentMovements : [],
  recentActivity: Array.isArray(payload.recentActivity) ? payload.recentActivity : [],
});

function weekLabel(value) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function MovementLabel({ type }) {
  if (type === 'receipt') return <span className="movement-type receipt"><ArrowDownRight size={14} />Receipt</span>;
  if (type === 'issue') return <span className="movement-type issue"><ArrowUpRight size={14} />Issue</span>;
  if (type === 'transfer') return <span className="movement-type transfer"><ArrowLeftRight size={14} />Transfer</span>;
  return <span className="movement-type adjustment"><Activity size={14} />Adjustment</span>;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [locations, setLocations] = useState([]);
  const [weeks, setWeeks] = useState('8');
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const params = { weeks, ...(location ? { location } : {}) };
      const dashboard = await api.get('/dashboard', { params });
      setData(normalizeDashboard(dashboard.data));
    } catch (problem) {
      setError(messageFrom(problem));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [weeks, location]);
  useEffect(() => { api.get('/locations').then(({ data: result }) => setLocations(result)).catch((problem) => setError(messageFrom(problem))); }, []);

  const categoryTotal = useMemo(() => data?.categoryStock.reduce((sum, row) => sum + row.onHand, 0) || 0, [data]);
  const maxLocation = Math.max(1, ...(data?.locationStock.map((row) => row.onHand) || [0]));
  const metrics = data ? [
    { key: 'activeItems', label: 'Active items', detail: 'Across the current catalog', icon: Package, tone: 'blue' },
    { key: 'lowStock', label: 'Low stock', detail: 'At or below reorder level', icon: CircleAlert, tone: 'amber' },
    { key: 'movementsToday', label: 'Movements today', detail: 'Receipts, issues and transfers', icon: Activity, tone: 'teal' },
    { key: 'distinctItemsMovedThisWeek', label: 'Items moved this week', detail: 'Unique SKUs with activity', icon: Boxes, tone: 'violet' },
  ] : [];

  return <div className="dashboard-v2">
    <PageHeader title="Inventory overview" description="Stock position, movement and attention items in one place." action={<div className="dashboard-header-actions">
      <button className="button secondary" onClick={load} disabled={loading}><RefreshCw size={15} className={loading ? 'spin-soft' : ''} />Refresh</button>
      <button className="button primary" onClick={() => navigate('/app/movements?type=receipt')}><ArrowDownLeft size={15} />Receive stock</button>
    </div>} />

    <div className="dashboard-toolbar">
      <div className="dashboard-filter-title"><span className="dashboard-filter-icon"><CalendarDays size={16} /></span><span><strong>Overview</strong><small>Live inventory data</small></span></div>
      <label className="dashboard-select"><span>Period</span><select value={weeks} onChange={(event) => setWeeks(event.target.value)}><option value="4">Last 4 weeks</option><option value="8">Last 8 weeks</option><option value="12">Last 12 weeks</option></select></label>
      <label className="dashboard-select"><span>Location</span><select value={location} onChange={(event) => setLocation(event.target.value)}><option value="">{user.role === 'manager' ? 'All locations' : 'Assigned locations'}</option>{locations.map((row) => <option key={row._id} value={row._id}>{row.name} · {row.code}</option>)}</select></label>
      <span className="dashboard-sync"><span />Updated just now</span>
    </div>

    {error && <div className="banner error dashboard-banner">{error}<button className="button secondary small" onClick={load}>Try again</button></div>}

    <section className="dashboard-kpis" aria-label="Inventory key metrics">
      {loading && !data ? Array.from({ length: 4 }, (_, index) => <div className="metric-card skeleton" key={index} />) : metrics.map(({ key, label, detail, icon: Icon, tone }) => <article className={`dashboard-kpi ${tone}`} key={key}>
        <div className="dashboard-kpi-top"><span>{label}</span><span className="dashboard-kpi-icon"><Icon size={17} /></span></div>
        <strong>{number(data.metrics[key])}</strong>
        <small>{detail}</small>
      </article>)}
    </section>

    {data && <>
      <div className="dashboard-charts">
        <Panel title="Stock movement" action={<span className="dashboard-panel-note">Units received and issued</span>} className="movement-chart-panel">
          {data.movementWeeks.some((row) => row.receipts || row.issues) ? <div className="dashboard-chart-frame"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.movementWeeks} margin={{ top: 8, right: 12, bottom: 0, left: -18 }} barGap={5}>
            <CartesianGrid vertical={false} stroke="#e9eef5" strokeDasharray="3 5" />
            <XAxis dataKey="week" tickFormatter={weekLabel} tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 11 }} minTickGap={16} />
            <YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={{ fill: '#64748b', fontSize: 11 }} />
            <Tooltip labelFormatter={(value) => `Week of ${weekLabel(value)}`} contentStyle={{ border: '1px solid #e2e8f0', borderRadius: 10, boxShadow: '0 8px 24px rgba(15,23,42,.08)' }} />
            <Bar dataKey="receipts" name="Received" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="issues" name="Issued" fill="#93c5fd" radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart></ResponsiveContainer></div> : <EmptyState title="No movement in this period" detail="Receipts and issues will appear here as your team records stock." />}
          <div className="chart-legend"><span><i className="blue-dot" />Received</span><span><i className="pale-dot" />Issued</span></div>
        </Panel>

        <Panel title="Stock by category" action={<span className="dashboard-panel-note">{number(categoryTotal)} units total</span>} className="category-chart-panel">
          {categoryTotal > 0 ? <div className="category-chart-layout">
            <div className="category-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.categoryStock.filter((row) => row.onHand > 0)} dataKey="onHand" nameKey="category" innerRadius="67%" outerRadius="92%" paddingAngle={2} stroke="none">{data.categoryStock.filter((row) => row.onHand > 0).map((row, index) => <Cell key={row.category} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip formatter={(value) => [`${number(value)} units`, 'On hand']} /></PieChart></ResponsiveContainer><div className="donut-total"><strong>{number(categoryTotal)}</strong><small>units</small></div></div>
            <div className="category-legend">{data.categoryStock.filter((row) => row.onHand > 0).slice(0, 6).map((row, index) => <div className="category-legend-row" key={row.category}><i style={{ backgroundColor: chartColors[index % chartColors.length] }} /><span>{row.category}</span><strong>{number(row.onHand)}</strong></div>)}</div>
          </div> : <EmptyState title="No stock by category yet" detail="Receive or transfer stock to see the category mix." />}
        </Panel>
      </div>

      <div className="dashboard-lower-grid">
        <Panel title="Stock by location" action={<MapPin size={16} className="panel-action-icon" />} className="location-stock-panel">
          {data.locationStock.length ? <div className="location-stock-list">{data.locationStock.map((row) => <div className="location-stock-row" key={row.code}>
            <div className="location-stock-head"><span><strong>{row.code}</strong>{row.location}</span><b>{number(row.onHand)} <small>units</small></b></div>
            <div className="location-stock-track" role="progressbar" aria-label={`${row.location} stock share`} aria-valuemin="0" aria-valuemax={maxLocation} aria-valuenow={row.onHand}><span style={{ width: `${Math.max(row.onHand > 0 ? 3 : 0, row.onHand / maxLocation * 100)}%` }} /></div>
          </div>)}</div> : <EmptyState title="No locations available" detail="Locations assigned to your account will appear here." />}
        </Panel>

        <Panel title="Needs attention" action={<button className="link-button" onClick={() => navigate('/app/alerts')}>View alerts</button>} className="low-stock-panel">
          {data.lowStockItems.length ? <div className="low-stock-list">{data.lowStockItems.slice(0, 5).map((row) => <button className="low-stock-row" key={row._id} onClick={() => navigate(`/app/inventory/${row._id}`)}>
            <span className="low-stock-mark"><BellRing size={15} /></span><span className="low-stock-copy"><strong>{row.name}</strong><small>{row.sku} · {row.category || 'Uncategorized'}</small></span><span className="low-stock-qty"><strong>{number(row.onHand)}</strong><small>of {number(row.reorderLevel)}</small></span><span className="low-stock-status">{row.isDismissed ? 'Dismissed' : 'Reorder'}</span>
          </button>)}</div> : <EmptyState title="Stock levels are healthy" detail="Items at or below reorder level appear here." />}
        </Panel>
      </div>

      <div className="dashboard-activity-grid">
        <Panel title="Recent stock movements" action={<button className="link-button" onClick={() => navigate('/app/movements')}>View all</button>} className="recent-movements-panel">
          {data.recentMovements.length ? <div className="table-scroll"><table className="dashboard-table"><thead><tr><th>Movement</th><th>Item</th><th>Quantity</th><th>Location</th><th>Recorded</th></tr></thead><tbody>{data.recentMovements.map((row) => <tr key={row._id}>
            <td><MovementLabel type={row.type} /></td><td><strong>{row.item?.name}</strong><small className="table-sub">{row.item?.sku}</small></td><td className="dashboard-move-qty">{row.type === 'issue' || (row.type === 'adjustment' && row.adjustmentDirection === 'decrease') ? <TrendingDown size={14} /> : <TrendingUp size={14} />}{number(row.quantity)} {row.item?.unit}</td><td>{row.type === 'transfer' ? `${row.sourceLocation?.code} → ${row.destinationLocation?.code}` : row.location?.name}</td><td>{new Date(row.createdAt).toLocaleDateString()}</td>
          </tr>)}</tbody></table></div> : <EmptyState title="No movements yet" detail="Your recent receipts, issues and transfers will appear here." />}
        </Panel>

        <Panel title="Recent activity" action={<span className="dashboard-panel-note">Item history</span>} className="recent-activity-panel">
          {data.recentActivity.length ? <div className="activity-list">{data.recentActivity.map((event) => <div className="activity-row" key={event._id}>
            <span className={`activity-mark ${event.eventType}`}><Activity size={14} /></span><span className="activity-copy"><strong>{event.eventType === 'item_created' ? 'Item created' : event.eventType === 'note' ? 'Note added' : `${event.field} updated`}</strong><small>{event.item?.name || 'Inventory item'} · {event.performedBy?.name || 'Team member'}</small>{event.note && <small className="activity-note">{event.note}</small>}</span><time>{new Date(event.createdAt).toLocaleDateString()}</time>
          </div>)}</div> : <EmptyState title="No recent activity" detail="New items and item updates appear here." />}
        </Panel>
      </div>

      <div className="dashboard-quick-actions"><span><strong>Quick actions</strong><small>Start a stock workflow</small></span><div>
        <button className="button secondary" onClick={() => navigate('/app/movements?type=receipt')}><ArrowDownLeft size={15} />Receive</button>
        <button className="button secondary" onClick={() => navigate('/app/movements?type=issue')}><ArrowUpRight size={15} />Issue</button>
        <button className="button secondary" onClick={() => navigate('/app/movements?type=transfer')}><ArrowLeftRight size={15} />Transfer</button>
      </div></div>
    </>}
  </div>;
}
