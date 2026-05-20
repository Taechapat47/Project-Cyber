import React, { useState, useEffect } from 'react';
import { verifyTOTP, getTimeRemaining } from '../lib/totp';
import { Loader2, AlertCircle } from 'lucide-react';

interface MfaAuthenticatorProps {
  onVerified: () => void;
  onFailed?: () => void;
}

export const MfaAuthenticator: React.FC<MfaAuthenticatorProps> = ({ onVerified, onFailed }) => {
  const [code, setCode] = useState('');
  const [timeLeft, setTimeLeft] = useState(getTimeRemaining());
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft(getTimeRemaining());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsVerifying(true);
    setError('');

    const isValid = verifyTOTP(code.trim());
    if (isValid) {
      onVerified();
    } else {
      setError('Invalid verification code. Please try again.');
      if (onFailed) onFailed();
    }

    setIsVerifying(false);
  };

  return (
    <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(0,0,0,0.04)', border: '1px solid var(--surface-border)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div>
          <strong>Step 1: Enter your MFA code</strong>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Use the current 6-digit code for secure verification.
          </p>
        </div>
        <div style={{ fontFamily: 'monospace', fontSize: '1rem', color: 'var(--accent-primary)' }}>
          {timeLeft}s
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px' }}>
        <div className="form-group">
          <label className="form-label">MFA Code</label>
          <input
            type="text"
            className="form-input"
            placeholder="Enter 6-digit code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={6}
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="\\d{6}"
          />
        </div>

        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-danger)' }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <button type="submit" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }} disabled={isVerifying}>
          {isVerifying ? <><Loader2 size={16} className="animate-spin" /> Verifying...</> : 'Verify Code'}
        </button>

        <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Your current code is generated automatically using the hospital MFA simulator.
        </div>
      </form>
    </div>
  );
};