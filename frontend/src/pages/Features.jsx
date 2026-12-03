import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Boxes,
  Database,
  FileSpreadsheet,
  History,
  Layers,
  Lock,
  MapPin,
  Package,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import PublicNav from '../components/PublicNav.jsx';
import PublicFooter from '../components/PublicFooter.jsx';

const detailedFeatures = [
  {
    id: 'catalog',
    number: '01',
    title: 'Centralized Inventory Management',
    icon: Package,
    summary: 'Single source of truth for all products across your enterprise.',
    description: 'Manage master items with unique SKUs, detailed descriptions, custom units of measurement (boxes, each, kg, meters), and category assignments. Stock balances are never stored as mutable numbers; they are dynamically aggregated from ledger movements to prevent balance corruption.',
    points: [
      'Zero mutable quantity columns: on-hand amounts derive directly from the movement ledger.',
      'Configurable reorder triggers per item for proactive replenishment.',
      'Soft archive and restore lifecycle preserving full audit history.',
      'Instant search by SKU and title with pagination and sorting.',
    ],
  },
  {
    id: 'locations',
    number: '02',
    title: 'Multi-Location Stock Tracking',
    icon: MapPin,
    summary: 'Granular visibility across physical warehouses, branches, and field sites.',
    description: 'Establish unlimited distinct locations with short codes (e.g. CENTRAL, NORTH, SOUTH), addresses, and operational descriptions. Filter stock catalogs and dashboards on demand to inspect stock positions per facility.',
    points: [
      'Location-aware stock breakdowns on every inventory item detail page.',
      'Active/inactive facility lifecycle states to safely decommission sites.',
      'Staff location scoping preventing cross-facility contamination.',
    ],
  },
  {
    id: 'movements',
    number: '03',
    title: 'Stock Receipts and Issues',
    icon: Activity,
    summary: 'Verified inventory intake and controlled outbound fulfillment.',
    description: 'Every physical change to your inventory is memorialized as an immutable ledger event. Receipts add units with supplier references; issues deduct stock with department or customer references while strictly rejecting insufficient stock.',
    points: [
      'Two-step review interface showing real-time location availability before submission.',
      'Stock sufficiency is checked against the ledger inside MongoDB transactions.',
      'Immutable audit logging attaching the recording user, timestamp, and reference note.',
    ],
  },
  {
    id: 'transfers',
    number: '04',
    title: 'Atomic Stock Transfers',
    icon: Truck,
    summary: 'Inter-facility movements backed by two-phase transactional guarantees.',
    description: 'Moving items between warehouses is guaranteed by single MongoDB transactions. Units deduct from the source facility and credit to the destination simultaneously. If any validation fails, the entire transfer aborts without lost items.',
    points: [
      'Single transaction guarantees source debit and destination credit are atomic.',
      'Strict authorization requiring operators to hold active assignments at both facilities.',
      'Instant update of location-specific stock breakdowns.',
    ],
  },
  {
    id: 'alerts',
    number: '05',
    title: 'Low-Stock Alerts and Reorder Protection',
    icon: ShieldAlert,
    summary: 'Continuous threshold monitoring to eliminate stockouts.',
    description: 'Stockroom compares computed on-hand inventory against each item’s defined reorder trigger. Items falling to or below reorder limits trigger alert badges in the navigation and dedicated alert queue.',
    points: [
      'Dismissible alerts allowing operators to acknowledge pending purchase orders.',
      'Automatic re-arming: when replenished above reorder levels, the alert state resets.',
      'Real-time badge counter in topbar and sidebar navigation.',
    ],
  },
  {
    id: 'analytics',
    number: '06',
    title: 'Inventory Reports and Analytics',
    icon: TrendingUp,
    summary: 'Executive dashboards delivering operational clarity and trends.',
    description: 'Gain instant insight with responsive Recharts visualizations. Inspect 4, 8, or 12-week receipt vs. issue turnover trends, category volume distributions, and relative capacity utilisation across your facilities.',
    points: [
      'Custom timeframe selection: 4-week, 8-week, and 12-week turnover windows.',
      'Category stock donut charts detailing distribution mix across categories.',
      'Facility capacity bar charts showing distribution balance.',
    ],
  },
  {
    id: 'staff',
    number: '07',
    title: 'Staff and Role Management',
    icon: Users,
    summary: 'Role-based access control with granular facility scoping.',
    description: 'Security is enforced at the API layer. Managers maintain global oversight, catalog definitions, and staff assignments. Warehouse staff are restricted exclusively to their assigned locations, preventing cross-location data leakage.',
    points: [
      'Server-side JWT validation with 32+ character signing secrets.',
      'Manager-only barriers on catalog mutation, category deletion, and staff provisioning.',
      'Staff location assignments verified on every movement and transfer request.',
    ],
  },
  {
    id: 'import-export',
    number: '08',
    title: 'CSV Import and Export',
    icon: FileSpreadsheet,
    summary: 'Rapid data migration and spreadsheet interoperability.',
    description: 'Seamlessly upload item catalogs using CSV files or direct paste text up to 5 MB. Stockroom performs row-by-row validation, committing valid entries and returning actionable error feedback for invalid rows.',
    points: [
      'Row-by-row validation error reports identifying line number and exact failure cause.',
      'One-click stock export generating real-time CSV of item on-hand counts per location.',
      'Spreadsheet formula injection protection sanitizing CSV exports.',
    ],
  },
  {
    id: 'history',
    number: '09',
    title: 'Item Movement History & Timeline',
    icon: History,
    summary: 'Permanent forensic audit trail and team operational notes.',
    description: 'Every item maintains a complete chronological timeline combining ledger movements with operational field changes, archiving events, and timestamped staff notes.',
    points: [
      'Permanent append-only timeline: historical events cannot be modified or deleted.',
      'Operational notes allowing receiving staff to log condition checks and comments.',
      'Audit log detailing every field update (name, SKU, reorder level, category).',
    ],
  },
];

export default function Features() {
  return (
    <div className="public-site">
      <PublicNav />

      <div className="page-container">
        <div className="page-hero">
          <div className="hero-badge">
            <Boxes size={14} />
            <span>Complete Platform Capabilities</span>
          </div>
          <h1>Implemented Stockroom Features</h1>
          <p>
            A comprehensive look at all 9 operational modules built into Stockroom. Every capability described below is verified, tested, and actively functioning in the platform.
          </p>
        </div>

        <div className="features-detailed-list">
          {detailedFeatures.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.id} id={feat.id} className="feature-detail-card">
                <div className="feature-detail-icon">
                  <Icon size={26} />
                </div>
                <div className="feature-detail-content">
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#2563EB', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    Feature {feat.number}
                  </span>
                  <h3>{feat.title}</h3>
                  <p><strong>{feat.summary}</strong></p>
                  <p>{feat.description}</p>
                  <ul className="feature-detail-points">
                    {feat.points.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
                <div className="feature-detail-badge">
                  Fully Verified
                </div>
              </div>
            );
          })}
        </div>

        {/* CTA banner */}
        <div className="public-cta-box" style={{ marginTop: '64px' }}>
          <h2>Experience Stockroom Today</h2>
          <p>Initialize your workspace or sign in to start tracking inventory across your locations.</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px' }}>
            <Link to="/signup" className="btn-primary btn-lg">
              <span>Get Started</span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/login" className="btn-secondary btn-lg">
              <span>Sign In</span>
            </Link>
          </div>
        </div>
      </div>

      <PublicFooter />
    </div>
  );
}
