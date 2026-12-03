import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownRight, ArrowLeftRight, ArrowUpRight, Check, LockKeyhole, Plus, Search, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { api, messageFrom } from '../api.js';
import { useAuth } from '../auth.jsx';
import { EmptyState, Modal, PageHeader, useToast, Toast } from '../components.jsx';

const blank = { type: 'receipt', item: '', quantity: '', location: '', sourceLocation: '', destinationLocation: '', adjustmentDirection: 'increase', reason: '', reference: '', note: '' };
const movementTypes = ['receipt', 'issue', 'transfer', 'adjustment'];
const quantityOf = (item, locationId) => item?.stockByLocation.find((entry) => String(entry.location?._id || entry.location) === String(locationId))?.quantity || 0;

export default function Movements() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const { toast, notify, clear } = useToast();
  const [rows, setRows] = useState([]);
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState(blank);
  const [open, setOpen] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedMovement, setSelectedMovement] = useState(null);
  const [lookupCode, setLookupCode] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupStatus, setLookupStatus] = useState(null);
  const lookupInputRef = useRef(null);
  const quantityInputRef = useRef(null);

  useEffect(() => {
    if (!open || reviewing) return undefined;
    const timer = window.setTimeout(() => lookupInputRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open, reviewing]);

  useEffect(() => {
    if (!selectedMovement) return undefined;
    const closeOnEscape = (event) => { if (event.key === 'Escape') setSelectedMovement(null); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedMovement]);

  async function load() {
    setLoading(true);
    try {
      const [moves, inventory, locs] = await Promise.all([
        api.get('/movements', { params: { limit: 50 } }),
        api.get('/items', { params: { limit: 100 } }),
        api.get('/locations'),
      ]);
      setRows(moves.data.data);
      setItems(inventory.data.data);
      setLocations(locs.data);
      setForm((current) => ({
        ...current,
        location: current.location || locs.data[0]?._id || '',
        sourceLocation: current.sourceLocation || locs.data[0]?._id || '',
        destinationLocation: current.destinationLocation || locs.data[1]?._id || '',
      }));
      setError('');
    } catch (problem) { setError(messageFrom(problem)); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);
  useEffect(() => {
    const type = searchParams.get('type');
    if (movementTypes.includes(type) && (type !== 'adjustment' || user.role === 'manager')) {
      setForm((current) => ({ ...current, type }));
      setReviewing(false);
      setOpen(true);
    }
  }, [searchParams, user.role]);

  const selectedItem = useMemo(() => items.find((item) => item._id === form.item), [items, form.item]);
  const sourceId = form.type === 'transfer' ? form.sourceLocation : form.location;
  const available = quantityOf(selectedItem, sourceId);
  const requiresAvailableStock = form.type === 'issue' || form.type === 'transfer' || (form.type === 'adjustment' && form.adjustmentDirection === 'decrease');
  const exceedsAvailable = requiresAvailableStock && Number(form.quantity) > available;
  const invalidTransfer = form.type === 'transfer' && form.sourceLocation && form.sourceLocation === form.destinationLocation;
  const locationLabel = (id) => locations.find((row) => row._id === id)?.name || 'Select location';

  function closeForm() {
    setOpen(false);
    setReviewing(false);
    setLookupCode('');
    setLookupStatus(null);
  }

  async function lookupItem() {
    const code = lookupCode.trim();
    if (!code || lookingUp) return;
    setLookingUp(true);
    setLookupStatus(null);
    try {
      const { data } = await api.get('/items/lookup', { params: { code } });
      setItems((prev) => {
        const exists = prev.some((entry) => entry._id === data._id);
        return exists ? prev.map((entry) => (entry._id === data._id ? data : entry)) : [data, ...prev];
      });
      setForm((current) => ({ ...current, item: data._id }));
      setLookupStatus({
        type: 'success',
        message: `Selected ${data.name} (${data.sku}${data.barcode ? ` · ${data.barcode}` : ''}) · ${data.unit}`,
      });
      window.setTimeout(() => quantityInputRef.current?.focus(), 0);
    } catch (problem) {
      setLookupStatus({ type: 'error', message: messageFrom(problem) });
    } finally {
      setLookingUp(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!reviewing) {
      setReviewing(true);
      return;
    }
    if (exceedsAvailable) return;
    const body = { type: form.type, item: form.item, quantity: Number(form.quantity), reference: form.reference || undefined, note: form.note || undefined };
    if (form.type === 'transfer') { body.sourceLocation = form.sourceLocation; body.destinationLocation = form.destinationLocation; }
    else {
      body.location = form.location;
      if (form.type === 'adjustment') { body.reason = form.reason; body.adjustmentDirection = form.adjustmentDirection; }
    }
    setSaving(true);
    try {
      await api.post('/movements', body);
      closeForm();
      setForm((current) => ({ ...blank, location: current.location, sourceLocation: current.sourceLocation, destinationLocation: current.destinationLocation }));
      notify('Stock movement recorded');
      window.dispatchEvent(new Event('stockroom:refresh-alerts'));
      load();
    } catch (problem) { notify(messageFrom(problem), 'error'); }
    finally { setSaving(false); }
  }

  const displayLocation = (row) => row.type === 'transfer'
    ? `${row.sourceLocation?.code || row.sourceLocation?.name} → ${row.destinationLocation?.code || row.destinationLocation?.name}`
    : row.location?.name;
  const movementSign = (row) => row.type === 'issue' || (row.type === 'adjustment' && row.adjustmentDirection === 'decrease') ? '−' : '+';
  const quantityLabel = (row) => `${row.quantity}${row.item?.unit ? ` ${row.item.unit}` : ''}`;
  const timestamp = (value) => new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'long' });

  return <>
    <PageHeader title="Stock movements" description="A complete, append-only record of receipts, issues, transfers and adjustments." action={<button className="button primary" onClick={() => { setForm((current) => ({ ...current, type: 'receipt' })); setReviewing(false); setOpen(true); }}><Plus size={16} />Record movement</button>} />
    {error && <div className="banner error">{error}<button className="button secondary small" onClick={load}>Try again</button></div>}
    <div className="movement-summary-strip"><span><strong>{rows.length}</strong><small>Recent ledger entries</small></span><span>Stock changes are checked against the selected location before they are recorded.</span></div>
    <div className="ledger-immutability-note"><LockKeyhole size={15} /><span>Every stock movement is permanently recorded. Ledger entries cannot be modified or deleted.</span></div>
    <div className="table-panel movement-ledger-panel">{rows.length ? <div className="table-scroll"><table className="movement-ledger-table"><thead><tr><th>Movement</th><th>Item</th><th>Quantity</th><th>Location</th><th>Recorded by</th><th>Date</th></tr></thead><tbody>{rows.map((row) => <tr key={row._id} className="movement-ledger-row" tabIndex={0} aria-label={`View ${row.type} movement for ${row.item?.name || 'item'}`} onClick={() => setSelectedMovement(row)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedMovement(row); } }}>
      <td><span className={`movement-type ${row.type}`}>{row.type === 'receipt' ? <ArrowDownRight size={14} /> : row.type === 'issue' ? <ArrowUpRight size={14} /> : <ArrowLeftRight size={14} />}{row.type}</span></td>
      <td><strong>{row.item?.name}</strong><small className="table-sub">{row.item?.sku}</small></td>
      <td className="ledger-quantity">{movementSign(row)}{quantityLabel(row)}</td>
      <td>{displayLocation(row)}</td><td>{row.recordedBy?.name}</td><td>{new Date(row.createdAt).toLocaleString()}</td>
    </tr>)}</tbody></table></div> : loading ? <div className="empty-loading">Loading stock movements…</div> : <EmptyState title="No stock movements yet" detail="Record a receipt to start building the stock ledger." />}</div>

    {selectedMovement && <div className="movement-drawer-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelectedMovement(null)}><aside className="movement-drawer" role="dialog" aria-modal="true" aria-labelledby="movement-drawer-title">
      <div className="movement-drawer-header"><div><span className="subtle-label">Read-only ledger entry</span><h2 id="movement-drawer-title">Movement details</h2></div><button className="icon-button" onClick={() => setSelectedMovement(null)} aria-label="Close movement details"><X size={18} /></button></div>
      <div className="movement-drawer-body"><span className={`movement-type ${selectedMovement.type}`}>{selectedMovement.type === 'receipt' ? <ArrowDownRight size={14} /> : selectedMovement.type === 'issue' ? <ArrowUpRight size={14} /> : <ArrowLeftRight size={14} />}{selectedMovement.type}</span>
        <section className="movement-detail-section"><h3>Record</h3><dl className="movement-detail-list"><div><dt>Movement ID</dt><dd className="movement-id">{selectedMovement._id}</dd></div><div><dt>Item</dt><dd>{selectedMovement.item?.name || 'Unavailable'}</dd></div><div><dt>SKU</dt><dd>{selectedMovement.item?.sku || 'Unavailable'}</dd></div><div><dt>Quantity</dt><dd>{selectedMovement.type === 'transfer' ? '' : movementSign(selectedMovement)}{quantityLabel(selectedMovement)}</dd></div><div><dt>Recorded by</dt><dd>{selectedMovement.recordedBy?.name || 'Unavailable'}</dd></div><div><dt>Recorded at</dt><dd>{timestamp(selectedMovement.createdAt)}<small>{new Date(selectedMovement.createdAt).toISOString()}</small></dd></div></dl></section>
        {selectedMovement.type === 'transfer' ? <section className="movement-detail-section"><h3>Transfer route</h3><div className="movement-transfer-route"><div><small>Source location</small><strong>{selectedMovement.sourceLocation?.name || 'Unavailable'}</strong><span>{selectedMovement.sourceLocation?.code || ''} · {quantityLabel(selectedMovement)} deducted</span></div><ArrowLeftRight size={19} /><div><small>Destination location</small><strong>{selectedMovement.destinationLocation?.name || 'Unavailable'}</strong><span>{selectedMovement.destinationLocation?.code || ''} · {quantityLabel(selectedMovement)} received</span></div></div></section> : <section className="movement-detail-section"><h3>Location</h3><p className="movement-detail-value">{selectedMovement.location?.name || 'Unavailable'}{selectedMovement.location?.code ? ` · ${selectedMovement.location.code}` : ''}</p></section>}
        {selectedMovement.type === 'adjustment' && <section className="movement-adjustment-reason"><h3>Adjustment reason</h3><p>{selectedMovement.reason?.trim() || 'Reason unavailable'}</p></section>}
        {selectedMovement.reference && <section className="movement-detail-section"><h3>Reference</h3><p className="movement-detail-value">{selectedMovement.reference}</p></section>}{selectedMovement.note && <section className="movement-detail-section"><h3>Note</h3><p className="movement-detail-value">{selectedMovement.note}</p></section>}
      </div><div className="movement-drawer-footer"><LockKeyhole size={14} /><span>This ledger entry is immutable.</span></div>
    </aside></div>}

    {open && <Modal title={reviewing ? 'Review stock movement' : 'Record stock movement'} onClose={closeForm}><form className="form-stack movement-form" onSubmit={submit}>
      {!reviewing ? <>
        <div className="movement-type-tabs" role="group" aria-label="Movement type">
          {['receipt', 'issue', 'transfer', ...(user.role === 'manager' ? ['adjustment'] : [])].map((type) => <button key={type} type="button" className={form.type === type ? 'active' : ''} onClick={() => { setForm({ ...form, type }); setReviewing(false); }}>{type}</button>)}
        </div>
        <div className="movement-form-section"><div><strong>Item and quantity</strong><small>Select the inventory item and transaction amount.</small></div>
          <div className="form-grid">
            <div className="wide lookup-field">
              <span className="lookup-label">Scan barcode or enter SKU</span>
              <div className="lookup-row">
                <input
                  ref={lookupInputRef}
                  type="text"
                  value={lookupCode}
                  disabled={lookingUp || saving}
                  onChange={(event) => { setLookupCode(event.target.value); if (lookupStatus) setLookupStatus(null); }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      lookupItem();
                    }
                  }}
                  placeholder="Scan barcode or type SKU, then press Enter"
                  aria-label="Scan barcode or enter SKU"
                />
                <button
                  type="button"
                  className="button secondary"
                  onClick={lookupItem}
                  disabled={lookingUp || saving || !lookupCode.trim()}
                >
                  <Search size={15} />
                  {lookingUp ? 'Finding…' : 'Find'}
                </button>
              </div>
              {lookupStatus && (
                <div className={`lookup-feedback ${lookupStatus.type}`} role="status">
                  {lookupStatus.message}
                </div>
              )}
            </div>
            <label className="wide">Inventory item<select required value={form.item} onChange={(event) => { setForm({ ...form, item: event.target.value }); setLookupStatus(null); }}><option value="">Select an item</option>{items.filter((item) => !item.isArchived).map((item) => <option key={item._id} value={item._id}>{item.sku}{item.barcode ? ` · ${item.barcode}` : ''} · {item.name}</option>)}</select></label>
            <label>Quantity<input ref={quantityInputRef} required min="0.001" step="any" type="number" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} /><small className="field-hint">Must be greater than zero</small></label>
            {form.type === 'adjustment' && <><label>Direction<select value={form.adjustmentDirection} onChange={(event) => setForm({ ...form, adjustmentDirection: event.target.value })}><option value="increase">Increase</option><option value="decrease">Decrease</option></select></label><label className="wide">Reason<input required maxLength="500" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} placeholder="Explain the inventory correction" /></label></>}
          </div>
        </div>
        <div className="movement-form-section"><div><strong>{form.type === 'transfer' ? 'Transfer locations' : 'Stock location'}</strong><small>{form.type === 'transfer' ? 'Choose a source and destination for this stock.' : 'Choose where this stock change will be recorded.'}</small></div>
          <div className="form-grid">
            {form.type === 'transfer' ? <><label>From location<select required value={form.sourceLocation} onChange={(event) => setForm({ ...form, sourceLocation: event.target.value })}><option value="">Select source</option>{locations.map((row) => <option key={row._id} value={row._id}>{row.name} · {row.code}</option>)}</select></label><label>To location<select required value={form.destinationLocation} onChange={(event) => setForm({ ...form, destinationLocation: event.target.value })}><option value="">Select destination</option>{locations.map((row) => <option key={row._id} value={row._id} disabled={row._id === form.sourceLocation}>{row.name} · {row.code}</option>)}</select>{invalidTransfer && <small className="field-error">Choose a different destination.</small>}</label></> : <label className="wide">Location<select required value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })}><option value="">Select location</option>{locations.map((row) => <option key={row._id} value={row._id}>{row.name} · {row.code}</option>)}</select></label>}
          </div>
        </div>
        {selectedItem && <div className={`movement-availability ${exceedsAvailable ? 'insufficient' : ''}`}><div><strong>Available stock</strong><span>{selectedItem.sku} · {selectedItem.name}</span></div><div className="availability-locations">{selectedItem.stockByLocation.filter((entry) => entry.quantity !== 0).map((entry) => <span key={entry.location?._id || entry.location}><small>{entry.location?.code || 'Location'}</small><b>{entry.quantity} {selectedItem.unit}</b></span>)}{selectedItem.stockByLocation.every((entry) => entry.quantity === 0) && <small>No stock currently recorded</small>}</div>{requiresAvailableStock && <p>{exceedsAvailable ? `Only ${available} ${selectedItem.unit} available at ${locationLabel(sourceId)}.` : `${number(available)} ${selectedItem.unit} available at ${locationLabel(sourceId)}.`}</p>}</div>}
        <div className="movement-form-section"><div><strong>Reference and notes</strong><small>Optional details for the ledger record.</small></div><div className="form-grid"><label>Reference<input maxLength="100" value={form.reference} onChange={(event) => setForm({ ...form, reference: event.target.value })} placeholder="e.g. PO-1048" /></label><label>Note<input maxLength="1000" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Additional context" /></label></div></div>
        <div className="modal-actions"><button type="button" className="button secondary" onClick={closeForm}>Cancel</button><button className="button primary" disabled={exceedsAvailable || invalidTransfer}>Review movement</button></div>
      </> : <>
        <div className="movement-review-card"><span className={`movement-type ${form.type}`}>{form.type}</span><h3>{form.type === 'transfer' ? 'Move stock between locations' : `${form.type[0].toUpperCase()}${form.type.slice(1)} stock`}</h3><p>Confirm the details below. Once recorded, this ledger entry cannot be edited.</p><dl>
          <div><dt>Item</dt><dd>{selectedItem?.name || '—'} <small>{selectedItem?.sku}</small></dd></div>
          <div><dt>Quantity</dt><dd>{form.type === 'issue' || (form.type === 'adjustment' && form.adjustmentDirection === 'decrease') ? '−' : '+'}{form.quantity} {selectedItem?.unit}</dd></div>
          <div><dt>Location</dt><dd>{form.type === 'transfer' ? `${locationLabel(form.sourceLocation)} → ${locationLabel(form.destinationLocation)}` : locationLabel(form.location)}</dd></div>
          {form.type === 'adjustment' && <div><dt>Reason</dt><dd>{form.reason}</dd></div>}
          {form.reference && <div><dt>Reference</dt><dd>{form.reference}</dd></div>}
        </dl></div>
        <div className="modal-actions"><button type="button" className="button secondary" onClick={() => setReviewing(false)}>Back to edit</button><button className="button primary" disabled={saving || exceedsAvailable}><Check size={15} />{saving ? 'Recording…' : 'Confirm and record'}</button></div>
      </>}
    </form></Modal>}
    <Toast toast={toast} onClose={clear} />
  </>;
}

function number(value) { return Number(value || 0).toLocaleString(); }
