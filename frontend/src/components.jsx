import { useState } from 'react';
import { X } from 'lucide-react';

export function PageHeader({ title, description, action }) {
  return <div className="page-header"><div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

export function Panel({ title, action, children, className = '' }) {
  return <section className={`panel ${className}`}><div className="panel-heading"><h2>{title}</h2>{action}</div>{children}</section>;
}

export function EmptyState({ title = 'Nothing here yet', detail = 'Records will appear here as your team works.' }) {
  return <div className="empty-state"><div className="empty-mark">—</div><strong>{title}</strong><span>{detail}</span></div>;
}

export function Modal({ title, subtitle, onClose, children, className = '' }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className={`modal ${className}`.trim()} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-heading">
        <div className="modal-heading-text">
          <h2>{title}</h2>
          {subtitle && <p className="modal-subtitle">{subtitle}</p>}
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      {children}
    </section>
  </div>;
}

export function Toast({ toast, onClose }) {
  if (!toast) return null;
  return <div className={`toast ${toast.type || ''}`} role="status">{toast.message}<button onClick={onClose} aria-label="Dismiss notification"><X size={16} /></button></div>;
}

export function useToast() {
  const [toast, setToast] = useState(null);
  function notify(message, type = 'success') {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 4000);
  }
  return { toast, notify, clear: () => setToast(null) };
}
