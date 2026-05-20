import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div className="container animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center' }}>
      <AlertTriangle size={64} color="var(--accent-danger)" style={{ marginBottom: '24px' }} />
      <h1 style={{ fontSize: '3rem', marginBottom: '16px', color: 'var(--text-main)' }}>404</h1>
      <h2 style={{ fontSize: '1.5rem', marginBottom: '16px', color: 'var(--text-muted)' }}>Page Not Found</h2>
      <p style={{ maxWidth: '400px', marginBottom: '32px', color: 'var(--text-muted)' }}>
        The page you are looking for doesn't exist or has been moved.
      </p>
      <Link to="/" className="btn btn-primary" style={{ textDecoration: 'none' }}>
        Return to Dashboard
      </Link>
    </div>
  );
};
