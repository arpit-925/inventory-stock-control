import { useCallback, useEffect, useState } from 'react';
import { Archive, ArchiveRestore, ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, messageFrom } from '../api.js';
import { useAuth } from '../auth.jsx';
import { EmptyState, Modal, PageHeader, useToast, Toast } from '../components.jsx';

const initialItem = { sku: '', barcode: '', name: '', description: '', unit: 'each', category: '', reorderLevel: 0 };

export default function Inventory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast, notify, clear } = useToast();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState(() => ({
    q: searchParams.get('q') || '',
    category: '',
    location: '',
    lowStock: false,
    archived: 'false',
    sort: 'name',
    direction: 'asc',
  }));
  const [form, setForm] = useState(initialItem);
  const [modal, setModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) {
      setFilters((prev) => (prev.q === q ? prev : { ...prev, q }));
    }
  }, [searchParams]);
  const load = useCallback(async (page = 1) => {
    setLoading(true); setError('');
    try {
      const params = { page, limit: 15, archived: filters.archived, q: filters.q || undefined, category: filters.category || undefined, location: filters.location || undefined, lowStock: filters.lowStock || undefined, sort: filters.sort, direction: filters.direction };
      const [{ data: result }, { data: cats }, { data: locs }] = await Promise.all([api.get('/items', { params }), api.get('/categories'), api.get('/locations')]);
      setItems(result.data); setPagination(result.pagination); setCategories(cats); setLocations(locs);
    } catch (problem) { setError(messageFrom(problem)); }
    finally { setLoading(false); }
  }, [filters]);
  useEffect(() => { const timer = setTimeout(() => load(1), 250); return () => clearTimeout(timer); }, [load]);
  async function create(event) {
    event.preventDefault();
    if (creating) return;
    setCreating(true);
    setCreateError('');
    try { await api.post('/items', { ...form, barcode: form.barcode.trim() || undefined, reorderLevel: Number(form.reorderLevel) }); setModal(false); setForm(initialItem); notify('Item added to inventory'); await load(1); }
    catch (problem) { setCreateError(messageFrom(problem)); }
    finally { setCreating(false); }
  }
  async function archive(item, restore = false) {
    if (!window.confirm(`${restore ? 'Restore' : 'Archive'} ${item.name}?`)) return;
    try { await api.post(`/items/${item._id}/${restore ? 'restore' : 'archive'}`); notify(restore ? 'Item restored' : 'Item archived'); load(pagination.page); }
    catch (problem) { notify(messageFrom(problem), 'error'); }
  }
  return <>
    <PageHeader title="Inventory" description="Find products, check stock, and keep item details up to date." action={user.role === 'manager' && <button className="button primary" onClick={() => { setCreateError(''); setModal(true); }}><Plus size={16} />Add item</button>} />
    <div className="toolbar inventory-toolbar"><label className="search-box"><Search size={17} /><input aria-label="Search SKU, barcode, or name" placeholder="Search SKU, barcode, or item name" value={filters.q} onChange={(event) => setFilters({ ...filters, q: event.target.value })} /></label>
      <select aria-label="Category filter" value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })}><option value="">All categories</option>{categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select>
      <select aria-label="Location filter" value={filters.location} onChange={(event) => setFilters({ ...filters, location: event.target.value })}><option value="">All locations</option>{locations.map((location) => <option key={location._id} value={location._id}>{location.name}</option>)}</select>
      <label className="check-filter"><input type="checkbox" checked={filters.lowStock} onChange={(event) => setFilters({ ...filters, lowStock: event.target.checked })} />Low stock</label>
      <select aria-label="Sort inventory" value={filters.sort} onChange={(event) => setFilters({ ...filters, sort: event.target.value })}><option value="name">Sort: name</option><option value="onHand">Sort: on hand</option><option value="reorderLevel">Sort: reorder level</option></select>
      <select aria-label="Sort direction" value={filters.direction} onChange={(event) => setFilters({ ...filters, direction: event.target.value })}><option value="asc">Ascending</option><option value="desc">Descending</option></select>
      {user.role === 'manager' && <select value={filters.archived} onChange={(event) => setFilters({ ...filters, archived: event.target.value })} aria-label="Archive status"><option value="false">Active items</option><option value="true">Archived items</option><option value="all">All items</option></select>}
    </div>
    {error && <div className="banner error">{error}</div>}
    <section className="table-panel inventory-table-panel"><div className="table-meta"><span><strong>{pagination.total.toLocaleString()}</strong> items</span><span>Stock is calculated from the movement ledger</span></div>
      {loading ? <div className="table-loading">Loading inventory…</div> : items.length === 0 ? <EmptyState title="No matching items" detail="Try changing your search or filters." /> : <div className="table-scroll"><table><thead><tr><th>SKU / ITEM</th><th>CATEGORY</th><th>{user.role === 'staff' ? 'ASSIGNED STOCK' : 'ON HAND'}</th><th>REORDER AT</th><th>LOCATION STOCK</th><th>STATUS</th><th /></tr></thead><tbody>{items.map((item) => { const isLowStock = item.isLowStock ?? (item.onHand <= item.reorderLevel); return <tr key={item._id} onClick={() => navigate(`/app/inventory/${item._id}`)} className="clickable-row"><td><strong className="item-name">{item.name}</strong><small className="table-sub">{item.sku}{item.barcode ? ` · ${item.barcode}` : ''} · {item.unit}</small></td><td>{item.category?.name || '—'}</td><td><strong>{item.onHand}</strong></td><td>{item.reorderLevel}</td><td><div className="stock-locations">{item.stockByLocation.filter((entry) => entry.quantity !== 0).slice(0, 2).map((entry) => <span key={entry.location?._id || entry.location}>{entry.location?.code || 'LOC'} {entry.quantity}</span>)}{item.stockByLocation.filter((entry) => entry.quantity !== 0).length === 0 && <span className="muted">No stock</span>}</div></td><td><span className={`badge ${isLowStock ? 'warning' : 'success'}`}>{isLowStock ? 'Low stock' : 'In stock'}</span></td><td>{user.role === 'manager' && <button className="icon-button row-action" aria-label={item.isArchived ? 'Restore item' : 'Archive item'} onClick={(event) => { event.stopPropagation(); archive(item, item.isArchived); }}>{item.isArchived ? <ArchiveRestore size={16} /> : <Archive size={16} />}</button>}</td></tr>; })}</tbody></table></div>}
      <div className="pagination"><span>Page {pagination.page} of {Math.max(1, pagination.pages)}</span><div><button className="button secondary small" disabled={pagination.page <= 1} onClick={() => load(pagination.page - 1)}><ChevronLeft size={15} />Previous</button><button className="button secondary small" disabled={pagination.page >= pagination.pages} onClick={() => load(pagination.page + 1)}>Next<ChevronRight size={15} /></button></div></div>
    </section>
    {modal && <Modal title="Add inventory item" onClose={() => { if (!creating) setModal(false); }}><form className="form-stack" onSubmit={create}><div className="form-grid"><label>SKU<input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></label><label>Barcode<input maxLength={128} placeholder="Optional (UPC / EAN / Code128)" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} /></label><label>Item name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label>Unit<input required value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></label><label>Category<select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="">Select category</option>{categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select></label><label>Reorder level<input type="number" min="0" required value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })} /></label><label className="wide">Description<textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label></div>{createError && <div className="banner error" role="alert">{createError}</div>}<div className="modal-actions"><button type="button" className="button secondary" disabled={creating} onClick={() => setModal(false)}>Cancel</button><button className="button primary" disabled={creating}>{creating ? 'Creating…' : 'Create item'}</button></div></form></Modal>}
    <Toast toast={toast} onClose={clear} />
  </>;
}
