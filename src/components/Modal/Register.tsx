import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { store } from '../../lib/store';
import { hashPassword } from '../../lib/crypto';
import { ShieldAlert, Loader2 } from 'lucide-react';

interface RegisterProps {
  onSwitchToLogin: () => void;
  onClose: () => void;
}

export const Register: React.FC<RegisterProps> = ({ onSwitchToLogin, onClose }) => {
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Helper to determine clearance level based on email
  const determineClearanceLevel = (emailAddress: string): number => {
    const parts = emailAddress.toLowerCase().split('@');
    if (parts.length !== 2) return 0;

    const prefix = parts[0];
    const domain = parts[1];

    if (domain === 'pdm.co.th') {
      if (prefix.startsWith('director')) return 4;
      if (prefix.startsWith('dr.') || prefix.startsWith('doctor')) return 3;
      if (prefix.startsWith('nurse')) return 2;
      return 2; // Default for pdm.co.th if no specific prefix is Nurse or maybe just return 2? I will set default staff to Nurse (2)
    }

    // Any other email domain is a Patient/Guest
    return 1;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim() || !firstName.trim() || !lastName.trim()) {
      setError('Please fill out all fields.');
      return;
    }

    const assignedLevel = determineClearanceLevel(email);

    if (assignedLevel === 0) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);

    // 1. Check if email already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (existingUser) {
      setLoading(false);
      setError('Email already exists.');
      return;
    }

    // Combine first and last name for username
    const fullName = `${firstName.trim()} ${lastName.trim()}`;

    const hashedPassword = await hashPassword(password);

    // 2. Insert new user into the custom 'users' table
    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert({
        email: email,
        username: fullName,
        password: hashedPassword,
        clearance_level: assignedLevel
      })
      .select()
      .single();

    if (insertError) {
      setLoading(false);
      setError(insertError.message);
      return;
    }

    // 3. Insert into patients or doctors table
    if (newUser) {
      if (assignedLevel === 1) {
        await supabase.from('patients').insert({ id: newUser.id });
      } else {
        await supabase.from('doctors').insert({ 
          id: newUser.id,
          specialty: 'General Practice' // default value
        });
      }

      setLoading(false);
      store.logAction(newUser.id, 'REGISTER', newUser.email);
      alert('Registration successful! Please log in with your new account.');
      onSwitchToLogin();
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
        <h2>Create Account</h2>
        <p>Register to access the system</p>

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
              placeholder="Your Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="off"
            />
          </div>

          <div className="form-group" style={{ marginTop: '15px' }}>
            <label className="form-label">First Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="Your First Name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
              autoComplete="off"
            />
          </div>

          <div className="form-group" style={{ marginTop: '15px' }}>
            <label className="form-label">Last Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="Your Last Name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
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

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '20px', display: 'flex', justifyContent: 'center', alignItems: 'center' }} disabled={loading}>
            {loading ? <Loader2 className="animate-spin" size={20} /> : 'Register'}
          </button>
        </form>

        <div style={{ marginTop: '20px', fontSize: '0.9rem' }}>
          <p>
            Already have an account?{' '}
            <button
              type="button"
              onClick={onSwitchToLogin}
              style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', cursor: 'pointer', textDecoration: 'underline' }}
            >
              Login here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
