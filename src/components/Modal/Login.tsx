import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { store } from '../../lib/store';
import { hashPassword } from '../../lib/crypto';
import { ShieldAlert, Loader2 } from 'lucide-react';

interface LoginProps {
  onSwitchToRegister: () => void;
  onClose: () => void;
  onLoginSuccess?: (user: any) => void;
}

export const Login: React.FC<LoginProps> = ({ onSwitchToRegister, onClose, onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);

    setLoading(true);

    const hashedPassword = await hashPassword(password);
    console.log('[Login] Attempting login for:', email);
    console.log('[Login] Hashed password:', hashedPassword);

    // Query custom 'users' table
    const { data: user, error: dbError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .eq('password', hashedPassword)
      .maybeSingle();

    setLoading(false);

    console.log('[Login] Supabase response →', { user, dbError });

    if (dbError) {
      console.error('[Login] DB error:', dbError);
      setError(dbError.message);
      setPassword('');
      store.logAction('GUEST', 'LOGIN_FAILED', email);
    } else if (!user) {
      console.warn('[Login] No matching user (email/password incorrect)');
      setError('Invalid email or password.');
      setPassword('');
      store.logAction('GUEST', 'LOGIN_FAILED', email);
    } else {
      const userObj = {
        id: user.id,
        username: user.username,
        password: user.password,
        clearanceLevel: user.clearance_level
      };
      console.log('[Login] ✅ Login success. user.id =', user.id, '| clearance_level =', user.clearance_level);
      console.log('[Login] Session object saved to localStorage:', userObj);
      // Save session locally
      store.login(userObj);
      store.logAction(user.id, 'LOGIN', user.username);
      // Navigate to dashboard and refresh state
      if (onLoginSuccess) {
        onLoginSuccess(userObj);
      } else {
        window.location.href = '/';
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '20px', backgroundColor: 'rgba(0, 0, 0, 0.6)', backdropFilter: 'blur(4px)' }}>
      <div className="glass-panel" style={{ maxWidth: '400px', width: '100%', textAlign: 'center', position: 'relative' }}>
        <button 
          onClick={onClose}
          style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
        >
          ✕
        </button>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
          <ShieldAlert style={{ width: '48px', height: '48px', color: 'var(--accent-primary)' }} />
        </div>
        <h2>Login</h2>
        <p>Authenticate to access the system</p>

        {error && (
          <div style={{ backgroundColor: 'rgba(255, 68, 68, 0.1)', color: '#ff4444', padding: '10px', borderRadius: '4px', marginTop: '10px', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ textAlign: 'left', marginTop: '20px' }} autoComplete="off">
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-input"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="off"
            />
          </div>

          <div className="form-group" style={{ marginTop: '15px' }}>
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
            <button 
              type="button" 
              onClick={() => alert('Password recovery link has been sent to your email (Mock flow).')}
              style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.85rem', cursor: 'pointer', textDecoration: 'underline' }}
            >
              Forgot Password?
            </button>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '20px', display: 'flex', justifyContent: 'center', alignItems: 'center' }} disabled={loading}>
            {loading ? <Loader2 className="animate-spin" size={20} /> : 'Login'}
          </button>
        </form>

        <div style={{ marginTop: '20px', fontSize: '0.9rem' }}>
          <p>
            Don't have an account?{' '}
            <button
              type="button"
              onClick={onSwitchToRegister}
              style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', cursor: 'pointer', textDecoration: 'underline' }}
            >
              Register here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

