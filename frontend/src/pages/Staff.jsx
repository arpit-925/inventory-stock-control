import { useEffect, useState } from 'react';
import { Plus, UserRound, Users } from 'lucide-react';
import { api, messageFrom } from '../api.js';
import { EmptyState, Modal, PageHeader, useToast, Toast } from '../components.jsx';

const blank = { name: '', email: '', password: '' };

export default function Staff() {
  const { toast, notify, clear } = useToast();
  const [staff, setStaff] = useState([]);
  const [locations, setLocations] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [assignment, setAssignment] = useState(null);
  const [selected, setSelected] = useState([]);
  const [savingAssignment, setSavingAssignment] = useState(false);
  const [assignmentError, setAssignmentError] = useState('');

  async function load() {
    try {
      const [a, b] = await Promise.all([api.get('/staff'), api.get('/locations')]);
      setStaff(a.data);
      setLocations(b.data);
    } catch (error) {
      notify(messageFrom(error), 'error');
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!assignment) return;
    function onKeyDown(event) {
      if (event.key === 'Escape' && !savingAssignment) {
        setAssignment(null);
        setAssignmentError('');
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [assignment, savingAssignment]);

  async function create(event) {
    event.preventDefault();
    try {
      await api.post('/staff', form);
      setForm(blank);
      setOpen(false);
      notify('Staff account created');
      load();
    } catch (error) {
      notify(messageFrom(error), 'error');
    }
  }

  function editAssignments(person) {
    setAssignment(person);
    setSelected((person.locations || []).filter(Boolean).map((location) => location._id));
    setAssignmentError('');
  }

  function closeAssignments() {
    if (savingAssignment) return;
    setAssignment(null);
    setAssignmentError('');
  }

  function toggleLocation(locationId) {
    if (savingAssignment) return;
    setAssignmentError('');
    setSelected((prev) =>
      prev.includes(locationId)
        ? prev.filter((id) => id !== locationId)
        : [...prev, locationId],
    );
  }

  const initialIds = (assignment?.locations || []).filter(Boolean).map((location) => location._id);
  const initialSet = new Set(initialIds);
  const selectedSet = new Set(selected);
  const hasChanges =
    Boolean(assignment) &&
    (initialSet.size !== selectedSet.size || [...selectedSet].some((id) => !initialSet.has(id)));

  const selectedCount = selected.length;
  const selectedLabel = `${selectedCount} ${selectedCount === 1 ? 'location' : 'locations'} selected`;

  async function saveAssignments(event) {
    event.preventDefault();
    if (!assignment || savingAssignment || !hasChanges) return;
    setSavingAssignment(true);
    setAssignmentError('');
    try {
      await api.patch(`/staff/${assignment._id}/locations`, { locationIds: selected });
      setAssignment(null);
      notify('Location assignments saved');
      await load();
    } catch (error) {
      const message = messageFrom(error);
      setAssignmentError(message);
      notify(message, 'error');
    } finally {
      setSavingAssignment(false);
    }
  }

  async function toggleActive(person) {
    try {
      await api.patch(`/staff/${person._id}/status`, { isActive: !person.isActive });
      notify(person.isActive ? 'Account deactivated' : 'Account activated');
      load();
    } catch (error) {
      notify(messageFrom(error), 'error');
    }
  }

  return (
    <>
      <PageHeader
        title="Staff management"
        description="Create warehouse accounts and assign the locations they can work in."
        action={
          <button className="button primary" onClick={() => setOpen(true)}>
            <Plus size={16} />
            Add staff member
          </button>
        }
      />
      <div className="staff-list">
        {staff.length ? (
          staff.map((person) => (
            <article className="staff-card" key={person._id}>
              <span className="avatar large">
                <UserRound size={19} />
              </span>
              <div className="staff-details">
                <strong>{person.name}</strong>
                <small>{person.email}</small>
                <div className="staff-locations">
                  {person.locations.length ? (
                    person.locations.filter(Boolean).map((location) => (
                      <span key={location._id}>{location.code}</span>
                    ))
                  ) : (
                    <span className="muted">No locations assigned</span>
                  )}
                </div>
              </div>
              <span className={`badge ${person.isActive ? 'success' : 'neutral'}`}>
                {person.isActive ? 'Active' : 'Inactive'}
              </span>
              <button className="button secondary small" onClick={() => editAssignments(person)}>
                Assignments
              </button>
              <button className="button text small" onClick={() => toggleActive(person)}>
                {person.isActive ? 'Deactivate' : 'Activate'}
              </button>
            </article>
          ))
        ) : (
          <div className="table-panel">
            <EmptyState
              title="No staff accounts"
              detail="Add staff and assign them to their locations."
            />
          </div>
        )}
      </div>
      <div className="staff-footnote">
        <Users size={15} /> Staff permissions are enforced by the API for each movement location.
      </div>
      {open && (
        <Modal title="Create staff account" onClose={() => setOpen(false)}>
          <form className="form-stack" onSubmit={create}>
            <label>
              Full name
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              Email
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>
            <label>
              Temporary password
              <input
                required
                type="password"
                minLength="12"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <small className="field-hint">At least 12 characters</small>
            </label>
            <div className="modal-actions">
              <button type="button" className="button secondary" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button className="button primary">Create account</button>
            </div>
          </form>
        </Modal>
      )}
      {assignment && (
        <Modal
          title={`Assign locations · ${assignment.name}`}
          subtitle="Select the locations this staff member is responsible for."
          onClose={closeAssignments}
          className="assignment-modal"
        >
          <form className="assignment-form" onSubmit={saveAssignments}>
            <div className="assignment-list">
              {locations.length ? (
                locations.map((location) => {
                  const isChecked = selected.includes(location._id);
                  return (
                    <label
                      key={location._id}
                      className={`assignment-option${isChecked ? ' is-selected' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={savingAssignment}
                        onChange={() => toggleLocation(location._id)}
                      />
                      <span className="assignment-option-info">
                        <strong>{location.name}</strong>
                        <small>{location.code}</small>
                      </span>
                    </label>
                  );
                })
              ) : (
                <div className="assignment-empty">
                  No locations available. Create a location first to assign staff.
                </div>
              )}
            </div>
            {assignmentError && (
              <div className="assignment-error" role="alert">
                {assignmentError}
              </div>
            )}
            <div className="assignment-modal-footer">
              <span className="assignment-count">{selectedLabel}</span>
              <div className="assignment-footer-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={closeAssignments}
                  disabled={savingAssignment}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="button primary"
                  disabled={savingAssignment || !hasChanges}
                >
                  {savingAssignment ? 'Saving...' : 'Save Assignments'}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}
      <Toast toast={toast} onClose={clear} />
    </>
  );
}
