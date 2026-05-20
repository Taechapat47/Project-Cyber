import React, { useState, useEffect } from 'react';
import { ShieldAlert, Timer, Copy, Check } from 'lucide-react';
import { generateTOTP, verifyTOTP, getTimeRemaining } from '../lib/totp';

interface MfaAuthenticatorProps {
  userId?: string;
  onVerified: () => void;
  onFailed: () => void;
}

export const MfaAuthenticator: React.FC<MfaAuthenticatorProps> = ({ userId, onVerified, onFailed }) => {
  const [mfaCode, setMfaCode] = useState('');
  const [currentTOTP, setCurrentTOTP] = useState(generateTOTP());
  const [timeRemaining, setTimeRemaining] = useState(getTimeRemaining());
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const displayUserId = userId ? `Verifying user ${userId.slice(0, 6)}...` : 'Verifying user identity';

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeRemaining(getTimeRemaining());
      setCurrentTOTP(generateTOTP());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleVerify = () => {
    if (verifyTOTP(mfaCode)) {
      setError('');
      onVerified();
    } else {
      setError('Invalid code. Please check the authenticator and try again.');
      onFailed();
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(currentTOTP);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const progressPercent = (timeRemaining / 30) * 100;

  return (
    <div style={{ background: 'rgba(239, 68, 68, 0.05)', padding: '20px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
      <label style={{ color: 'var(--accent-danger)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 600, marginBottom: '16px' }}>
        <ShieldAlert size={18} /> Multi-Factor Authentication (TOTP)
      </label>
      <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '16px' }}>{displayUserId}</div>

      {/* Simulated Authenticator Display */}
      <div style={{
        background: 'linear-gradient(135deg, #1e293b, #0f172a)',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '16px',
        color: 'white',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '1px' }}>
          Pandemic Hospital Authenticator
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '12px' }}>
          <span style={{
            fontSize: '2rem',
            fontFamily: 'monospace',
            fontWeight: 700,
            letterSpacing: '6px',
            color: timeRemaining <= 5 ? '#ef4444' : '#22d3ee',
            transition: 'color 0.3s',
          }}>
            {currentTOTP.slice(0, 3)} {currentTOTP.slice(3)}
          </span>
          <button
            onClick={handleCopy}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '6px',
              padding: '6px',
              cursor: 'pointer',
              color: copied ? '#22d3ee' : '#94a3b8',
              transition: 'all 0.2s',
            }}
            title="Copy code"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>
        {/* Timer bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
          <Timer size={14} color="#94a3b8" />
          <div style={{
            width: '120px',
            height: '4px',
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '2px',
            overflow: 'hidden',
          }}>
            <div style={{
              width: `${progressPercent}%`,
              height: '100%',
              background: timeRemaining <= 5 ? '#ef4444' : '#22d3ee',
              borderRadius: '2px',
              transition: 'width 1s linear, background 0.3s',
            }} />
          </div>
          <span style={{
            fontSize: '0.8rem',
            fontFamily: 'monospace',
            color: timeRemaining <= 5 ? '#ef4444' : '#94a3b8',
            minWidth: '24px',
          }}>
            {timeRemaining}s
          </span>
        </div>
      </div>

      {/* Input field */}
      <input
        type="text"
        className="form-input"
        placeholder="Enter 6-digit code from above"
        value={mfaCode}
        onChange={(e) => {
          const val = e.target.value.replace(/\D/g, '').slice(0, 6);
          setMfaCode(val);
        }}
        style={{ fontSize: '1.2rem', letterSpacing: '4px', textAlign: 'center', marginBottom: '8px' }}
        maxLength={6}
        onKeyDown={(e) => { if (e.key === 'Enter' && mfaCode.length === 6) handleVerify(); }}
      />

      {error && (
        <div style={{ color: 'var(--accent-danger)', fontSize: '0.85rem', marginBottom: '8px' }}>
          {error}
        </div>
      )}

      <button
        onClick={handleVerify}
        className="btn btn-primary"
        style={{ width: '100%', backgroundColor: 'var(--accent-danger)', borderColor: 'var(--accent-danger)' }}
        disabled={mfaCode.length !== 6}
      >
        Verify MFA Code
      </button>

      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '12px', textAlign: 'center' }}>
        This is a TOTP simulation. Code refreshes every 30 seconds.
      </p>
    </div>
  );
};
