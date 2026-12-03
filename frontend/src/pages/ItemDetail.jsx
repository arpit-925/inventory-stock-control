import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowDownRight, ArrowLeftRight, ArrowUpRight, Pencil, Send } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, messageFrom } from '../api.js';
import { EmptyState, PageHeader, Panel, useToast, Toast } from '../components.jsx';
import { useAuth } from '../auth.jsx';
import { Modal } from '../components.jsx';

export default function ItemDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast, notify, clear } = useToast();
  const [data, setData] = useState(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [categories, setCategories] = useState([]);
  const [editForm, setEditForm] = useState(null);
  async function load() { try { const result = await api.get(`/items/${id}`); setData(result.data); } catch (problem) { setError(messageFrom(problem)); } }
  useEffect(() => { load(); }, [id]);
  async function addNote(event) { event.preventDefault(); try { await api.post(`/items/${id}/notes`, { note }); setNote(''); notify('Note added to item history'); load(); } catch (problem) { notify(messageFrom(problem), 'error'); } }
  async function editItem(event) {
    event.preventDefault();
    if (editSaving) return;
    setEditSaving(true);
    setEditError('');
    try {
      await api.patch(`/items/${id}`, { ...editForm, reorderLevel: Number(editForm.reorderLevel) });
      setEditOpen(false);
      notify('Item details updated');
      await load();
    } catch (problem) {
      setEditError(messageFrom(problem));
    } finally {
      setEditSaving(false);
    }
  }
  async function openEdit() { try { const { data } = await api.get('/categories'); setCategories(data); setEditForm({ sku: item.sku, barcode: item.barcode || '', name: item.name, description: item.description || '', unit: item.unit, category: item.category?._id || '', reorderLevel: item.reorderLevel }); setEditError(''); setEditOpen(true); } catch (problem) { notify(messageFrom(problem), 'error'); } }
  if (!data) return <div className="loading-screen">{error || 'Loading item…'}</div>;
  const { item, movements, timeline, stockByLocation } = data;
  const totalOnHand = stockByLocation.reduce((sum, entry) => sum + entry.quantity, 0);
  const isLowStock = data.isLowStock ?? (totalOnHand <= item.reorderLevel);
  return <>
    <button className="back-link" onClick={() => navigate('/app/inventory')}><ArrowLeft size={16} />Back to inventory</button>
    <PageHeader title={item.name} description={`${item.sku} · ${item.unit} · ${item.category?.name || 'Uncategorized'}`} action={<div className="header-actions">{user.role === 'manager' && <button className="button secondary" onClick={openEdit}><Pencil size={14} />Edit item</button>}<span className={`badge ${item.isArchived ? 'neutral' : 'success'}`}>{item.isArchived ? 'Archived' : 'Active item'}</span></div>} />
    <section className="item-detail-overview"><div><span>SKU</span><strong>{item.sku}</strong></div><div><span>Barcode</span><strong>{item.barcode || 'Not set'}</strong></div><div><span>Category</span><strong>{item.category?.name || 'Uncategorized'}</strong></div><div><span>{user.role === 'staff' ? 'Assigned-location stock' : 'Total on hand'}</span><strong>{totalOnHand} <small>{item.unit}</small></strong></div><div><span>Reorder level</span><strong>{item.reorderLevel} <small>{item.unit}</small></strong></div><div className={`item-stock-state ${isLowStock ? 'low' : ''}`}><span>Stock status</span><strong>{isLowStock ? 'Below reorder level' : 'Stock available'}</strong></div>{item.description && <p>{item.description}</p>}</section>
    {error && <div className="banner error">{error}</div>}
    <div className="detail-grid"><Panel title="Stock by location"><div className="breakdown-list">{stockByLocation.length ? stockByLocation.map((entry) => <div className="breakdown-row" key={entry.location?._id}><span><strong className="location-code">{entry.location?.code}</strong>{entry.location?.name}</span><strong>{entry.quantity} {item.unit}</strong></div>) : <EmptyState title="No stock recorded" detail="Record a receipt to add stock to a location." />}</div><div className="detail-total"><span>{user.role === 'staff' ? 'Assigned-location stock' : 'Total on hand'}</span><strong>{totalOnHand} {item.unit}</strong><small>Reorder at {item.reorderLevel}</small></div></Panel>
      <Panel title="Item history" action={<span className="subtle-label">Permanent record</span>}><form className="note-form" onSubmit={addNote}><input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a note to this item’s timeline" required maxLength={2000} /><button className="button secondary" aria-label="Add note"><Send size={15} /></button></form><div className="timeline">{timeline.length ? timeline.map((event) => <div className="timeline-item" key={event._id}><span className={`timeline-dot ${event.eventType}`} /> <div><div className="timeline-title">{event.eventType === 'item_created' ? 'Item created' : event.eventType === 'note' ? 'Note added' : `${event.field} updated`}</div>{event.eventType === 'field_changed' && <p className="timeline-detail">{String(event.oldValue)} <span>→</span> {String(event.newValue)}</p>}{event.note && <p className="timeline-detail">{event.note}</p>}<small>{event.performedBy?.name || 'Team member'} · {new Date(event.createdAt).toLocaleString()}</small></div></div>) : <EmptyState />}</div></Panel>
    </div>
    <Panel title="Movement history" action={<span className="subtle-label">{movements.length} records · oldest first</span>}>{movements.length ? <div className="table-scroll"><table><thead><tr><th>TYPE</th><th>QUANTITY</th><th>LOCATION</th><th>RECORDED BY</th><th>DATE</th></tr></thead><tbody>{movements.map((movement) => <tr key={movement._id}><td><span className={`movement-type ${movement.type}`}>{movement.type === 'receipt' ? <ArrowDownRight size={14} /> : movement.type === 'issue' ? <ArrowUpRight size={14} /> : <ArrowLeftRight size={14} />}{movement.type}</span></td><td>{movement.type === 'issue' || (movement.type === 'adjustment' && movement.adjustmentDirection === 'decrease') ? '−' : '+'}{movement.quantity} {item.unit}</td><td>{movement.type === 'transfer' ? `${movement.sourceLocation?.code} → ${movement.destinationLocation?.code}` : movement.location?.name}</td><td>{movement.recordedBy?.name}</td><td>{new Date(movement.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div> : <EmptyState title="No movements yet" detail="Stock history appears after your first movement." />}</Panel>
    <Toast toast={toast} onClose={clear} />
    {editOpen && editForm && <Modal title="Edit inventory item" onClose={() => { if (!editSaving) setEditOpen(false); }}><form className="form-stack" onSubmit={editItem}><div className="form-grid"><label>SKU<input required value={editForm.sku} onChange={(e) => setEditForm({ ...editForm, sku: e.target.value })} /></label><label>Barcode<input maxLength={128} placeholder="Optional" value={editForm.barcode} onChange={(e) => setEditForm({ ...editForm, barcode: e.target.value })} /></label><label>Item name<input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></label><label>Unit<input required value={editForm.unit} onChange={(e) => setEditForm({ ...editForm, unit: e.target.value })} /></label><label>Category<select required value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}>{categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select></label><label>Reorder level<input type="number" min="0" required value={editForm.reorderLevel} onChange={(e) => setEditForm({ ...editForm, reorderLevel: e.target.value })} /></label><label className="wide">Description<textarea rows="3" value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></label></div>{editError && <div className="banner error" role="alert">{editError}</div>}<div className="modal-actions"><button type="button" className="button secondary" disabled={editSaving} onClick={() => setEditOpen(false)}>Cancel</button><button className="button primary" disabled={editSaving}>{editSaving ? 'Saving…' : 'Save changes'}</button></div></form></Modal>}
  </>;
}
