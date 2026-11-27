import { useEffect, useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { api, messageFrom } from '../api.js';
import { useAuth } from '../auth.jsx';
import { EmptyState, PageHeader, useToast, Toast } from '../components.jsx';

export default function Alerts() {
  const { user } = useAuth(); const { toast, notify, clear } = useToast(); const [rows, setRows] = useState([]);
  async function load() { try { setRows((await api.get('/alerts')).data); } catch (error) { notify(messageFrom(error), 'error'); } }
  useEffect(() => { load(); }, []);
  async function dismiss(item) { try { await api.post(`/alerts/${item._id}/dismiss`); notify(`Alert dismissed for ${item.name}`); load(); } catch (error) { notify(messageFrom(error), 'error'); } }
  return <><PageHeader title="Low stock alerts" description="Items at or below their reorder level, based on total stock across locations." /><div className="alert-summary"><span className="alert-summary-icon"><AlertTriangle size={19} /></span><span><strong>{rows.filter((row) => !row.isDismissed).length} active alerts</strong><small>Dismissed alerts return after stock rises above the reorder level and falls again.</small></span></div><div className="table-panel">{rows.length ? <div className="table-scroll"><table><thead><tr><th>ITEM</th><th>CATEGORY</th><th>ON HAND</th><th>REORDER LEVEL</th><th>STATUS</th><th /></tr></thead><tbody>{rows.map((row) => <tr key={row._id}><td><strong>{row.name}</strong><small className="table-sub">{row.sku}</small></td><td>{row.category || '—'}</td><td><strong className="danger-text">{row.onHand}</strong></td><td>{row.reorderLevel}</td><td><span className={`badge ${row.isDismissed ? 'neutral' : 'warning'}`}>{row.isDismissed ? 'Dismissed' : 'Needs attention'}</span></td><td>{user.role === 'manager' && !row.isDismissed && <button className="button secondary small" onClick={() => dismiss(row)}><Check size={14} />Dismiss</button>}</td></tr>)}</tbody></table></div> : <EmptyState title="All stock levels look good" detail="Items at or below reorder level will appear here." />}</div><Toast toast={toast} onClose={clear} /></>;
}
