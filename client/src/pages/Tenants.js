import { useState, useEffect } from 'react';
import API from '../api/axios';

const EMPTY_FORM = {
  property_id: '', first_name: '', last_name: '',
  email: '', phone: '', lease_start: '', lease_end: '', notes: ''
};

export default function Tenants() {
  const [tenants, setTenants] = useState([]);
  const [properties, setProperties] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showMoveInModal, setShowMoveInModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showActionModal, setShowActionModal] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [actionType, setActionType] = useState('');
  const [actionDate, setActionDate] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTenants();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter]);

  useEffect(() => {
    fetchProperties();
  }, []);

  async function fetchTenants() {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await API.get('/tenants', { params });
      setTenants(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchProperties() {
    try {
      const res = await API.get('/properties');
      setProperties(res.data);
    } catch (err) {
      console.error(err);
    }
  }

  // ── Move In ──────────────────────────────────────────
  function openMoveInModal() {
    setForm(EMPTY_FORM);
    setShowMoveInModal(true);
  }

  async function handleMoveIn(e) {
    e.preventDefault();
    try {
      await API.post('/tenants/move-in', form);
      setShowMoveInModal(false);
      setForm(EMPTY_FORM);
      fetchTenants();
      fetchProperties();
    } catch (err) {
      console.error(err);
    }
  }

  // ── Edit ─────────────────────────────────────────────
  function openEditModal(tenant) {
    setSelectedTenant(tenant);
    setForm({
      first_name: tenant.first_name || '',
      last_name: tenant.last_name || '',
      email: tenant.email || '',
      phone: tenant.phone || '',
      lease_start: tenant.lease_start?.slice(0, 10) || '',
      lease_end: tenant.lease_end?.slice(0, 10) || '',
      notes: tenant.notes || ''
    });
    setShowEditModal(true);
  }

  async function handleEdit(e) {
    e.preventDefault();
    try {
      await API.put(`/tenants/${selectedTenant.id}`, form);
      setShowEditModal(false);
      fetchTenants();
    } catch (err) {
      console.error(err);
    }
  }

  // ── Status Actions ────────────────────────────────────
  function openActionModal(tenant, type) {
    setSelectedTenant(tenant);
    setActionType(type);
    setActionDate('');
    setShowActionModal(true);
  }

  async function handleAction() {
    try {
      if (actionType === 'notice') {
        await API.patch(`/tenants/${selectedTenant.id}/notice`, {
          move_out_date: actionDate
        });
      } else if (actionType === 'evict') {
        await API.patch(`/tenants/${selectedTenant.id}/evict`);
      } else if (actionType === 'moveout') {
        await API.patch(`/tenants/${selectedTenant.id}/move-out`, {
          move_out_date: actionDate
        });
      }
      setShowActionModal(false);
      fetchTenants();
      fetchProperties();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Permanently delete this tenant record?')) return;
    try {
      await API.delete(`/tenants/${id}`);
      fetchTenants();
    } catch (err) {
      console.error(err);
    }
  }

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  // ── Action modal copy ─────────────────────────────────
  const actionConfig = {
    notice: {
      title: 'Give Notice',
      description: 'Set the tenant\'s status to "Notice" and record their move-out date.',
      needsDate: true,
      dateLabel: 'Move-Out Date',
      confirmLabel: 'Give Notice',
      confirmClass: 'btn-warning'
    },
    evict: {
      title: 'Start Eviction',
      description: 'This will flag the tenant\'s status as "Eviction". This action should be taken seriously.',
      needsDate: false,
      confirmLabel: 'Start Eviction',
      confirmClass: 'btn-danger'
    },
    moveout: {
      title: 'Move Out Tenant',
      description: 'This will complete the move-out, set the tenant to "Past", and mark the property as vacant if no other active tenants remain.',
      needsDate: true,
      dateLabel: 'Move-Out Date',
      confirmLabel: 'Confirm Move-Out',
      confirmClass: 'btn-danger'
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Tenants</h1>
        <button className="btn-primary" onClick={openMoveInModal}>
          + Move In Tenant
        </button>
      </div>

      {/* Search + Filter Bar */}
      <div className="search-bar">
        <input
          type="text"
          placeholder="Search by name, email, phone, address..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          style={{ maxWidth: 160 }}
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="notice">Notice</option>
          <option value="eviction">Eviction</option>
          <option value="past">Past</option>
        </select>
      </div>

      {/* Tenants Table */}
      <div className="card">
        {loading ? (
          <div className="empty-state"><p>Loading...</p></div>
        ) : tenants.length === 0 ? (
          <div className="empty-state">
            <p>No tenants found.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Property</th>
                <th>Contact</th>
                <th>Lease</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map(t => (
                <tr key={t.id}>
                  <td>
                    <strong>{t.first_name} {t.last_name}</strong>
                  </td>
                  <td>
                    {t.address
                      ? <>{t.address}<br />
                          <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                            {t.city}
                          </span>
                        </>
                      : <span style={{ color: 'var(--text-muted)' }}>—</span>
                    }
                  </td>
                  <td>
                    <div>{t.email}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                      {t.phone}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: 13 }}>
                      {t.lease_start?.slice(0, 10)} →
                    </div>
                    <div style={{ fontSize: 13 }}>
                      {t.lease_end?.slice(0, 10)}
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge-${t.status}`}>
                      {t.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        className="btn-secondary"
                        onClick={() => openEditModal(t)}
                      >
                        Edit
                      </button>
                      {t.status === 'active' && (
                        <button
                          className="btn-warning"
                          onClick={() => openActionModal(t, 'notice')}
                        >
                          Notice
                        </button>
                      )}
                      {(t.status === 'active' || t.status === 'notice') && (
                        <button
                          className="btn-danger"
                          onClick={() => openActionModal(t, 'evict')}
                        >
                          Evict
                        </button>
                      )}
                      {t.status !== 'past' && (
                        <button
                          className="btn-danger"
                          onClick={() => openActionModal(t, 'moveout')}
                        >
                          Move Out
                        </button>
                      )}
                      <button
                        className="btn-danger"
                        onClick={() => handleDelete(t.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Move In Modal */}
      {showMoveInModal && (
        <div className="modal-overlay" onClick={() => setShowMoveInModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Move In Tenant</h2>
            <form onSubmit={handleMoveIn}>
              <div className="form-group">
                <label>Property</label>
                <select
                  name="property_id"
                  value={form.property_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select a property</option>
                  {properties.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.address}, {p.city} — {p.status}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>First Name</label>
                  <input
                    name="first_name"
                    value={form.first_name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Last Name</label>
                  <input
                    name="last_name"
                    value={form.last_name}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Email</label>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Lease Start</label>
                  <input
                    name="lease_start"
                    type="date"
                    value={form.lease_start}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>Lease End</label>
                  <input
                    name="lease_end"
                    type="date"
                    value={form.lease_end}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowMoveInModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Move In
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Edit Tenant</h2>
            <form onSubmit={handleEdit}>
              <div className="form-row">
                <div className="form-group">
                  <label>First Name</label>
                  <input
                    name="first_name"
                    value={form.first_name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Last Name</label>
                  <input
                    name="last_name"
                    value={form.last_name}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Email</label>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Lease Start</label>
                  <input
                    name="lease_start"
                    type="date"
                    value={form.lease_start}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>Lease End</label>
                  <input
                    name="lease_end"
                    type="date"
                    value={form.lease_end}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Action Modal (Notice / Evict / Move Out) */}
      {showActionModal && actionConfig[actionType] && (
        <div className="modal-overlay" onClick={() => setShowActionModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{actionConfig[actionType].title}</h2>
            <p style={{ marginBottom: 20, color: 'var(--text-muted)' }}>
              {actionConfig[actionType].description}
            </p>
            <p style={{ marginBottom: 20 }}>
              <strong>Tenant: </strong>
              {selectedTenant.first_name} {selectedTenant.last_name}
            </p>
            {actionConfig[actionType].needsDate && (
              <div className="form-group">
                <label>{actionConfig[actionType].dateLabel}</label>
                <input
                  type="date"
                  value={actionDate}
                  onChange={e => setActionDate(e.target.value)}
                  required
                />
              </div>
            )}
            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={() => setShowActionModal(false)}
              >
                Cancel
              </button>
              <button
                className={actionConfig[actionType].confirmClass}
                onClick={handleAction}
              >
                {actionConfig[actionType].confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}