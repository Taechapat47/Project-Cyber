import React, { useState, useEffect } from 'react';
import { autoClassifyData, ClassificationLevels, getClassificationName } from '../lib/security';
import type { User } from '../lib/security';
import { encryptData } from '../lib/crypto';
import { Lock, Activity } from 'lucide-react';
import { supabase } from '../lib/supabase'; // เพิ่มการ Import Supabase

interface VaultProps {
  user: User;
  onSuccess: () => void;
}

export const Vault: React.FC<VaultProps> = ({ user, onSuccess }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [password, setPassword] = useState('');
  const [classification, setClassification] = useState<number>(ClassificationLevels.PUBLIC);
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [error, setError] = useState('');
  const [ownerId, setOwnerId] = useState('');

  // Auto-classify when content changes
  useEffect(() => {
    if (content.length > 0) {
      const detectedLevel = autoClassifyData(content);
      setClassification(detectedLevel);
    } else {
      setClassification(ClassificationLevels.PUBLIC);
    }
  }, [content]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !content.trim()) {
      setError('Title and content are required.');
      return;
    }

    if (classification >= ClassificationLevels.CONFIDENTIAL && !password) {
      setError('A master password is required to encrypt Confidential/Restricted data.');
      return;
    }

    setIsEncrypting(true);

    try {
      let finalContent = content;

      // เข้ารหัสข้อมูล ถ้าระดับความปลอดภัยคือ Confidential หรือ Restricted
      if (classification >= ClassificationLevels.CONFIDENTIAL) {
        finalContent = await encryptData(content, password);
      }

      // ตรวจสอบสิทธิ์และจัดการ ID ก่อนบันทึกลงฐานข้อมูล
      let patId = null;
      let docId = null;

      if (user.clearanceLevel === 1) {
        // ถ้าเป็นคนไข้สร้างบันทึกเอง (Level 1)
        patId = user.id;
      } else {
        // ถ้าเป็นพยาบาล/หมอ/ผู้อำนวยการสร้าง (Level 2-4)
        docId = user.id;
        if (ownerId.trim()) {
          patId = ownerId.trim(); // ใส่ ID ของคนไข้เป้าหมายถ้ามีการระบุ
        }
      }

      // บันทึกข้อมูลลง Supabase (ตาราง medical_records)
      const { error: insertError } = await supabase.from('medical_records').insert({
        title: title,
        description: finalContent,
        required_clearance: classification,
        patient_id: patId || null,
        doctor_id: docId || null
      });

      if (insertError) {
        console.error('Insert Error:', insertError);
        setError('Failed to save data. Please make sure the Patient ID is valid.');
        setIsEncrypting(false);
        return;
      }

      // Reset ฟอร์มเมื่อบันทึกสำเร็จ
      setTitle('');
      setContent('');
      setPassword('');
      setOwnerId('');
      onSuccess();

    } catch (err) {
      setError('Failed to encrypt or save data.');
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
            <div style={{ padding: '12px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', border: '1px solid var(--surface-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={16} color="var(--text-muted)" />
                {getClassificationName(classification as 1 | 2 | 3 | 4)}
              </span>
              <span className={`badge ${getBadgeClass(classification)}`}>
                Level {classification}
              </span>
            </div>
          </div>
        </div>

        {classification >= ClassificationLevels.CONFIDENTIAL && user.clearanceLevel > 1 && (
          <div className="form-group animate-fade-in">
            <label className="form-label">Patient ID (Optional - For Row-Level Security)</label>
            <input
              type="text"
              className="form-input"
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              placeholder="e.g. a1111111-aaaa-1111-aaaa-111111111111"
            />
            <p style={{ fontSize: '0.8rem', marginTop: '4px', color: 'var(--text-muted)' }}>
              If specified, this Patient can view the record even if they only have Level 1 clearance.
            </p>
          </div>
        )}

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
            {isEncrypting ? 'Encrypting & Saving...' : 'Secure & Save Data'}
          </button>
        </div>
      </form>
    </div>
  );
};