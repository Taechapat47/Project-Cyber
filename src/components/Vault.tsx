import React, { useState, useEffect } from 'react';
import { autoClassifyData, ClassificationLevels, getClassificationName } from '../lib/security';
import type { User, DataAsset } from '../lib/security';
import { encryptData } from '../lib/crypto';
import { store } from '../lib/store';
import { Lock, Activity, ShieldAlert } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface VaultProps {
  user: User;
  onSuccess: () => void;
}

export const Vault: React.FC<VaultProps> = ({ user, onSuccess }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [password, setPassword] = useState('');
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);

  // Auto-classify based on content
  const classification = content.length > 0 ? autoClassifyData(content) : ClassificationLevels.PUBLIC;

  if (user.clearanceLevel < ClassificationLevels.INTERNAL) {
    return (
      <div className="container animate-fade-in" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <div className="glass-panel" style={{ maxWidth: '500px', margin: '0 auto', padding: '60px 40px' }}>
          <ShieldAlert size={64} color="var(--accent-danger)" style={{ margin: '0 auto 24px', display: 'block' }} />
          <h2 style={{ color: 'var(--accent-danger)', marginBottom: '16px' }}>Access Denied</h2>
          <p style={{ fontSize: '1.1rem', marginBottom: '8px' }}>
            Adding records requires <strong>Level 2 (Nurse)</strong> clearance or higher.
          </p>
          <p style={{ color: 'var(--text-muted)' }}>
            Your current clearance: <span className="badge badge-public" style={{ marginLeft: '8px' }}>
              Level {user.clearanceLevel} ({getClassificationName(user.clearanceLevel)})
            </span>
          </p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    const fetchData = async () => {
      const [patientsRes, doctorsRes] = await Promise.all([
        supabase.from('patients').select('id, users(username)'),
        supabase.from('doctors').select('id, users(username)')
      ]);
      if (patientsRes.data) setPatients(patientsRes.data);
      if (doctorsRes.data) setDoctors(doctorsRes.data);
    };
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    
    if (!title.trim() || !content.trim()) {
      setError('Title and content are required.');
      return;
    }

    if (!selectedPatientId) {
      setError('Please select a patient.');
      return;
    }

    if (classification >= ClassificationLevels.CONFIDENTIAL && !password) {
      setError('A master password is required to encrypt Confidential/Restricted data.');
      return;
    }

    setIsEncrypting(true);

    try {
      let finalContent = content;
      
      // Encrypt if level 3 or 4
      if (classification >= ClassificationLevels.CONFIDENTIAL) {
        finalContent = await encryptData(content, password);
      }

      // Save to Supabase medical_records table
      const { error: supaError } = await supabase.from('medical_records').insert({
        patient_id: selectedPatientId,
        doctor_id: selectedDoctorId || null,
        title: title.trim(),
        description: finalContent,
        required_clearance: classification,
      });

      if (supaError) {
        setError('Failed to save to database: ' + supaError.message);
        setIsEncrypting(false);
        return;
      }

      // Also save to local store
      const asset: DataAsset = {
        id: Date.now().toString(),
        title,
        classificationLevel: classification as 1|2|3|4,
        content: finalContent,
        createdAt: Date.now(),
        ...(selectedPatientId ? { ownerId: selectedPatientId } : {})
      };

      store.saveDataAsset(asset);
      store.logAction(user.id, 'SAVE_DATA', asset.id);
      
      // Reset form
      setTitle('');
      setContent('');
      setPassword('');
      setSelectedPatientId('');
      setSelectedDoctorId('');
      setSuccessMsg('Record saved to Supabase successfully!');
      onSuccess();

      setTimeout(() => setSuccessMsg(''), 4000);
      
    } catch (err) {
      setError('Failed to encrypt data.');
      console.error(err);
    } finally {
      setIsEncrypting(false);
    }
  };

  const getBadgeClass = (level: number) => {
    switch (level) {
      case 1: return 'badge-public';
      case 2: return 'badge-internal';
      case 3: return 'badge-confidential';
      case 4: return 'badge-top-secret';
      default: return '';
    }
  };

  const getPatientName = (p: any) => Array.isArray(p.users) ? p.users[0]?.username : p.users?.username;
  const getDoctorName = (d: any) => Array.isArray(d.users) ? d.users[0]?.username : d.users?.username;

  return (
    <div className="glass-panel animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <Lock style={{ color: 'var(--accent-primary)' }} />
        <h2>Add to Vault</h2>
      </div>
      
      {error && (
        <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--accent-danger)', borderRadius: '8px', marginBottom: '20px', color: 'var(--accent-danger)' }}>
          {error}
        </div>
      )}

      {successMsg && (
        <div style={{ padding: '12px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--accent-success)', borderRadius: '8px', marginBottom: '20px', color: 'var(--accent-success)', fontWeight: 500 }}>
          ✅ {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid-cols-2">
          <div className="form-group">
            <label className="form-label">Document Title</label>
            <input 
              type="text" 
              className="form-input" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              placeholder="e.g. Q3 Financial Report"
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Classification (Auto-detected)</label>
            <div style={{ padding: '12px', background: 'rgba(0,0,0,0.03)', borderRadius: '8px', border: '1px solid var(--surface-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={16} color="var(--text-muted)" />
                {getClassificationName(classification as 1|2|3|4)}
              </span>
              <span className={`badge ${getBadgeClass(classification)}`}>
                Level {classification}
              </span>
            </div>
          </div>
        </div>

        <div className="grid-cols-2" style={{ marginTop: '8px' }}>
          <div className="form-group">
            <label className="form-label">Select Patient</label>
            <select className="form-input" value={selectedPatientId} onChange={(e) => setSelectedPatientId(e.target.value)} required>
              <option value="">-- Choose a Patient --</option>
              {patients.map(p => (
                <option key={p.id} value={p.id}>{getPatientName(p)} (ID: {p.id.slice(0, 8)})</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Doctor (who creates this record)</label>
            <select className="form-input" value={selectedDoctorId} onChange={(e) => setSelectedDoctorId(e.target.value)}>
              <option value="">-- Select Doctor --</option>
              {doctors.map(d => (
                <option key={d.id} value={d.id}>{getDoctorName(d)}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Sensitive Content</label>
          <textarea 
            className="form-textarea" 
            value={content} 
            onChange={(e) => setContent(e.target.value)} 
            placeholder="Type or paste the sensitive information here..."
          ></textarea>
        </div>

        {classification >= ClassificationLevels.CONFIDENTIAL && (
          <div className="form-group animate-fade-in" style={{ background: 'rgba(245, 158, 11, 0.05)', padding: '16px', borderRadius: '8px', border: '1px dashed var(--accent-warning)' }}>
            <label className="form-label" style={{ color: 'var(--accent-warning)' }}>
              <Lock size={14} style={{ display: 'inline', marginRight: '6px' }} />
              Encryption Password Required
            </label>
            <p style={{ fontSize: '0.85rem', marginBottom: '12px' }}>This data will be encrypted locally before saving. You will need this password to view it.</p>
            <input 
              type="password" 
              className="form-input" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              placeholder="Master Password"
            />
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
          <button type="submit" className="btn btn-primary" disabled={isEncrypting}>
            {isEncrypting ? 'Saving...' : 'Secure & Save Data'}
          </button>
        </div>
      </form>
    </div>
  );
};
