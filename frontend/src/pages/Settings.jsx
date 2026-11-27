import { ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../auth.jsx';
import { PageHeader, Panel } from '../components.jsx';

export default function Settings() {
  const { user } = useAuth();
  return <><PageHeader title="Settings" description="Your account and access details for this inventory workspace." /><div className="settings-grid"><Panel title="Your account"><div className="account-summary"><span className="avatar large"><UserRound size={19} /></span><div><strong>{user.name}</strong><small>{user.email}</small></div></div><dl className="settings-list"><div><dt>Role</dt><dd>{user.role === 'manager' ? 'Inventory manager' : 'Warehouse staff'}</dd></div><div><dt>Access</dt><dd>{user.role === 'manager' ? 'All locations and management tools' : 'Assigned locations and stock workflows'}</dd></div></dl></Panel><Panel title="Security"><div className="security-note"><ShieldCheck size={18} /><span><strong>Protected account</strong><small>Access is verified by the server on every request. Contact a manager if your access needs to change.</small></span></div></Panel></div></>;
}
