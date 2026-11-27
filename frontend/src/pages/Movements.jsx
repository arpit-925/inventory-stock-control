import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowLeftRight, ArrowUpRight, Plus } from 'lucide-react';
import { api, messageFrom } from '../api.js';
import { useAuth } from '../auth.jsx';
import { EmptyState, Modal, PageHeader, useToast, Toast } from '../components.jsx';

const blank = { type: 'receipt', item: '', quantity: '', location: '', sourceLocation: '', destinationLocation: '', adjustmentDirection: 'increase', reason: '', reference: '', note: '' };

export default function Movements() {
  const { user } = useAuth();
  const { toast, notify, clear } = useToast();
  const [rows, setRows] = useState([]); const [items, setItems] = useState([]); const [locations, setLocations] = useState([]);
  const [form, setForm] = useState(blank); const [open, setOpen] = useState(false); const [error, setError] = useState('');
  async function load() { try { const [moves, inventory, locs] = await Promise.all([api.get('/movements', { params: { limit: 50 } }), api.get('/items', { params: { limit: 100 } }), api.get('/locations')]); setRows(moves.data.data); setItems(inventory.data.data); setLocations(locs.data); } catch (problem) { setError(messageFrom(problem)); } }
  useEffect(() => { load(); }, []);
  async function submit(event) {
    event.preventDefault();
    const body = { type: form.type, item: form.item, quantity: Number(form.quantity), reference: form.reference || undefined, note: form.note || undefined };
    if (form.type === 'transfer') { body.sourceLocation = form.sourceLocation; body.destinationLocation = form.destinationLocation; }
    else { body.location = form.location; if (form.type === 'adjustment') { body.reason = form.reason; body.adjustmentDirection = form.adjustmentDirection; } }
    try { await api.post('/movements', body); setOpen(false); setForm(blank); notify('Stock movement recorded'); window.dispatchEvent(new Event('stockroom:refresh-alerts')); load(); }
    catch (problem) { notify(messageFrom(problem), 'error'); }
  }
  return <>
    <PageHeader title="Stock movements" description="Every receipt, issue, transfer, and adjustment is recorded in the ledger." action={<button className="button primary" onClick={() => setOpen(true)}><Plus size={16} />Record movement</button>} />
    {error && <div className="banner error">{error}</div>}
    <div className="table-panel">{rows.length ? <div className="table-scroll"><table><thead><tr><th>MOVEMENT</th><th>ITEM</th><th>QUANTITY</th><th>LOCATION</th><th>RECORDED BY</th><th>DATE</th></tr></thead><tbody>{rows.map((row) => <tr key={row._id}><td><span className={`movement-type ${row.type}`}>{row.type === 'receipt' ? <ArrowDownRight size={14} /> : row.type === 'issue' ? <ArrowUpRight size={14} /> : <ArrowLeftRight size={14} />}{row.type}</span></td><td><strong>{row.item?.name}</strong><small className="table-sub">{row.item?.sku}</small></td><td>{row.quantity}</td><td>{row.type === 'transfer' ? `${row.sourceLocation?.code} → ${row.destinationLocation?.code}` : row.location?.name}</td><td>{row.recordedBy?.name}</td><td>{new Date(row.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div> : <EmptyState title="No stock movements yet" detail="Record a receipt to start building the stock ledger." />}</div>
    {open && <Modal title="Record stock movement" onClose={() => setOpen(false)}><form className="form-stack" onSubmit={submit}><div className="form-grid">
      <label>Movement type<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="receipt">Receipt</option><option value="issue">Issue</option><option value="transfer">Transfer</option>{user.role === 'manager' && <option value="adjustment">Adjustment</option>}</select></label>
      <label>Item<select required value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })}><option value="">Select item</option>{items.filter((item) => !item.isArchived).map((item) => <option key={item._id} value={item._id}>{item.sku} · {item.name}</option>)}</select></label>
      <label>Quantity<input required min="0.001" step="any" type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></label>
      {form.type === 'transfer' ? <><label>From location<select required value={form.sourceLocation} onChange={(e) => setForm({ ...form, sourceLocation: e.target.value })}><option value="">Select source</option>{locations.map((location) => <option key={location._id} value={location._id}>{location.name}</option>)}</select></label><label>To location<select required value={form.destinationLocation} onChange={(e) => setForm({ ...form, destinationLocation: e.target.value })}><option value="">Select destination</option>{locations.map((location) => <option key={location._id} value={location._id}>{location.name}</option>)}</select></label></> : <label>Location<select required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}><option value="">Select location</option>{locations.map((location) => <option key={location._id} value={location._id}>{location.name}</option>)}</select></label>}
      {form.type === 'adjustment' && <><label>Adjustment direction<select value={form.adjustmentDirection} onChange={(e) => setForm({ ...form, adjustmentDirection: e.target.value })}><option value="increase">Increase</option><option value="decrease">Decrease</option></select></label><label>Reason<input required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></label></>}
      <label>Reference<input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></label><label className="wide">Note<input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
    </div><div className="modal-actions"><button type="button" className="button secondary" onClick={() => setOpen(false)}>Cancel</button><button className="button primary">Save movement</button></div></form></Modal>}
    <Toast toast={toast} onClose={clear} />
  </>;
}
