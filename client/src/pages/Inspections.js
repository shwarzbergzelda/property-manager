import { useState, useEffect, useCallback } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import API from '../api/axios';

const EMPTY_FORM = {
  property_id: '', scheduled_date: '',
  inspector_name: '', type: 'routine', notes: ''
};

export default function Inspections() {
  const [inspections, setInspections] = useState([]);
  const [properties, setProperties] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedInspection, setSelectedInspection] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchInspections = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const res = await API.get('/inspections', { params });
      setInspections(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('fetchInspections error:', err);
      setInspections([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchInspections();
  }, [fetchInspections]);

  useEffect(() => {
    async function fetchProperties() {
      try {
        const res = await API.get('/properties');
        setProperties(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error(err);
      }
    }
    fetchProperties();
  }, []);

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await API.post('/inspections', form);
      setShowModal(false);
      setForm(EMPTY_FORM);
      fetchInspections();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleStatusChange(id, status, notes) {
    try {
      await API.patch(`/inspections/${id}/status`, { status, notes });
      fetchInspections();
      if (selectedInspection?.id === id) {
        setSelectedInspection(prev => ({ ...prev, status }));
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this inspection?')) return;
    try {
      await API.delete(`/inspections/${id}`);
      setShowDetailModal(false);
      fetchInspections();
    } catch (err) {
      console.error(err);
    }
  }

  function openDetail(inspection) {
    setSelectedInspection(inspection);
    setShowDetailModal(true);
  }

  // Returns all inspections scheduled on a given calendar date
  function getInspectionsForDate(date) {
    return inspections.filter(i => {
      const d = new Date(i.scheduled_date);
      return (
        d.getFullYear() === date.getFullYear() &&
        d.getMonth() === date.getMonth() &&
        d.getDate() === date.getDate()
      );
    });
  }

  // Called by react-calendar to add dots under dates that have inspections
  function tileContent({ date, view }) {
    if (view !== 'month') return null;
    const dayInspections = getInspectionsForDate(date);
    if (dayInspections.length === 0) return null;
    return (
      <div style={{ display: 'flex', justifyContent: 'center', gap: 3, marginTop: 2 }}>
        {dayInspections.map((_, i) => (
          <span
            key={i}
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: 'var(--primary)',
              display: 'inline-block'
            }}
          />
        ))}
      </div>
    );
  }

  // When user clicks a calendar date, filter the list below to that day
  function handleDateClick(date) {
    if (
      selectedDate &&
      date.toDateString() === selectedDate.toDateString()
    ) {
      setSelectedDate(null); // clicking same date clears filter
    } else {
      setSelectedDate(date);
    }
  }

  const displayedInspections = selectedDate
    ? getInspectionsForDate(selectedDate)
    : inspections;

  function formatDateTime(str) {
    return new Date(str).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: 'numeric', minute: '2-digit'
    });
  }

  function typeLabel(type) {
    const map = {
      'move-in': 'Move-In',
      'move-out': 'Move-Out',
      routine: 'Routine',
      'follow-up': 'Follow-Up'
    };
    return map[type] || type;
  }

  return (
    <div>
      <div className="page-header">
        <h1>Inspections</h1>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          + Schedule Inspection
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 24, alignItems: 'start' }}>

        {/* Left — Calendar */}
        <div>
          <div className="card" style={{ padding: 16 }}>
            <Calendar
              onChange={handleDateClick}
              value={selectedDate}
              tileContent={tileContent}
            />
            {selectedDate && (
              <div style={{ marginTop: 12, textAlign: 'center' }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Showing: {selectedDate.toLocaleDateString()}
                </span>
                <button
                  className="btn-secondary"
                  style={{ marginLeft: 8, padding: '2px 10px', fontSize: 12 }}
                  onClick={() => setSelectedDate(null)}
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {/* Calendar styles override */}
          <style>{`
            .react-calendar {
              width: 100%;
              border: none;
              font-family: inherit;
            }
            .react-calendar__tile--active {
              background: var(--primary) !important;
              border-radius: var(--radius);
            }
            .react-calendar__tile:hover {
              background: var(--bg);
              border-radius: var(--radius);
            }
            .react-calendar__navigation button:hover {
              background: var(--bg);
              border-radius: var(--radius);
            }
          `}</style>
        </div>

        {/* Right — Inspections List */}
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              style={{ maxWidth: 180 }}
            >
              <option value="">All Statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            {selectedDate && (
              <span style={{
                padding: '8px 12px',
                background: 'var(--primary)',
                color: 'white',
                borderRadius: 'var(--radius)',
                fontSize: 13
              }}>
                📅 {selectedDate.toLocaleDateString()}
              </span>
            )}
          </div>

          <div className="card">
            {loading ? (
              <div className="empty-state"><p>Loading...</p></div>
            ) : displayedInspections.length === 0 ? (
              <div className="empty-state">
                <p>
                  {selectedDate
                    ? 'No inspections on this date.'
                    : 'No inspections found.'}
                </p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Type</th>
                    <th>Scheduled</th>
                    <th>Inspector</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedInspections.map(i => (
                    <tr key={i.id}>
                      <td>
                        <strong>{i.address}</strong>
                        <br />
                        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                          {i.city}
                        </span>
                      </td>
                      <td>{typeLabel(i.type)}</td>
                      <td style={{ fontSize: 13 }}>
                        {formatDateTime(i.scheduled_date)}
                      </td>
                      <td>{i.inspector_name || '—'}</td>
                      <td>
                        <span className={`badge badge-${i.status}`}>
                          {i.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="btn-secondary"
                            onClick={() => openDetail(i)}
                          >
                            View
                          </button>
                          <button
                            className="btn-danger"
                            onClick={() => handleDelete(i.id)}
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
        </div>
      </div>

      {/* Schedule Inspection Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Schedule Inspection</h2>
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
              <div className="form-row">
                <div className="form-group">
                  <label>Type</label>
                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                  >
                    <option value="routine">Routine</option>
                    <option value="move-in">Move-In</option>
                    <option value="move-out">Move-Out</option>
                    <option value="follow-up">Follow-Up</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Inspector Name</label>
                  <input
                    name="inspector_name"
                    value={form.inspector_name}
                    onChange={handleChange}
                    placeholder="e.g. John Doe"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Scheduled Date & Time</label>
                <input
                  name="scheduled_date"
                  type="datetime-local"
                  value={form.scheduled_date}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Any notes about this inspection..."
                />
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
                  Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedInspection && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{typeLabel(selectedInspection.type)} Inspection</h2>
            <div style={{ marginBottom: 20 }}>
              <span className={`badge badge-${selectedInspection.status}`}>
                {selectedInspection.status}
              </span>
            </div>
            <div style={{ marginBottom: 12 }}>
              <strong>Property:</strong>{' '}
              {selectedInspection.address}, {selectedInspection.city}
            </div>
            <div style={{ marginBottom: 12 }}>
              <strong>Scheduled:</strong>{' '}
              {formatDateTime(selectedInspection.scheduled_date)}
            </div>
            <div style={{ marginBottom: 12 }}>
              <strong>Inspector:</strong>{' '}
              {selectedInspection.inspector_name || '—'}
            </div>
            {selectedInspection.notes && (
              <div style={{ marginBottom: 20 }}>
                <strong>Notes:</strong>
                <p style={{
                  marginTop: 8,
                  background: 'var(--bg)',
                  padding: 12,
                  borderRadius: 'var(--radius)',
                  whiteSpace: 'pre-wrap'
                }}>
                  {selectedInspection.notes}
                </p>
              </div>
            )}

            {/* Status update */}
            <div className="form-group">
              <label>Update Status</label>
              <select
                value={selectedInspection.status}
                onChange={e =>
                  handleStatusChange(
                    selectedInspection.id,
                    e.target.value,
                    selectedInspection.notes
                  )
                }
              >
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="modal-actions">
              <button
                className="btn-danger"
                onClick={() => handleDelete(selectedInspection.id)}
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