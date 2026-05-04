import { useState, useEffect, useCallback } from 'react';
import API from '../api/axios';

export default function Contact() {
  const [tenants, setTenants] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('compose'); // 'compose' | 'history'
  const [loading, setLoading] = useState(true);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await API.get('/contact/history');
      setHistory(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    async function fetchTenants() {
      try {
        setLoading(true);
        const res = await API.get('/tenants', { params: { status: 'active' } });
        setTenants(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchTenants();
    fetchHistory();
  }, [fetchHistory]);

  const filteredTenants = tenants.filter(t => {
    const q = search.toLowerCase();
    return (
      t.first_name.toLowerCase().includes(q) ||
      t.last_name.toLowerCase().includes(q) ||
      (t.email || '').toLowerCase().includes(q) ||
      (t.address || '').toLowerCase().includes(q)
    );
  });

  async function handleSend(e) {
    e.preventDefault();
    if (!selectedTenant) {
      setErrorMsg('Please select a tenant first.');
      return;
    }
    if (!subject.trim() || !message.trim()) {
      setErrorMsg('Subject and message are required.');
      return;
    }

    try {
      setSending(true);
      setErrorMsg('');
      setSuccessMsg('');

      await API.post('/contact/send', {
        tenant_id: selectedTenant.id,
        subject,
        message
      });

      setSuccessMsg(
        `Email sent to ${selectedTenant.first_name} ${selectedTenant.last_name} at ${selectedTenant.email}`
      );
      setSubject('');
      setMessage('');
      setSelectedTenant(null);
      fetchHistory();
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to send email. Please check your email configuration.');
    } finally {
      setSending(false);
    }
  }

  function selectTenant(tenant) {
    setSelectedTenant(tenant);
    setSuccessMsg('');
    setErrorMsg('');
  }

  function formatDateTime(str) {
    return new Date(str).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: 'numeric', minute: '2-digit'
    });
  }

  return (
    <div>
      <div className="page-header">
        <h1>Contact Tenants</h1>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 24, borderBottom: '2px solid var(--border)' }}>
        {['compose', 'history'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: activeTab === tab
                ? '2px solid var(--primary)'
                : '2px solid transparent',
              borderRadius: 0,
              padding: '10px 24px',
              marginBottom: -2,
              fontWeight: activeTab === tab ? 700 : 400,
              color: activeTab === tab ? 'var(--primary)' : 'var(--text-muted)',
              fontSize: 15,
              cursor: 'pointer'
            }}
          >
            {tab === 'compose' ? '✉️ Compose' : '📋 Message History'}
          </button>
        ))}
      </div>

      {/* Compose Tab */}
      {activeTab === 'compose' && (
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 24, alignItems: 'start' }}>

          {/* Left — Tenant Picker */}
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
              <strong style={{ fontSize: 14 }}>Select Tenant</strong>
              <input
                type="text"
                placeholder="Search tenants..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ marginTop: 8 }}
              />
            </div>
            <div style={{ maxHeight: 420, overflowY: 'auto' }}>
              {loading ? (
                <div style={{ padding: 20, color: 'var(--text-muted)', fontSize: 14 }}>
                  Loading...
                </div>
              ) : filteredTenants.length === 0 ? (
                <div style={{ padding: 20, color: 'var(--text-muted)', fontSize: 14 }}>
                  No active tenants found.
                </div>
              ) : (
                filteredTenants.map(t => (
                  <div
                    key={t.id}
                    onClick={() => selectTenant(t)}
                    style={{
                      padding: '12px 16px',
                      cursor: 'pointer',
                      borderBottom: '1px solid var(--border)',
                      background: selectedTenant?.id === t.id
                        ? 'var(--bg)'
                        : 'var(--surface)',
                      borderLeft: selectedTenant?.id === t.id
                        ? '3px solid var(--primary)'
                        : '3px solid transparent',
                      transition: 'all 0.1s'
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      {t.first_name} {t.last_name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      {t.email || 'No email on file'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {t.address}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right — Compose Form */}
          <div className="card">
            {selectedTenant ? (
              <>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 20,
                  padding: 14,
                  background: 'var(--bg)',
                  borderRadius: 'var(--radius)'
                }}>
                  <div style={{
                    width: 40, height: 40,
                    borderRadius: '50%',
                    background: 'var(--primary)',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: 16,
                    flexShrink: 0
                  }}>
                    {selectedTenant.first_name[0]}{selectedTenant.last_name[0]}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {selectedTenant.first_name} {selectedTenant.last_name}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      {selectedTenant.email}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      {selectedTenant.address}, {selectedTenant.city}
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSend}>
                  <div className="form-group">
                    <label>Subject</label>
                    <input
                      value={subject}
                      onChange={e => setSubject(e.target.value)}
                      placeholder="e.g. Rent reminder for June"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Message</label>
                    <textarea
                      value={message}
                      onChange={e => setMessage(e.target.value)}
                      placeholder="Write your message here..."
                      style={{ minHeight: 180 }}
                      required
                    />
                  </div>

                  {successMsg && (
                    <div style={{
                      padding: 12,
                      background: '#d8f3dc',
                      color: '#1b4332',
                      borderRadius: 'var(--radius)',
                      marginBottom: 16,
                      fontSize: 14
                    }}>
                      ✅ {successMsg}
                    </div>
                  )}

                  {errorMsg && (
                    <div style={{
                      padding: 12,
                      background: '#f8d7da',
                      color: '#842029',
                      borderRadius: 'var(--radius)',
                      marginBottom: 16,
                      fontSize: 14
                    }}>
                      ❌ {errorMsg}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setSelectedTenant(null);
                        setSubject('');
                        setMessage('');
                        setSuccessMsg('');
                        setErrorMsg('');
                      }}
                    >
                      Clear
                    </button>
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={sending}
                      style={{ opacity: sending ? 0.7 : 1 }}
                    >
                      {sending ? 'Sending...' : '✉️ Send Email'}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="empty-state">
                <p>← Select a tenant to compose a message</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="card">
          {history.length === 0 ? (
            <div className="empty-state">
              <p>No messages sent yet.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Tenant</th>
                  <th>Subject</th>
                  <th>Message</th>
                  <th>Sent By</th>
                  <th>Sent At</th>
                </tr>
              </thead>
              <tbody>
                {history.map(h => (
                  <tr key={h.id}>
                    <td>
                      <strong>{h.first_name} {h.last_name}</strong>
                    </td>
                    <td>{h.subject}</td>
                    <td style={{ maxWidth: 300 }}>
                      <div style={{
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: 280,
                        fontSize: 13,
                        color: 'var(--text-muted)'
                      }}>
                        {h.message}
                      </div>
                    </td>
                    <td>{h.sent_by_name || '—'}</td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      {formatDateTime(h.sent_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}