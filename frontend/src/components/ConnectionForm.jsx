import { useState } from 'react';

const DEFAULTS = {
  host: '127.0.0.1',
  port: '3310',
  database: 'demo',
  username: 'readonly',
  password: 'password',
};

export default function ConnectionForm({ onConnect, loading, error, initialValues }) {
  const [form, setForm] = useState({ ...DEFAULTS, ...initialValues });

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onConnect(form);
  }

  return (
    <div className="card">
      <h2>Database Connection</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <label>
            Host
            <input
              value={form.host}
              onChange={(e) => updateField('host', e.target.value)}
              placeholder="127.0.0.1"
              required
            />
          </label>
          <label>
            Port
            <input
              value={form.port}
              onChange={(e) => updateField('port', e.target.value)}
              placeholder="3310"
              required
            />
          </label>
          <label>
            Database
            <input
              value={form.database}
              onChange={(e) => updateField('database', e.target.value)}
              placeholder="demo"
              required
            />
          </label>
          <label>
            Username
            <input
              value={form.username}
              onChange={(e) => updateField('username', e.target.value)}
              placeholder="readonly"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              placeholder="password"
            />
          </label>
        </div>
        <div style={{ marginTop: 16 }}>
          <button type="submit" disabled={loading}>
            {loading ? 'Connecting…' : 'Connect Database'}
          </button>
        </div>
      </form>
      {error && <div className="error">{error}</div>}
    </div>
  );
}
