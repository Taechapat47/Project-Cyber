import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer style={{ 
      backgroundColor: '#1e293b', 
      color: '#cbd5e1', 
      padding: '40px 20px', 
      marginTop: 'auto',
      borderTop: '1px solid var(--surface-border)' 
    }}>
      <div className="container" style={{ padding: 0 }}>
        <div className="grid-cols-3" style={{ gap: '40px', alignItems: 'flex-start' }}>
          <div>
            <h3 style={{ color: 'white', marginBottom: '16px' }}>Pandemic Hospital</h3>
            <p style={{ fontSize: '0.9rem', lineHeight: '1.6' }}>
              Pioneering the future of healthcare through compassion, innovation, and uncompromising data security.
            </p>
          </div>
          <div>
            <h4 style={{ color: 'white', marginBottom: '16px', fontSize: '1.1rem' }}>Quick Links</h4>
            <ul style={{ listStyle: 'none', padding: 0, fontSize: '0.9rem', lineHeight: '2' }}>
              <li><a href="/about" style={{ color: 'inherit', textDecoration: 'none' }}>About Us</a></li>
              <li><a href="/consult" style={{ color: 'inherit', textDecoration: 'none' }}>Consult Doctor</a></li>
              <li><a href="/contact" style={{ color: 'inherit', textDecoration: 'none' }}>Contact Us</a></li>
            </ul>
          </div>
          <div>
            <h4 style={{ color: 'white', marginBottom: '16px', fontSize: '1.1rem' }}>Emergency</h4>
            <p style={{ fontSize: '0.9rem', color: 'var(--accent-danger)', fontWeight: 'bold' }}>
              Hotline: 1669
            </p>
            <p style={{ fontSize: '0.9rem', marginTop: '8px' }}>
              123 Healthcare Blvd.<br/>
              Bangkok, Thailand 10110
            </p>
          </div>
        </div>
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', marginTop: '40px', paddingTop: '20px', textAlign: 'center', fontSize: '0.8rem', color: '#94a3b8' }}>
          &copy; {new Date().getFullYear()} Pandemic Hospital. All rights reserved.
        </div>
      </div>
    </footer>
  );
};
