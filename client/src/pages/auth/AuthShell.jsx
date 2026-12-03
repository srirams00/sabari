export function AuthShell({ eyebrow, headline, description, bullets = [], children }) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <div>
          <span className="eyebrow" style={{ color: 'var(--accent)' }}>
            {eyebrow}
          </span>
          <h1
            className="editorial-uppercase"
            style={{
              fontSize: 'clamp(2rem, 3.6vw, 3rem)',
              margin: '14px 0 18px',
            }}
          >
            {headline}
          </h1>
          <p style={{ color: '#D3CEC7', maxWidth: 420, lineHeight: 1.7 }}>
            {description}
          </p>
        </div>

        <div style={{ borderTop: '1px solid rgba(222,221,217,0.2)', paddingTop: '24px' }}>
          {bullets.length > 0 && (
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
              {bullets.map((b) => (
                <li key={b} style={{ color: '#E3E0DB', fontSize: '0.9rem' }}>
                  <span style={{ color: 'var(--accent)', marginRight: '8px' }}>—</span>
                  {b}
                </li>
              ))}
            </ul>
          )}
          <p style={{ fontSize: '0.75rem', color: '#B4AFA9' }}>
            Frontend Demo Notice: Mock authentication is active for demonstration
            purposes. Full JWT and password hashing will be handled by the Node.js
            + Express.js + SQLite backend.
          </p>
        </div>
      </aside>

      <div className="auth-form-container">
        <div className="auth-card">{children}</div>
      </div>
    </div>
  );
}
