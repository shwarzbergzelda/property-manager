import { useState, useEffect } from 'react';
import API from '../api/axios';

const EMPTY_FORM = {
  address: '', city: '', state: '', zip: '',
  type: '', bedrooms: '', bathrooms: '',
  rent_amount: '', status: 'vacant', notes: ''
};

export default function Properties() {
  const [properties, setProperties] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);

  // Fetch properties whenever search changes
  useEffect(() => {
    fetchProperties();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  async function fetchProperties() {
    try {
      setLoading(true);
      const res = await API.get('/properties', {
        params: search ? { search } : {}
      });
      setProperties(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function openAddModal() {
    setEditingProperty(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  }

  function openEditModal(property) {
    setEditingProperty(property);
    setForm({
      address: property.address || '',
      city: property.city || '',
      state: property.state || '',
      zip: property.zip || '',
      type: property.type || '',
      bedrooms: property.bedrooms || '',
      bathrooms: property.bathrooms || '',
      rent_amount: property.rent_amount || '',
      status: property.status || 'vacant',
      notes: property.notes || ''
    });
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingProperty(null);
    setForm(EMPTY_FORM);
  }

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editingProperty) {
        await API.put(`/properties/${editingProperty.id}`, form);
      } else {
        await API.post('/properties', form);
      }
      closeModal();
      fetchProperties();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this property? This cannot be undone.')) return;
    try {
      await API.delete(`/properties/${id}`);
      fetchProperties();
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Properties</h1>
        <button className="btn-primary" onClick={openAddModal}>
          + Add Property
        </button>
      </div>

      <div className="search-bar">
        <input
          type="text"
          placeholder="Search by address, city, type, status..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="card">
        {loading ? (
          <div className="empty-state"><p>Loading...</p></div>
        ) : properties.length === 0 ? (
          <div className="empty-state">
            <p>No properties found. Add your first one!</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Address</th>
                <th>Type</th>
                <th>Beds / Baths</th>
                <th>Rent</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {properties.map(p => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.address}</strong>
                    <br />
                    <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                      {p.city}, {p.state} {p.zip}
                    </span>
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{p.type}</td>
                  <td>{p.bedrooms} bd / {p.bathrooms} ba</td>
                  <td>${Number(p.rent_amount).toLocaleString()}/mo</td>
                  <td>
                    <span className={`badge badge-${p.status}`}>
                      {p.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="btn-secondary"
                        onClick={() => openEditModal(p)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn-danger"
                        onClick={() => handleDelete(p.id)}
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

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editingProperty ? 'Edit Property' : 'Add Property'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Address</label>
                <input
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>City</label>
                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>State</label>
                  <input
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Zip</label>
                  <input
                    name="zip"
                    value={form.zip}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>Type</label>
                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                  >
                    <option value="">Select type</option>
                    <option value="apartment">Apartment</option>
                    <option value="house">House</option>
                    <option value="condo">Condo</option>
                    <option value="townhouse">Townhouse</option>
                    <option value="commercial">Commercial</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Bedrooms</label>
                  <input
                    name="bedrooms"
                    type="number"
                    value={form.bedrooms}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>Bathrooms</label>
                  <input
                    name="bathrooms"
                    type="number"
                    step="0.5"
                    value={form.bathrooms}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Monthly Rent ($)</label>
                  <input
                    name="rent_amount"
                    type="number"
                    value={form.rent_amount}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="vacant">Vacant</option>
                    <option value="occupied">Occupied</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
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
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingProperty ? 'Save Changes' : 'Add Property'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}