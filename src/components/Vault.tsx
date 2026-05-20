import React, { useState, useEffect } from 'react';
import { autoClassifyData, ClassificationLevels, getClassificationName } from '../lib/security';
import type { User, DataAsset } from '../lib/security';
import { store } from '../lib/store';
import { ShieldAlert, FileSignature } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface VaultProps {
  user: User;
  onSuccess: () => void;
}

export const Vault: React.FC<VaultProps> = ({ user, onSuccess }) => {
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [patients, setPatients] = useState<any[]>([]);

  // Auto-classify based on content (ซ่อนไว้ทำงานเบื้องหลังสำหรับเก็บ Log)
  const classification = content.length > 0 ? autoClassifyData(content) : ClassificationLevels.PUBLIC;

  // ตรวจสอบสิทธิ์ (พยาบาล Level 2 ขึ้นไปถึงจะอัปเดตได้)
  if (user.clearanceLevel < ClassificationLevels.INTERNAL) {
    return (
      <div className="container animate-fade-in" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <div className="glass-panel" style={{ maxWidth: '500px', margin: '0 auto', padding: '60px 40px' }}>
          <ShieldAlert size={64} color="var(--accent-danger)" style={{ margin: '0 auto 24px', display: 'block' }} />
          <h2 style={{ color: 'var(--accent-danger)', marginBottom: '16px' }}>Access Denied</h2>
          <p style={{ fontSize: '1.1rem', marginBottom: '8px' }}>
            Updating patient records requires <strong>Level 2 (Nurse)</strong> clearance or higher.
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
    // ดึงแค่ข้อมูลคนไข้มาแสดงใน Dropdown
    const fetchPatients = async () => {
      const { data } = await supabase.from('patients').select('id, users(username)');
      if (data) setPatients(data);
    };
    fetchPatients();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    
    if (!content.trim()) {
      setError('Content is required.');
      return;
    }

    if (!selectedPatientId) {
      setError('Please select a patient.');
      return;
    }

    setIsSaving(true);

    try {
      // ทำการ UPDATE ข้อมูลอาการล่าสุด ไปทับคอลัมน์ medical_history ในตาราง patients โดยตรง
      const { error: supaError } = await supabase
        .from('patients')
        .update({
          medical_history: content.trim() 
        })
        .eq('id', selectedPatientId);

      if (supaError) {
        setError('Failed to update patient record: ' + supaError.message);
        setIsSaving(false);
        return;
      }

      // บันทึกลง Local Store เพื่อทำ Audit Log ของระบบโรงพยาบาล
      const asset: DataAsset = {
        id: Date.now().toString(),
        title: `Updated Medical History`,
        classificationLevel: classification as 1|2|3|4,
        content: content,
        createdAt: Date.now(),
        ownerId: selectedPatientId
      };

      store.saveDataAsset(asset);
      store.logAction(user.id, 'UPDATE_PATIENT_HISTORY', selectedPatientId);
      
      // ล้างข้อมูลฟอร์ม
      setContent('');
      setSelectedPatientId('');
      setSuccessMsg('Patient medical history updated successfully!');
      onSuccess();

      setTimeout(() => setSuccessMsg(''), 4000);
      
    } catch (err) {
      setError('An unexpected error occurred.');
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const getPatientName = (p: any) => Array.isArray(p.users) ? p.users[0]?.username : p.users?.username;

  return (
    <div className="glass-panel animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <FileSignature style={{ color: 'var(--accent-primary)' }} />
        <h2>Update Patient Medical History</h2>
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
        {/* เอาส่วน Classification ออก และปรับ Data Type ให้เต็มบรรทัด */}
        <div className="form-group">
          <label className="form-label">Data Type</label>
          <input 
            type="text" 
            className="form-input" 
            value="Medical History (อัปเดตอาการล่าสุด)" 
            disabled 
            style={{ background: 'rgba(0,0,0,0.03)', cursor: 'not-allowed' }}
          />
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
            <label className="form-label">Doctor (who updates this record)</label>
            <input 
              type="text" 
              className="form-input" 
              value={user?.username || 'Unknown User'} 
              disabled 
              style={{ background: 'rgba(0,0,0,0.03)', cursor: 'not-allowed', color: 'var(--text-main)', fontWeight: '500' }}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Patient Symptoms / Medical History (Overwrites existing data)</label>
          <textarea 
            className="form-textarea" 
            value={content} 
            onChange={(e) => setContent(e.target.value)} 
            placeholder="Type or paste the updated medical history or symptoms here..."
            style={{ minHeight: '150px' }}
          ></textarea>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? 'Updating...' : 'Update Medical History'}
          </button>
        </div>
      </form>
    </div>
  );
};