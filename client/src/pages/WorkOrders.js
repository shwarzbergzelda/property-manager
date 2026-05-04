import { useState, useEffect, useCallback } from 'react';
import API from '../api/axios';

const EMPTY_FORM = {
  property_id: '',
  inspection_id: '',
  maintenance_request_id: '',
  title: '',
  description: '',
  assigned_to: '',
  due_date: '',
  cost: ''
};

export default function WorkOrders() {
  const [workOrders, setWorkOrders] = useState([]);
  const [properties, setProperties] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [maintenanceRequests, setMaintenanceRequests] = useState([]);
  const [filteredInspections, setFilteredInspections] = useState([]);
  const [filteredMaintenance, setFilteredMaintenance] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [propertyFilter, setPropertyFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedWorkOrder, setSelectedWorkOrder] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);

  const fetchWorkOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (propertyFilter) params.property_id = propertyFilter;
      const res = await API.get('/workorders', { params });
      setWorkOrders(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('fetchWorkOrders error:', err);
      setWorkOrders([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, propertyFilter]);

  useEffect(() => {
    fetchWorkOrders();
  }, [fetchWorkOrders]);

  useEffect(() => {
    async function fetchSupporting() {
      try {
        const [propRes, inspRes, maintRes] = await Promise.all([
          API.get('/properties'),
          API.get('/inspections'),
          API.get('/maintenance')
        ]);
        setProperties(Array.isArray(propRes.data) ? propRes.data : []);
        setInspections(Array.isArray(inspRes.data) ? inspRes.data : []);
        setMaintenanceRequests(Array.isArray(maintRes.data) ? maintRes.data : []);
      } catch (err) {
        console.error(err);
      }
    }
    fetchSupporting();
  }, []);

  // Filter inspections and maintenance requests by selected property
  useEffect(() => {
    if (form.property_id) {
      setFilteredInspections(
        inspections.filter(i =>
          String(i.property_id) === String(form.property_id)
        )
      );
      setFilteredMaintenance(
        maintenanceRequests.filter(m =>
          String(m.property_id) === String(form.property_id)
        )
      );
    } else {
      setFilteredInspections([]);
      setFilteredMaintenance([]);
    }
  }, [form.property_id, inspections, maintenanceRequests]);

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await API.post('/workorders', {
        ...form,
        inspection_id: form.inspection_id || null,
        maintenance_request_id: form.maintenance_request_id || null,
        cost: form.cost || null
      });
      setShowModal(false);
      setForm(EMPTY_FORM);
      fetchWorkOrders();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleStatusChange(id, status) {
    try {
      await API.patch(`/workorders/${id}/status`, { status });
      fetchWorkOrders();
      if (selectedWorkOrder?.id === id) {
        setSelectedWorkOrder(prev => ({ ...prev, status }));
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this work order?')) return;
    try {
      await API.delete(`/workorders/${id}`);
      setShowDetailModal(false);
      fetchWorkOrders();
    } catch (err) {
      console.error(err);
    }
  }

  function openDetail(wo) {
    setSelectedWorkOrder(wo);
    setShowDetailModal(true);
  }

  function statusColor(status) {
    const map = {
      pending: 'var(--text-muted)',
      in_progress: '#856404',
      completed: 'var(--primary)'
    };
    return map[status] || 'var(--text-muted)';
  }

  function formatDate(str) {
    if (!str) return '—';
    return new Date(str).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
  }

  return (
    <div>
      <div className="page-header">
        <h1>Work Orders</h1>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          + New Work Order
        </button>
      </div>

      {/* Filters */}
      <div className="search-bar">
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          style={{ maxWidth: 180 }}
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
        <select
          value={propertyFilter}
          onChange={e => setPropertyFilter(e.target.value)}
          style={{ maxWidth: 220 }}
        >
          <option value="">All Properties</option>
          {properties.map(p => (
            <option key={p.id} value={p.id}>
              {p.address}, {p.city}
            </option>
          ))}
        </select>
      </div>

      {/* Work Orders Table */}
      <div className="card">
        {loading ? (
          <div className="empty-state"><p>Loading...</p></div>
        ) : workOrders.length === 0 ? (
          <div className="empty-state">
            <p>No work orders found.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Property</th>
                <th>Assigned To</th>
                <th>Due Date</th>
                <th>Cost</th>
                <th>Linked To</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {workOrders.map(wo => (
                <tr key={wo.id}>
                  <td>
                    <span
                      style={{
                        color: 'var(--primary)',
                        cursor: 'pointer',
                        fontWeight: 600
                      }}
                      onClick={() => openDetail(wo)}
                    >
                      {wo.title}
                    </span>
                  </td>
                  <td>
                    {wo.address
                      ? <>
                          {wo.address}<br />
                          <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                            {wo.city}
                          </span>
                        </>
                      : '—'
                    }
                  </td>
                  <td>{wo.assigned_to || '—'}</td>
                  <td style={{ fontSize: 13 }}>{formatDate(wo.due_date)}</td>
                  <td>
                    {wo.cost
                      ? `$${Number(wo.cost).toLocaleString()}`
                      : '—'
                    }
                  </td>
                  <td style={{ fontSize: 13 }}>
                    {wo.maintenance_title && (
                      <div>
                        🔧 <span style={{ color: 'var(--text-muted)' }}>
                          {wo.maintenance_title}
                        </span>
                      </div>
                    )}
                    {wo.inspection_type && (
                      <div>
                        📋 <span style={{ color: 'var(--text-muted)' }}>
                          {wo.inspection_type} inspection
                        </span>
                      </div>
                    )}
                    {!wo.maintenance_title && !wo.inspection_type && '—'}
                  </td>
                  <td>
                    <select
                      value={wo.status}
                      onChange={e => handleStatusChange(wo.id, e.target.value)}
                      style={{
                        width: 'auto',
                        padding: '4px 8px',
                        fontSize: 13,
                        borderRadius: 6,
                        color: statusColor(wo.status)
                      }}
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn-secondary"
                        onClick={() => openDetail(wo)}
                      >
                        View
                      </button>
                      <button
                        className="btn-danger"
                        onClick={() => handleDelete(wo.id)}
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

      {/* New Work Order Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>New Work Order</h2>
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
                <label>Title</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Replace kitchen faucet"
                  required
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the work to be done..."
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Assigned To</label>
                  <input
                    name="assigned_to"
                    value={form.assigned_to}
                    onChange={handleChange}
                    placeholder="e.g. Mike's Plumbing"
                  />
                </div>
                <div className="form-group">
                  <label>Due Date</label>
                  <input
                    name="due_date"
                    type="date"
                    value={form.due_date}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Estimated Cost ($)</label>
                <input
                  name="cost"
                  type="number"
                  step="0.01"
                  value={form.cost}
                  onChange={handleChange}
                  placeholder="0.00"
                />
              </div>

              {/* Optional links — only show if property selected */}
              {form.property_id && (
                <>
                  <div className="form-group">
                    <label>Link to Inspection (optional)</label>
                    <select
                      name="inspection_id"
                      value={form.inspection_id}
                      onChange={handleChange}
                    >
                      <option value="">None</option>
                      {filteredInspections.map(i => (
                        <option key={i.id} value={i.id}>
                          {i.type} —{' '}
                          {new Date(i.scheduled_date).toLocaleDateString()}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Link to Maintenance Request (optional)</label>
                    <select
                      name="maintenance_request_id"
                      value={form.maintenance_request_id}
                      onChange={handleChange}
                    >
                      <option value="">None</option>
                      {filteredMaintenance.map(m => (
                        <option key={m.id} value={m.id}>
                          {m.title} — {m.priority}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Create Work Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedWorkOrder && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{selectedWorkOrder.title}</h2>
            <div style={{ marginBottom: 20 }}>
              <span className={`badge badge-${selectedWorkOrder.status}`}>
                {selectedWorkOrder.status}
              </span>
            </div>

            <div style={{ marginBottom: 12 }}>
              <strong>Property:</strong>{' '}
              {selectedWorkOrder.address}, {selectedWorkOrder.city}
            </div>

            {selectedWorkOrder.assigned_to && (
              <div style={{ marginBottom: 12 }}>
                <strong>Assigned To:</strong>{' '}
                {selectedWorkOrder.assigned_to}
              </div>
            )}

            <div style={{ marginBottom: 12 }}>
              <strong>Due Date:</strong>{' '}
              {formatDate(selectedWorkOrder.due_date)}
            </div>

            {selectedWorkOrder.cost && (
              <div style={{ marginBottom: 12 }}>
                <strong>Cost:</strong>{' '}
                ${Number(selectedWorkOrder.cost).toLocaleString()}
              </div>
            )}

            {selectedWorkOrder.maintenance_title && (
              <div style={{ marginBottom: 12 }}>
                <strong>🔧 Linked Maintenance Request:</strong>{' '}
                {selectedWorkOrder.maintenance_title}
              </div>
            )}

            {selectedWorkOrder.inspection_type && (
              <div style={{ marginBottom: 12 }}>
                <strong>📋 Linked Inspection:</strong>{' '}
                {selectedWorkOrder.inspection_type} —{' '}
                {formatDate(selectedWorkOrder.scheduled_date)}
              </div>
            )}

            {selectedWorkOrder.description && (
              <div style={{ marginBottom: 20 }}>
                <strong>Description:</strong>
                <p style={{
                  marginTop: 8,
                  background: 'var(--bg)',
                  padding: 12,
                  borderRadius: 'var(--radius)',
                  whiteSpace: 'pre-wrap'
                }}>
                  {selectedWorkOrder.description}
                </p>
              </div>
            )}

            <div className="form-group">
              <label>Update Status</label>
              <select
                value={selectedWorkOrder.status}
                onChange={e =>
                  handleStatusChange(selectedWorkOrder.id, e.target.value)
                }
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="modal-actions">
              <button
                className="btn-danger"
                onClick={() => handleDelete(selectedWorkOrder.id)}
              >
                Delete
              </button>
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