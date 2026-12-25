import React, { useState } from 'react';
import { logitrackApi, tokenStore } from '../api/logitrackApi.js';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@logitrack.local' },
  { label: 'Ops Mgr', email: 'ops@logitrack.local' },
  { label: 'Warehouse', email: 'warehouse@logitrack.local' },
  { label: 'Driver', email: 'driver@logitrack.local' },
  { label: 'Customer', email: 'customer@logitrack.local' },
];

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('admin@logitrack.local');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('CUSTOMER');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = mode === 'login'
        ? await logitrackApi.login({ email, password })
        : await logitrackApi.register({ fullName, email, password, role });
      tokenStore.setSession(data);
      onAuthenticated(data.user);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-showcase">
        <div>
          <div className="brand" style={{ padding: 0 }}>
            <div className="brand-mark">LT</div>
            <div>
              <div className="brand-title">LogiTrack</div>
              <div className="brand-sub">Global Supply Chain OS</div>
            </div>
          </div>

          <h1 className="auth-hero-title">
            Orchestrate every <span>hub, order &amp; route</span> in real time.
          </h1>
          <p className="auth-hero-sub">
            Enterprise-grade inventory protection, idempotent order workflows, live shipment telemetry,
            and role-based operational visibility—powered by Java 21, Spring Boot &amp; PostgreSQL.
          </p>

          <div className="radar-stage">
            <svg viewBox="0 0 560 155" style={{ width: '100%', height: 'auto' }}>
              <path d="M40 120 Q 170 20 280 80 T 520 40" fill="none" stroke="rgba(34,211,238,0.45)" strokeWidth="2.5" strokeDasharray="6 6" />
              <path d="M40 120 Q 220 140 360 90 T 520 110" fill="none" stroke="rgba(16,185,129,0.45)" strokeWidth="2" />
              {[
                { x: 40, y: 120, label: 'HUB-BLR', c: '#22d3ee' },
                { x: 180, y: 58, label: 'HUB-MUM', c: '#f59e0b' },
                { x: 350, y: 88, label: 'HUB-DEL', c: '#a78bfa' },
                { x: 520, y: 40, label: 'LIVE ETA', c: '#10b981' },
              ].map((node) => (
                <g key={node.label}>
                  <circle cx={node.x} cy={node.y} r="11" fill={node.c} opacity="0.2" />
                  <circle cx={node.x} cy={node.y} r="5.5" fill={node.c} />
                  <text x={node.x} y={node.y + 22} textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="600">
                    {node.label}
                  </text>
                </g>
              ))}
            </svg>
            <div className="radar-metrics">
              <div className="radar-chip"><strong>99.4%</strong><small>Stock Accuracy</small></div>
              <div className="radar-chip"><strong>4 Hubs</strong><small>Active Network</small></div>
              <div className="radar-chip"><strong>JWT</strong><small>RBAC Secured</small></div>
            </div>
          </div>
        </div>

        <div className="auth-features">
          <span className="auth-pill">Idempotent Orders</span>
          <span className="auth-pill">Pessimistic Stock Locks</span>
          <span className="auth-pill">Live Tracking Timeline</span>
          <span className="auth-pill">Incident Response</span>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, marginBottom: 6 }}>
            {mode === 'login' ? 'Welcome back' : 'Create account'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 22 }}>
            {mode === 'login'
              ? 'Sign in to access your LogiTrack Control Tower.'
              : 'Register to place orders or manage fulfillment.'}
          </p>

          <div className="auth-tabs">
            <button type="button" className={`auth-tab ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>
              Sign In
            </button>
            <button type="button" className={`auth-tab ${mode === 'register' ? 'active' : ''}`} onClick={() => setMode('register')}>
              Register
            </button>
          </div>

          {error && <div className="banner-error">{error}</div>}

          <form className="form-grid" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="form-field">
                <label>Full Name</label>
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Aarav Mehta" required />
              </div>
            )}

            <div className="form-field">
              <label>Email Address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" required />
            </div>

            <div className="form-field">
              <label>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" required minLength={6} />
            </div>

            {mode === 'register' && (
              <div className="form-field">
                <label>Account Role</label>
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="CUSTOMER">Customer</option>
                  <option value="WAREHOUSE_MANAGER">Warehouse Manager</option>
                  <option value="DELIVERY_PARTNER">Delivery Partner</option>
                  <option value="OPERATIONS_MANAGER">Operations Manager</option>
                </select>
              </div>
            )}

            <button className="btn-primary" type="submit" disabled={loading} style={{ width: '100%', padding: '12px', marginTop: 6 }}>
              {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In to Control Tower' : 'Create Account'}
            </button>
          </form>

          {mode === 'login' && (
            <div className="demo-box">
              <div className="demo-box-title">Quick Demo Accounts (Default password: ChangeMe@123)</div>
              <div className="demo-grid">
                {DEMO_ACCOUNTS.map((a) => (
                  <button
                    key={a.email}
                    type="button"
                    className="demo-chip"
                    onClick={() => { setEmail(a.email); setPassword('ChangeMe@123'); }}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
