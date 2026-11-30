import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Box,
  Check,
  CheckCircle2,
  ChevronRight,
  FolderPlus,
  LayoutDashboard,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api, messageFrom } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function Onboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Loaded existing data (if any)
  const [existingLocations, setExistingLocations] = useState([]);
  const [existingCategories, setExistingCategories] = useState([]);

  // Step 2: Location Form
  const [locationForm, setLocationForm] = useState({
    name: 'Central Warehouse',
    code: 'CENTRAL',
    address: 'Building A, Industrial District',
    description: 'Main distribution and inventory hub',
  });
  const [savedLocation, setSavedLocation] = useState(null);

  // Step 3: Categories
  const [categoriesList, setCategoriesList] = useState([]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Step 4: Initial Item & Opening Stock Form
  const [itemForm, setItemForm] = useState({
    sku: 'STK-001',
    name: 'Industrial Shipping Carton',
    description: 'Heavy duty corrugated packaging box',
    unit: 'box',
    category: '',
    reorderLevel: 10,
    openingStockQty: 50,
    openingStockLocation: '',
  });
  const [savedItem, setSavedItem] = useState(null);

  // Load existing locations and categories on mount
  useEffect(() => {
    Promise.all([
      api.get('/locations').catch(() => ({ data: [] })),
      api.get('/categories').catch(() => ({ data: [] })),
    ]).then(([locRes, catRes]) => {
      setExistingLocations(locRes.data || []);
      setExistingCategories(catRes.data || []);
      if (locRes.data?.length > 0) {
        setSavedLocation(locRes.data[0]);
        setItemForm((f) => ({ ...f, openingStockLocation: locRes.data[0]._id }));
      }
      if (catRes.data?.length > 0) {
        setCategoriesList(catRes.data);
        setItemForm((f) => ({ ...f, category: catRes.data[0]._id }));
      }
    });
  }, []);

  // Update item form defaults when location or categories change
  useEffect(() => {
    if (savedLocation?._id && !itemForm.openingStockLocation) {
      setItemForm((f) => ({ ...f, openingStockLocation: savedLocation._id }));
    }
    if (categoriesList.length > 0 && !itemForm.category) {
      setItemForm((f) => ({ ...f, category: categoriesList[0]._id }));
    }
  }, [savedLocation, categoriesList]);

  // Step 2 Handler: Save Location
  async function handleSaveLocation(e) {
    if (e) e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/locations', locationForm);
      setSavedLocation(data);
      setExistingLocations((prev) => [...prev, data]);
      setStep(3);
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setBusy(false);
    }
  }

  // Step 3 Handler: Quick add category
  async function handleAddCategory(name, desc = '') {
    if (!name.trim()) return;
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/categories', { name: name.trim(), description: desc });
      setCategoriesList((prev) => [...prev, data]);
      setNewCatName('');
      setNewCatDesc('');
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setBusy(false);
    }
  }

  // Step 4 Handler: Save Item and Ledger Opening Stock Receipt
  async function handleSaveItem(e) {
    if (e) e.preventDefault();
    setError('');
    setBusy(true);
    try {
      // 1. Create the item record
      const catId = itemForm.category || categoriesList[0]?._id || existingCategories[0]?._id;
      if (!catId) {
        throw new Error('Please select or create an item category first.');
      }

      const { data: item } = await api.post('/items', {
        sku: itemForm.sku.trim().toUpperCase(),
        name: itemForm.name.trim(),
        description: itemForm.description.trim(),
        unit: itemForm.unit.trim().toLowerCase(),
        category: catId,
        reorderLevel: Number(itemForm.reorderLevel) || 0,
      });
      setSavedItem(item);

      // 2. If opening stock specified, record receipt movement through the immutable ledger
      const qty = Number(itemForm.openingStockQty);
      const locId = itemForm.openingStockLocation || savedLocation?._id || existingLocations[0]?._id;
      if (qty > 0 && locId) {
        await api.post('/movements', {
          type: 'receipt',
          item: item._id,
          location: locId,
          quantity: qty,
          reference: 'INITIAL-OPENING-STOCK',
        });
      }

      setStep(5);
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setBusy(false);
    }
  }

  const stepsMetadata = [
    { num: 1, label: 'Welcome' },
    { num: 2, label: 'Location' },
    { num: 3, label: 'Categories' },
    { num: 4, label: 'Initial Stock' },
    { num: 5, label: 'Complete' },
  ];

  return (
    <div className="onboarding-page">
      {/* Top Header */}
      <header className="onboarding-topbar">
        <div className="brand-lockup">
          <span className="brand-icon">
            <Box size={18} strokeWidth={2.2} />
          </span>
          <span>stockroom</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '12px', color: '#64748B' }}>
            Manager: <strong>{user?.name || 'Administrator'}</strong>
          </span>
          <button
            className="button secondary small"
            onClick={() => navigate('/app/dashboard')}
          >
            Skip to Dashboard
          </button>
        </div>
      </header>

      <div className="onboarding-container">
        {/* Progress Tracker */}
        <div className="onboarding-progress-bar">
          <div className="progress-track">
            <div
              className="progress-track-fill"
              style={{ width: `${((step - 1) / 4) * 100}%` }}
            />
          </div>

          {stepsMetadata.map((s) => (
            <div
              key={s.num}
              className={`step-bubble ${step === s.num ? 'active' : ''} ${step > s.num ? 'completed' : ''}`}
            >
              <div className="step-circle">
                {step > s.num ? <Check size={14} /> : s.num}
              </div>
              <span className="step-label">{s.label}</span>
            </div>
          ))}
        </div>

        {/* Step Cards */}
        <div className="onboarding-card">
          {error && (
            <div className="inline-error" style={{ marginBottom: '20px' }}>
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: WELCOME */}
          {step === 1 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2563EB', marginBottom: '8px' }}>
                <Sparkles size={18} />
                <span className="eyebrow" style={{ margin: 0 }}>WORKSPACE INITIALIZATION</span>
              </div>
              <h1 style={{ margin: '0 0 12px', fontSize: '26px', fontWeight: 800, color: '#0F172A' }}>
                Welcome to Stockroom, {user?.name || 'Manager'}!
              </h1>
              <p style={{ color: '#64748B', fontSize: '14px', lineHeight: 1.6, margin: '0 0 24px' }}>
                Your manager account has initialized this workspace. Let's configure your core operational foundation in 3 quick steps:
              </p>

              <div style={{ display: 'grid', gap: '14px', marginBottom: '32px' }}>
                <div style={{ display: 'flex', gap: '14px', padding: '14px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
                  <div style={{ width: '36px', height: '36px', background: '#EFF6FF', color: '#2563EB', borderRadius: '8px', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <MapPin size={18} />
                  </div>
                  <div>
                    <strong style={{ fontSize: '13px', color: '#0F172A' }}>1. Add First Inventory Location</strong>
                    <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#64748B' }}>
                      Establish your primary warehouse or stockroom facility with an identifier code.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '14px', padding: '14px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
                  <div style={{ width: '36px', height: '36px', background: '#EFF6FF', color: '#2563EB', borderRadius: '8px', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <FolderPlus size={18} />
                  </div>
                  <div>
                    <strong style={{ fontSize: '13px', color: '#0F172A' }}>2. Create Inventory Categories</strong>
                    <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#64748B' }}>
                      Organize your catalog by departments or types (e.g. Hardware, Packaging, Electrical).
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '14px', padding: '14px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
                  <div style={{ width: '36px', height: '36px', background: '#EFF6FF', color: '#2563EB', borderRadius: '8px', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <Activity size={18} />
                  </div>
                  <div>
                    <strong style={{ fontSize: '13px', color: '#0F172A' }}>3. Add Initial Items & Opening Stock</strong>
                    <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#64748B' }}>
                      Ingest your first SKU and record initial quantities directly through the immutable ledger.
                    </p>
                  </div>
                </div>
              </div>

              <div className="onboarding-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => navigate('/app/dashboard')}
                >
                  Skip setup & open dashboard
                </button>
                <button
                  type="button"
                  className="button primary"
                  onClick={() => setStep(2)}
                >
                  <span>Start Guided Setup</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: ADD LOCATION */}
          {step === 2 && (
            <div>
              <span className="eyebrow">STEP 2 OF 5</span>
              <h2 style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: 800 }}>Add First Inventory Location</h2>
              <p style={{ color: '#64748B', fontSize: '13px', margin: '0 0 20px', lineHeight: 1.5 }}>
                Stock in Stockroom is tracked by physical facility. Name your primary storage site and assign a short code.
              </p>

              <form onSubmit={handleSaveLocation} className="form-stack">
                <div className="form-grid">
                  <label>
                    Location name
                    <input
                      type="text"
                      required
                      value={locationForm.name}
                      onChange={(e) => setLocationForm({ ...locationForm, name: e.target.value })}
                      placeholder="e.g. Central Warehouse"
                    />
                  </label>
                  <label>
                    Location code (unique short code)
                    <input
                      type="text"
                      required
                      maxLength={24}
                      value={locationForm.code}
                      onChange={(e) => setLocationForm({ ...locationForm, code: e.target.value.toUpperCase() })}
                      placeholder="e.g. CENTRAL"
                    />
                  </label>
                </div>

                <label>
                  Address (optional)
                  <input
                    type="text"
                    value={locationForm.address}
                    onChange={(e) => setLocationForm({ ...locationForm, address: e.target.value })}
                    placeholder="e.g. 100 Industrial Parkway, Dock 4"
                  />
                </label>

                <label>
                  Description (optional)
                  <textarea
                    value={locationForm.description}
                    onChange={(e) => setLocationForm({ ...locationForm, description: e.target.value })}
                    placeholder="e.g. Main receiving and distribution center for all regional operations"
                  />
                </label>

                <div className="onboarding-actions">
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => setStep(3)}
                  >
                    Skip this step
                  </button>
                  <button
                    type="submit"
                    className="button primary"
                    disabled={busy}
                  >
                    {busy ? 'Saving location…' : 'Save & Continue'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 3: CREATE CATEGORIES */}
          {step === 3 && (
            <div>
              <span className="eyebrow">STEP 3 OF 5</span>
              <h2 style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: 800 }}>Create Inventory Categories</h2>
              <p style={{ color: '#64748B', fontSize: '13px', margin: '0 0 20px', lineHeight: 1.5 }}>
                Categories help group items for reporting and filtering. Click any suggested category or type custom ones below.
              </p>

              {/* Quick suggestions */}
              <div style={{ marginBottom: '20px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748B', display: 'block', marginBottom: '8px' }}>
                  Quick add recommended categories:
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {['Hardware', 'Electrical', 'Packaging', 'Safety Gear', 'Plumbing', 'Office Supplies'].map((cat) => {
                    const exists = categoriesList.some((c) => c.name.toLowerCase() === cat.toLowerCase());
                    return (
                      <button
                        key={cat}
                        type="button"
                        disabled={exists || busy}
                        className={`button ${exists ? 'secondary' : 'secondary'} small`}
                        onClick={() => handleAddCategory(cat, `${cat} category`)}
                        style={{ opacity: exists ? 0.6 : 1 }}
                      >
                        {exists ? <Check size={12} color="#16A34A" /> : <Plus size={12} />}
                        <span>{cat}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Category Form */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                <input
                  type="text"
                  placeholder="New category name"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  style={{ flex: 1, height: '36px', padding: '0 10px', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '12px' }}
                />
                <button
                  type="button"
                  className="button primary"
                  disabled={!newCatName.trim() || busy}
                  onClick={() => handleAddCategory(newCatName, newCatDesc)}
                >
                  <Plus size={14} /> Add
                </button>
              </div>

              {/* Current Categories List */}
              <div style={{ border: '1px solid #E2E8F0', borderRadius: '8px', padding: '12px', background: '#F8FAFC', marginBottom: '24px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '8px' }}>
                  Current Categories ({categoriesList.length}):
                </span>
                {categoriesList.length === 0 ? (
                  <span style={{ fontSize: '12px', color: '#94A3B8' }}>No categories created yet. Click a suggestion above or enter one.</span>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {categoriesList.map((c) => (
                      <span key={c._id || c.name} className="badge neutral" style={{ padding: '4px 10px', fontSize: '11px' }}>
                        {c.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="onboarding-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setStep(4)}
                >
                  Skip this step
                </button>
                <button
                  type="button"
                  className="button primary"
                  onClick={() => setStep(4)}
                >
                  <span>Continue to Initial Items</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: INITIAL INVENTORY ITEMS */}
          {step === 4 && (
            <div>
              <span className="eyebrow">STEP 4 OF 5</span>
              <h2 style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: 800 }}>Add Initial Inventory Item</h2>
              <p style={{ color: '#64748B', fontSize: '13px', margin: '0 0 20px', lineHeight: 1.5 }}>
                Add your first catalog item. Initial opening quantities are recorded strictly as verified receipt movements in the immutable ledger.
              </p>

              <form onSubmit={handleSaveItem} className="form-stack">
                <div className="form-grid">
                  <label>
                    SKU (Unique Identifier)
                    <input
                      type="text"
                      required
                      value={itemForm.sku}
                      onChange={(e) => setItemForm({ ...itemForm, sku: e.target.value.toUpperCase() })}
                      placeholder="e.g. STK-001"
                    />
                  </label>
                  <label>
                    Item Name
                    <input
                      type="text"
                      required
                      value={itemForm.name}
                      onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                      placeholder="e.g. Safety Gloves XL"
                    />
                  </label>
                </div>

                <div className="form-grid">
                  <label>
                    Category
                    <select
                      value={itemForm.category}
                      onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                      required
                    >
                      <option value="" disabled>Select category…</option>
                      {categoriesList.map((cat) => (
                        <option key={cat._id} value={cat._id}>{cat.name}</option>
                      ))}
                      {existingCategories.map((cat) => (
                        <option key={cat._id} value={cat._id}>{cat.name}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Unit of Measurement
                    <input
                      type="text"
                      required
                      value={itemForm.unit}
                      onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}
                      placeholder="e.g. each, box, roll, meter"
                    />
                  </label>
                </div>

                <label>
                  Reorder Alert Threshold
                  <input
                    type="number"
                    min="0"
                    required
                    value={itemForm.reorderLevel}
                    onChange={(e) => setItemForm({ ...itemForm, reorderLevel: Number(e.target.value) })}
                    placeholder="Alert when stock falls to or below this level"
                  />
                </label>

                {/* Ledger Opening Stock Section */}
                <div style={{ marginTop: '8px', padding: '16px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0F766E', marginBottom: '8px' }}>
                    <Activity size={16} />
                    <strong style={{ fontSize: '12px' }}>Ledger Opening Stock Receipt (Optional)</strong>
                  </div>
                  <p style={{ margin: '0 0 12px', fontSize: '11px', color: '#64748B' }}>
                    Opening stock will be committed as an immutable receipt event assigned to the selected location.
                  </p>
                  <div className="form-grid">
                    <label>
                      Opening Quantity
                      <input
                        type="number"
                        min="0"
                        value={itemForm.openingStockQty}
                        onChange={(e) => setItemForm({ ...itemForm, openingStockQty: Number(e.target.value) })}
                        placeholder="e.g. 50"
                      />
                    </label>
                    <label>
                      Receiving Location
                      <select
                        value={itemForm.openingStockLocation}
                        onChange={(e) => setItemForm({ ...itemForm, openingStockLocation: e.target.value })}
                      >
                        <option value="" disabled>Select destination location…</option>
                        {savedLocation && (
                          <option value={savedLocation._id}>{savedLocation.name} ({savedLocation.code})</option>
                        )}
                        {existingLocations.map((loc) => (
                          <option key={loc._id} value={loc._id}>{loc.name} ({loc.code})</option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                <div className="onboarding-actions">
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => setStep(5)}
                  >
                    Skip item creation
                  </button>
                  <button
                    type="submit"
                    className="button primary"
                    disabled={busy}
                  >
                    {busy ? 'Recording item & ledger entry…' : 'Save Item & Finish'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 5: SETUP COMPLETE */}
          {step === 5 && (
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <div style={{ width: '56px', height: '56px', background: '#DCFCE7', color: '#16A34A', borderRadius: '50%', display: 'grid', placeItems: 'center', margin: '0 auto 20px' }}>
                <CheckCircle2 size={32} />
              </div>

              <span className="eyebrow" style={{ color: '#16A34A' }}>READY FOR OPERATION</span>
              <h1 style={{ margin: '0 0 12px', fontSize: '26px', fontWeight: 800 }}>Workspace Setup Complete</h1>
              <p style={{ color: '#64748B', fontSize: '14px', maxWidth: '520px', margin: '0 auto 28px', lineHeight: 1.6 }}>
                Your Stockroom instance is initialized with full transactional ledger tracking, location monitoring, and role-based security.
              </p>

              <div style={{ maxWidth: '440px', margin: '0 auto 32px', textAlign: 'left', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '16px', display: 'grid', gap: '10px', fontSize: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>Primary Manager:</span>
                  <strong style={{ color: '#0F172A' }}>{user?.name} ({user?.email})</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>Primary Location:</span>
                  <strong style={{ color: '#0F172A' }}>{savedLocation?.name || existingLocations[0]?.name || 'Configured'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>Categories:</span>
                  <strong style={{ color: '#0F172A' }}>{categoriesList.length || existingCategories.length || 'Configured'} types</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>Ledger Security:</span>
                  <strong style={{ color: '#16A34A' }}>Active & Enforced</strong>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '14px' }}>
                <button
                  type="button"
                  className="button primary btn-lg"
                  onClick={() => navigate('/app/dashboard', { replace: true })}
                >
                  <LayoutDashboard size={18} />
                  <span>Open Workspace Dashboard</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
