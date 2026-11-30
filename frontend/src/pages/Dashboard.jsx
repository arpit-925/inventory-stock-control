import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Boxes,
  ChevronRight,
  Clock,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { api, messageFrom } from '../api.js';
import { useAuth } from '../auth.jsx';
import { EmptyState, PageHeader, Panel } from '../components.jsx';

const chartColors = ['#2563eb', '#60a5fa', '#16a34a', '#f59e0b', '#8b5cf6', '#94a3b8'];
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
  return new Date(`${value}T00:00:00Z`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function MovementLabel({ type }) {
  if (type === 'receipt') {
    return (
      <span className="movement-type receipt">
        <ArrowDownRight size={14} />
        Receipt
      </span>
    );
  }
  if (type === 'issue') {
    return (
      <span className="movement-type issue">
        <ArrowUpRight size={14} />
        Issue
      </span>
    );
  }
  if (type === 'transfer') {
    return (
      <span className="movement-type transfer">
        <ArrowLeftRight size={14} />
        Transfer
      </span>
    );
  }
  return (
    <span className="movement-type adjustment">
      <Activity size={14} />
      Adjustment
    </span>
  );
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

  useEffect(() => {
    load();
  }, [weeks, location]);

  useEffect(() => {
    api
      .get('/locations')
      .then(({ data: result }) => setLocations(result))
      .catch((problem) => setError(messageFrom(problem)));
  }, []);

  const categoryTotal = useMemo(
    () => data?.categoryStock.reduce((sum, row) => sum + row.onHand, 0) || 0,
    [data],
  );
  const maxLocation = Math.max(1, ...(data?.locationStock.map((row) => row.onHand) || [0]));

  const metrics = data
    ? [
        {
          key: 'activeItems',
          label: 'Active items',
          detail: 'Across active catalog',
          icon: Package,
          tone: 'blue',
        },
        {
          key: 'lowStock',
          label: 'Low-stock items',
          detail: (
            <>
              <span className={`kpi-highlight ${data.metrics.lowStock > 0 ? 'amber' : 'green'}`}>
                {data.metrics.lowStock > 0 ? 'Needs attention' : 'All healthy'}
              </span>{' '}
              across catalog
            </>
          ),
          icon: Bell,
          tone: 'amber',
        },
        {
          key: 'movementsToday',
          label: 'Movements today',
          detail: (
            <>
              <span className="kpi-highlight green">Live ledger</span> receipts & issues
            </>
          ),
          icon: Activity,
          tone: 'teal',
        },
        {
          key: 'distinctItemsMovedThisWeek',
          label: 'Items moved this week',
          detail: 'Unique SKUs with activity',
          icon: Boxes,
          tone: 'violet',
        },
      ]
    : [];

  return (
    <div className="dashboard-v2">
      <PageHeader
        title="Inventory overview"
        description="A clear view of your stock. A better way to work."
        action={
          <div className="dashboard-header-actions">
            <label className="dashboard-filter-pill">
              <Clock size={14} color="#64748B" />
              <select aria-label="Timeframe" value={weeks} onChange={(e) => setWeeks(e.target.value)}>
                <option value="4">Last 4 weeks</option>
                <option value="8">Last 8 weeks</option>
                <option value="12">Last 12 weeks</option>
              </select>
            </label>

            <label className="dashboard-filter-pill">
              <MapPin size={14} color="#64748B" />
              <select aria-label="Location" value={location} onChange={(e) => setLocation(e.target.value)}>
                <option value="">{user.role === 'manager' ? 'All locations' : 'Assigned locations'}</option>
                {locations.map((row) => (
                  <option key={row._id} value={row._id}>
                    {row.name} · {row.code}
                  </option>
                ))}
              </select>
            </label>

            <button className="button secondary" onClick={load} disabled={loading} aria-label="Refresh dashboard">
              <RefreshCw size={15} />
              <span>Refresh</span>
            </button>

            <button className="button primary" onClick={() => navigate('/app/movements?type=receipt')}>
              <Plus size={15} />
              <span>Receive stock</span>
            </button>
          </div>
        }
      />

      {error && (
        <div className="banner error dashboard-banner">
          <span>{error}</span>
          <button className="button secondary small" onClick={load}>
            Try again
          </button>
        </div>
      )}

      {/* 4 KPI Cards */}
      <section className="dashboard-kpis" aria-label="Inventory key metrics">
        {loading && !data
          ? Array.from({ length: 4 }, (_, index) => <div className="dashboard-kpi skeleton" key={index} />)
          : metrics.map(({ key, label, detail, icon: Icon, tone }) => (
              <article className={`dashboard-kpi ${tone}`} key={key}>
                <div className="dashboard-kpi-top">
                  <span>{label}</span>
                  <span className="dashboard-kpi-icon">
                    <Icon size={17} />
                  </span>
                </div>
                <strong>{number(data.metrics[key])}</strong>
                <small>{detail}</small>
              </article>
            ))}
      </section>

      {data && (
        <>
          {/* Middle Row: Stock Movement Chart + Needs Attention */}
          <div className="dashboard-charts">
            <Panel
              title="Stock movement"
              action={<span className="dashboard-panel-note">Incoming and outgoing units</span>}
              className="movement-chart-panel"
            >
              {data.movementWeeks.some((row) => row.receipts || row.issues) ? (
                <div className="dashboard-chart-frame">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.movementWeeks} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}>
                      <defs>
                        <linearGradient id="stockInFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.14} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="#f1f5f9" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="week"
                        tickFormatter={weekLabel}
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: '#64748b', fontSize: 11 }}
                        minTickGap={16}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        allowDecimals={false}
                        tick={{ fill: '#64748b', fontSize: 11 }}
                      />
                      <Tooltip
                        labelFormatter={(value) => `Week of ${weekLabel(value)}`}
                        contentStyle={{
                          border: '1px solid #e2e8f0',
                          borderRadius: 10,
                          boxShadow: '0 8px 24px rgba(15,23,42,.08)',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="receipts"
                        name="Stock in"
                        stroke="#2563eb"
                        strokeWidth={2.2}
                        fillOpacity={1}
                        fill="url(#stockInFill)"
                      />
                      <Area
                        type="monotone"
                        dataKey="issues"
                        name="Stock out"
                        stroke="#93c5fd"
                        strokeWidth={2}
                        fillOpacity={0}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState
                  title="No movement in this period"
                  detail="Receipts and issues will appear here as your team records stock."
                />
              )}
              <div className="chart-legend">
                <span>
                  <i className="blue-dot" />
                  Stock in
                </span>
                <span>
                  <i className="pale-dot" />
                  Stock out
                </span>
              </div>
            </Panel>

            <Panel
              title="Needs attention"
              action={
                <span className={`badge ${data.lowStockItems.length > 0 ? 'warning' : 'success'}`}>
                  {data.lowStockItems.length} {data.lowStockItems.length === 1 ? 'alert' : 'alerts'}
                </span>
              }
              className="low-stock-panel"
            >
              {data.lowStockItems.length ? (
                <>
                  <div className="low-stock-list">
                    {data.lowStockItems.slice(0, 4).map((row) => (
                      <button
                        className="low-stock-row"
                        key={row._id}
                        onClick={() => navigate(`/app/inventory/${row._id}`)}
                      >
                        <span className="low-stock-mark">
                          <Package size={16} />
                        </span>
                        <span className="low-stock-copy">
                          <strong>{row.name}</strong>
                          <small>
                            Only {number(row.onHand)} left · Min. {number(row.reorderLevel)}
                          </small>
                        </span>
                        <ChevronRight size={16} color="#94A3B8" />
                      </button>
                    ))}
                  </div>
                  <div className="panel-footer-link">
                    <button className="link-button" onClick={() => navigate('/app/alerts')}>
                      <span>View all stock alerts</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </>
              ) : (
                <EmptyState
                  title="Stock levels are healthy"
                  detail="Items at or below reorder level appear here."
                />
              )}
            </Panel>
          </div>

          {/* Lower Row: Stock by Category + Stock by Location */}
          <div className="dashboard-lower-grid">
            <Panel
              title="Stock by category"
              action={<span className="dashboard-panel-note">{number(categoryTotal)} units total</span>}
              className="category-chart-panel"
            >
              {categoryTotal > 0 ? (
                <div className="category-chart-layout">
                  <div className="category-donut">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.categoryStock.filter((row) => row.onHand > 0)}
                          dataKey="onHand"
                          nameKey="category"
                          innerRadius="67%"
                          outerRadius="92%"
                          paddingAngle={2}
                          stroke="none"
                        >
                          {data.categoryStock
                            .filter((row) => row.onHand > 0)
                            .map((row, index) => (
                              <Cell key={row.category} fill={chartColors[index % chartColors.length]} />
                            ))}
                        </Pie>
                        <Tooltip formatter={(value) => [`${number(value)} units`, 'On hand']} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-total">
                      <strong>{number(categoryTotal)}</strong>
                      <small>units</small>
                    </div>
                  </div>
                  <div className="category-legend">
                    {data.categoryStock
                      .filter((row) => row.onHand > 0)
                      .slice(0, 6)
                      .map((row, index) => (
                        <div className="category-legend-row" key={row.category}>
                          <i style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                          <span>{row.category}</span>
                          <strong>{number(row.onHand)}</strong>
                        </div>
                      ))}
                  </div>
                </div>
              ) : (
                <EmptyState
                  title="No stock by category yet"
                  detail="Receive or transfer stock to see the category mix."
                />
              )}
            </Panel>

            <Panel
              title="Stock by location"
              action={<MapPin size={16} color="#94A3B8" />}
              className="location-stock-panel"
            >
              {data.locationStock.length ? (
                <div className="location-stock-list">
                  {data.locationStock.map((row) => (
                    <div className="location-stock-row" key={row.code}>
                      <div className="location-stock-head">
                        <span>
                          <strong>{row.code}</strong>
                          {row.location}
                        </span>
                        <b>
                          {number(row.onHand)} <small>units</small>
                        </b>
                      </div>
                      <div
                        className="location-stock-track"
                        role="progressbar"
                        aria-label={`${row.location} stock share`}
                        aria-valuemin="0"
                        aria-valuemax={maxLocation}
                        aria-valuenow={row.onHand}
                      >
                        <span
                          style={{
                            width: `${Math.max(row.onHand > 0 ? 3 : 0, (row.onHand / maxLocation) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No locations available"
                  detail="Locations assigned to your account will appear here."
                />
              )}
            </Panel>
          </div>

          {/* Recent Stock Movements Table */}
          <Panel
            title="Recent stock movements"
            action={
              <button className="link-button" onClick={() => navigate('/app/movements')}>
                <span>View all movements</span>
                <ArrowRight size={14} />
              </button>
            }
            className="recent-movements-panel"
          >
            {data.recentMovements.length ? (
              <div className="table-scroll">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Movement</th>
                      <th>Product</th>
                      <th>Quantity</th>
                      <th>Location</th>
                      <th>Recorded</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentMovements.map((row) => (
                      <tr key={row._id}>
                        <td>
                          <MovementLabel type={row.type} />
                        </td>
                        <td>
                          <strong className="item-name">{row.item?.name}</strong>
                          <small className="table-sub">{row.item?.sku}</small>
                        </td>
                        <td className="dashboard-move-qty">
                          {row.type === 'issue' ||
                          (row.type === 'adjustment' && row.adjustmentDirection === 'decrease') ? (
                            <TrendingDown size={14} />
                          ) : (
                            <TrendingUp size={14} />
                          )}
                          <span>
                            {number(row.quantity)} {row.item?.unit}
                          </span>
                        </td>
                        <td>
                          {row.type === 'transfer'
                            ? `${row.sourceLocation?.code} → ${row.destinationLocation?.code}`
                            : row.location?.name}
                        </td>
                        <td>{new Date(row.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No movements yet"
                detail="Your recent receipts, issues and transfers will appear here."
              />
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
