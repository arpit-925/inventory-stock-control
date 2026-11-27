import { useEffect, useState } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, Boxes, CircleAlert, Package, RefreshCw } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, messageFrom } from '../api.js';
import { PageHeader, Panel } from '../components.jsx';

const metrics = [
  { key: 'activeItems', title: 'Active items', icon: Package, hint: 'Across your catalog' },
  { key: 'lowStock', title: 'Low stock items', icon: CircleAlert, hint: 'At or below reorder level', warning: true },
  { key: 'movementsToday', title: 'Movements today', icon: Activity, hint: 'Receipts, issues & transfers' },
  { key: 'distinctItemsMovedThisWeek', title: 'Items moved this week', icon: Boxes, hint: 'Distinct SKUs with activity' },
];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  async function load() {
    setError('');
    try { setData((await api.get('/dashboard')).data); }
    catch (problem) { setError(messageFrom(problem)); }
  }
  useEffect(() => { load(); }, []);
  return <>
    <PageHeader title="Dashboard" description="A clear view of stock and movement across your locations." action={<button className="button secondary" onClick={load}><RefreshCw size={15} />Refresh</button>} />
    {error && !data ? <div className="table-panel dashboard-error"><strong>Dashboard unavailable</strong><p>{error}</p><button className="button secondary" onClick={load}>Try again</button></div> : !data ? <div className="metric-grid" aria-label="Loading dashboard">{metrics.map((metric) => <div className="metric-card skeleton" key={metric.key} />)}</div> : <>
      <div className="metric-grid">{metrics.map(({ key, title, icon: Icon, hint, warning }) => <article className="metric-card" key={key}><div className={`metric-icon ${warning && data.metrics[key] ? 'warn' : ''}`}><Icon size={18} /></div><span className="metric-label">{title}</span><strong className="metric-value">{data.metrics[key].toLocaleString()}</strong><span className="metric-hint">{hint}</span></article>)}</div>
      <div className="dashboard-grid"><Panel title="Stock movement" action={<span className="subtle-label">Last 8 weeks</span>}><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.movementWeeks} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}><CartesianGrid vertical={false} stroke="#eef2f7" /><XAxis dataKey="week" tickFormatter={(value) => new Date(`${value}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })} tickLine={false} axisLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} /><Tooltip /><Bar dataKey="receipts" name="Receipts" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={24} /><Bar dataKey="issues" name="Issues" fill="#93c5fd" radius={[4, 4, 0, 0]} maxBarSize={24} /></BarChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="blue-dot" />Receipts</span><span><i className="pale-dot" />Issues</span></div></Panel>
        <Panel title="On hand by category"><div className="breakdown-list">{data.categoryStock.length ? data.categoryStock.map((row) => <div className="breakdown-row" key={row.category}><span>{row.category}</span><strong>{row.onHand.toLocaleString()}</strong></div>) : <p className="muted">No stock has been recorded.</p>}</div></Panel>
        <Panel title="On hand by location"><div className="breakdown-list">{data.locationStock.length ? data.locationStock.map((row) => <div className="breakdown-row" key={row.code}><span><strong className="location-code">{row.code}</strong>{row.location}</span><strong>{row.onHand.toLocaleString()}</strong></div>) : <p className="muted">No location stock is available.</p>}</div></Panel>
      </div>
    </>}
  </>;
}
