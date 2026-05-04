import { useState, useEffect, useCallback } from 'react';
import API from '../api/axios';

const EMPTY_FORM = {
  property_id: '', tenant_id: '',
  title: '', description: '', priority: 'medium'
};

export default function Maintenance() {
  const [requests, setRequests] = useState([]);
  const [properties, setProperties] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [filteredTenants, setFilteredTenants] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      const res = await API.get('/maintenance', { params });
      setRequests(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('fetchRequests error:', err);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    async function fetchProperties() {
      try {
        const res = await API.get('/properties');
        setProperties(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error('fetchProperties error:', err);
      }
    }
    async function fetchTenants() {
      try {
        const res = await API.get('/tenants');
        setTenants(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error('fetchTenants error:', err);
      }
    }
    fetchProperties();
    fetchTenants();
  }, []);

  // Re-filter tenants whenever property selection OR tenants list changes
  useEffect(() => {
    if (form.property_id && tenants.length > 0) {
      setFilteredTenants(
        tenants.filter(t =>
          String(t.property_id) === String(form.property_id) &&
          t.status === 'active'
        )
      );
    } else {
      setFilteredTenants([]);
    }
  }, [form.property_id, tenants]);

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await API.post('/maintenance', form);
      setShowModal(false);
      setForm(EMPTY_FORM);
      fetchRequests();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleStatusChange(id, status) {
    try {
      await API.patch(`/maintenance/${id}/status`, { status });
      fetchRequests();
      if (selectedRequest?.id === id) {
        setSelectedRequest(prev => ({ ...prev, status }));
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this maintenance request?')) return;
    try {
      await API.delete(`/maintenance/${id}`);
      fetchRequests();
    } catch (err) {
      console.error(err);
    }
  }

  function openDetail(request) {
    setSelectedRequest(request);
    setShowDetailModal(true);
  }

  function priorityColor(priority) {
    const map = {
      emergency: 'var(--danger)',
      high: '#e07b00',
      medium: '#856404',
      low: 'var(--text-muted)'
    };
    return map[priority] || 'var(--text-muted)';
  }

  return (
    <div>
      <div className="page-header">
        <h1>Maintenance Requests</h1>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          + New Request
        </button>
      </div>

      <div className="search-bar">
        <input
          type="text"
          placeholder="Search by title, description, address..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          style={{ maxWidth: 150 }}
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="closed">Closed</option>
        </select>
        <select
          value={priorityFilter}
          onChange={e => setPriorityFilter(e.target.value)}
          style={{ maxWidth: 150 }}
        >
          <option value="">All Priorities</option>
          <option value="emergency">Emergency</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      <div className="card">
        {loading ? (
          <div className="empty-state"><p>Loading...</p></div>
        ) : requests.length === 0 ? (
          <div className="empty-state">
            <p>No maintenance requests found.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Property</th>
                <th>Tenant</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map(r => (
                <tr key={r.id}>
                  <td>
                    <span
                      style={{
                        color: 'var(--primary)',
                        cursor: 'pointer',
                        fontWeight: 600
                      }}
                      onClick={() => openDetail(r)}
                    >
                      {r.title}
                    </span>
                  </td>
                  <td>
                    {r.address
                      ? <>{r.address}<br />
                          <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                            {r.city}
                          </span>
                        </>
                      : '—'
                    }
                  </td>
                  <td>
                    {r.first_name
                      ? `${r.first_name} ${r.last_name}`
                      : <span style={{ color: 'var(--text-muted)' }}>—</span>
                    }
                  </td>
                  <td>
                    <span
                      className={`badge badge-${r.priority}`}
                      style={{ color: priorityColor(r.priority) }}
                    >
                      {r.priority}
                    </span>
                  </td>
                  <td>
                    <select
                      value={r.status}
                      onChange={e => handleStatusChange(r.id, e.target.value)}
                      style={{
                        width: 'auto',
                        padding: '4px 8px',
                        fontSize: 13,
                        borderRadius: 6
                      }}
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="closed">Closed</option>
                    </select>
                  </td>
                  <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    {new Date(r.submitted_at).toLocaleDateString()}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn-secondary"
                        onClick={() => openDetail(r)}
                      >
                        View
                      </button>
                      <button
                        className="btn-danger"
                        onClick={() => handleDelete(r.id)}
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

      {/* New Request Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>New Maintenance Request</h2>
            <form onSubmit={handleSubmit}>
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
                      {p.address}, {p.city}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Tenant (optional)</label>
                <select
                  name="tenant_id"
                  value={form.tenant_id}
                  onChange={handleChange}
                  disabled={!form.property_id}
                >
                  <option value="">
                    {form.property_id ? 'Select a tenant' : 'Select a property first'}
                  </option>
                  {filteredTenants.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.first_name} {t.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Title</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Leaking faucet in kitchen"
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the issue in detail..."
                />
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select
                  name="priority"
                  value={form.priority}
                  onChange={handleChange}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="emergency">Emergency</option>
                </select>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{selectedRequest.title}</h2>
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              <span className={`badge badge-${selectedRequest.priority}`}>
                {selectedRequest.priority}
              </span>
              <span className={`badge badge-${selectedRequest.status}`}>
                {selectedRequest.status}
              </span>
            </div>
            <div style={{ marginBottom: 12 }}>
              <strong>Property:</strong>{' '}
              {selectedRequest.address}, {selectedRequest.city}
            </div>
            {selectedRequest.first_name && (
              <div style={{ marginBottom: 12 }}>
                <strong>Submitted by:</strong>{' '}
                {selectedRequest.first_name} {selectedRequest.last_name}
                {selectedRequest.email && (
                  <span style={{ color: 'var(--text-muted)' }}>
                    {' '}— {selectedRequest.email}
                  </span>
                )}
              </div>
            )}
            <div style={{ marginBottom: 12 }}>
              <strong>Submitted:</strong>{' '}
              {new Date(selectedRequest.submitted_at).toLocaleString()}
            </div>
            {selectedRequest.completed_at && (
              <div style={{ marginBottom: 12 }}>
                <strong>Completed:</strong>{' '}
                {new Date(selectedRequest.completed_at).toLocaleString()}
              </div>
            )}
            <div style={{ marginBottom: 20 }}>
              <strong>Description:</strong>
              <p style={{
                marginTop: 8,
                background: 'var(--bg)',
                padding: 12,
                borderRadius: 'var(--radius)',
                whiteSpace: 'pre-wrap'
              }}>
                {selectedRequest.description || 'No description provided.'}
              </p>
            </div>
            <div className="form-group">
              <label>Update Status</label>
              <select
                value={selectedRequest.status}
                onChange={e => handleStatusChange(selectedRequest.id, e.target.value)}
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={() => setShowDetailModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}