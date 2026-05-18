import React, { useState, useEffect } from 'react';
import { canReadData, ClassificationLevels, getClassificationName } from '../lib/security';
import type { User, DataAsset } from '../lib/security';
import { store } from '../lib/store';
import { decryptData } from '../lib/crypto';
import { Database, ShieldAlert, Key, EyeOff, Eye, User as UserIcon } from 'lucide-react';

import { useNavigate } from 'react-router-dom';

interface RecordsProps {
  user: User | null;
  viewType: 'doctor' | 'patient';
}

export const Records: React.FC<RecordsProps> = ({ user, viewType }) => {
  const [patientData, setPatientData] = useState<DataAsset[]>([]);
  const [doctorData, setDoctorData] = useState<DataAsset[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<DataAsset | null>(null);
  const [password, setPassword] = useState('');
  const [decryptedContent, setDecryptedContent] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isDecrypting, setIsDecrypting] = useState(false);
  const navigate = useNavigate();

  // Layer 1: MFA simulation state
  const [mfaCode, setMfaCode] = useState('');
  const [mfaVerified, setMfaVerified] = useState(false);

  useEffect(() => {
    const initializeMockData = async () => {
      const allData = store.getDataAssets();
      let hasChanges = false;

      // Auto-generate a general confidential record for Doctors to see
      if (!allData.some(d => d.title === 'Doctor Confidential Memo')) {
        const encryptedContent = await encryptData('Internal memo for doctors only: The new medical guidelines have been updated.', 'password123');
        const docRecord: DataAsset = {
          id: 'doc-memo-1',
          title: 'Doctor Confidential Memo',
          classificationLevel: ClassificationLevels.CONFIDENTIAL,
          content: encryptedContent,
          createdAt: Date.now()
        };
        store.saveDataAsset(docRecord);
        allData.push(docRecord);
        hasChanges = true;
      }

      // Auto-generate a patient record for the currently logged-in patient (Level 1)
      if (user && user.clearanceLevel === 1) {
        const hasOwnRecord = allData.some(d => d.ownerId === user.id);
        if (!hasOwnRecord) {
          const encryptedContent = await encryptData(`EHR Data for ${user.username}:\nBlood test normal.\nNext appointment in 2 months.`, 'password123');
          const myRecord: DataAsset = {
            id: `patient-rec-${user.id}`,
            title: `Patient Record: ${user.username}`,
            classificationLevel: ClassificationLevels.CONFIDENTIAL, // Level 3
            content: encryptedContent,
            createdAt: Date.now(),
            ownerId: user.id
          };
          store.saveDataAsset(myRecord);
          allData.push(myRecord);
          hasChanges = true;
        }
      }

      // Also generate a dummy patient record that belongs to someone else to prove they can't see it
      if (!allData.some(d => d.title === 'Patient Record: Mr. John (Other Patient)')) {
        const encryptedContent = await encryptData('EHR Data: High blood pressure.', 'password123');
        const otherPatient: DataAsset = {
          id: 'other-patient-1',
          title: 'Patient Record: Mr. John (Other Patient)',
          classificationLevel: ClassificationLevels.CONFIDENTIAL,
          content: encryptedContent,
          createdAt: Date.now(),
          ownerId: 'some-other-uuid-1234'
        };
        store.saveDataAsset(otherPatient);
        allData.push(otherPatient);
        hasChanges = true;
      }

      const accessibleData = allData.filter(item => canReadData(user, item));
      setPatientData(accessibleData.filter(item => item.ownerId || item.title.includes('Patient')));
      setDoctorData(accessibleData.filter(item => !item.ownerId && !item.title.includes('Patient')));
    };

    initializeMockData();
  }, [user]);

  const handleView = (asset: DataAsset) => {
    setSelectedAsset(asset);
    setDecryptedContent(null);
    setPassword('');
    setError('');
    setMfaCode('');
    setMfaVerified(false);

    // If plaintext (Level 1 or 2), show immediately
    if (asset.classificationLevel < ClassificationLevels.CONFIDENTIAL) {
      setDecryptedContent(asset.content);
      store.logAction(user ? user.id : 'GUEST', 'VIEW_PLAINTEXT', asset.id);
    } else {
      store.logAction(user ? user.id : 'GUEST', 'ATTEMPT_VIEW_ENCRYPTED', asset.id);
    }
  };

  const handleDecrypt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) return;

    // MFA Check for Confidential and Restricted (Level 3 and 4)
    if (selectedAsset.classificationLevel >= ClassificationLevels.CONFIDENTIAL && !mfaVerified) {
      if (mfaCode === '123456') {
        setMfaVerified(true);
        setError('');
      } else {
        setError('Invalid MFA Code. Hint: Use 123456');
        return;
      }
    }

    setIsDecrypting(true);
    setError('');

    try {
      const plaintext = await decryptData(selectedAsset.content, password);
      setDecryptedContent(plaintext);
      store.logAction(user ? user.id : 'GUEST', 'SUCCESSFUL_DECRYPTION', selectedAsset.id);
    } catch (err) {
      setError('Decryption failed. Incorrect master password.');
      store.logAction(user ? user.id : 'GUEST', 'FAILED_DECRYPTION', selectedAsset.id);
    } finally {
      setIsDecrypting(false);
    }
  };

  const getBadgeClass = (level: number) => {
    switch (level) {
      case 1: return 'badge-public';
      case 2: return 'badge-internal';
      case 3: return 'badge-confidential';
      case 4: return 'badge-restricted';
      default: return '';
    }
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '40px 20px', maxWidth: '1200px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div style={{ textAlign: 'left' }}>
          <h2>{viewType === 'doctor' ? '👨‍⚕️ Doctor Data' : '🧑 Patient Data'}</h2>
          <p style={{ color: 'var(--text-muted)' }}>Authenticated access portal for internal medical records and assets.</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/vault')} style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Database size={18} /> + Add New Record
        </button>
      </div>

      {/* Full-width Data List */}
      <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '20px', borderBottom: '1px solid var(--surface-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Database style={{ color: 'var(--accent-primary)' }} />
            <h2 style={{ margin: 0 }}>Accessible Assets</h2>
          </div>
          <p style={{ fontSize: '0.9rem', margin: 0 }}>
            {user ? (
              <>Max Clearance: <strong>Level {user.clearanceLevel}</strong></>
            ) : (
              <>Guest View</>
            )}
          </p>
        </div>

        {/* Render Table based on viewType */}
        <div style={{ padding: '0' }}>
          {viewType === 'doctor' && (
            <>
              {doctorData.length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No doctor data available.
                </div>
              ) : (
                <table className="data-table" style={{ margin: 0, width: '100%', border: 'none' }}>
                  <thead>
                    <tr>
                      <th style={{ paddingLeft: '20px' }}>ID</th>
                      <th>Title</th>
                      <th>Level</th>
                      <th>Created At</th>
                      <th style={{ textAlign: 'right', paddingRight: '20px' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doctorData.map((asset) => (
                      <tr key={asset.id}>
                        <td style={{ paddingLeft: '20px', color: 'var(--text-muted)' }}>{asset.id.slice(0, 8)}...</td>
                        <td style={{ fontWeight: '500' }}>{asset.title}</td>
                        <td>
                          <span className={`badge ${getBadgeClass(asset.classificationLevel)}`}>
                            {getClassificationName(asset.classificationLevel)}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-muted)' }}>{new Date(asset.createdAt).toLocaleDateString()}</td>
                        <td style={{ textAlign: 'right', paddingRight: '20px' }}>
                          <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }} onClick={() => handleView(asset)}>
                            <Eye size={14} /> View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}

          {viewType === 'patient' && (
            <>
              {patientData.length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No patient data available.
                </div>
              ) : (
                <table className="data-table" style={{ margin: 0, width: '100%', border: 'none' }}>
                  <thead>
                    <tr>
                      <th style={{ paddingLeft: '20px' }}>ID</th>
                      <th>Title</th>
                      <th>Level</th>
                      <th>Owner ID</th>
                      <th>Created At</th>
                      <th style={{ textAlign: 'right', paddingRight: '20px' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patientData.map((asset) => (
                      <tr key={asset.id}>
                        <td style={{ paddingLeft: '20px', color: 'var(--text-muted)' }}>{asset.id.slice(0, 8)}...</td>
                        <td style={{ fontWeight: '500' }}>{asset.title}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className={`badge ${getBadgeClass(asset.classificationLevel)}`}>
                              {getClassificationName(asset.classificationLevel)}
                            </span>
                            {asset.ownerId === user?.id && asset.classificationLevel >= ClassificationLevels.CONFIDENTIAL && (
                              <span style={{ fontSize: '0.75rem', color: 'var(--accent-warning)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <UserIcon size={12} /> Own
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-muted)' }}>{asset.ownerId || 'N/A'}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{new Date(asset.createdAt).toLocaleDateString()}</td>
                        <td style={{ textAlign: 'right', paddingRight: '20px' }}>
                          <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }} onClick={() => handleView(asset)}>
                            <Eye size={14} /> View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      </div>

      {/* Decryption/View Modal */}
      {selectedAsset && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '600px', padding: '32px', position: 'relative' }}>
            <button
              onClick={() => setSelectedAsset(null)}
              style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.5rem', lineHeight: 1 }}
            >
              &times;
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              {decryptedContent ? <Eye style={{ color: 'var(--accent-success)' }} size={24} /> : <EyeOff style={{ color: 'var(--text-muted)' }} size={24} />}
              <h2 style={{ margin: 0 }}>Secure Data Viewer</h2>
            </div>

            <h3 style={{ marginBottom: '8px' }}>{selectedAsset.title}</h3>
            <div style={{ marginBottom: '24px' }}>
              <span className={`badge ${getBadgeClass(selectedAsset.classificationLevel)}`}>
                {getClassificationName(selectedAsset.classificationLevel)}
              </span>
            </div>

            {error && (
              <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--accent-danger)', borderRadius: '8px', marginBottom: '20px', color: 'var(--accent-danger)' }}>
                {error}
              </div>
            )}

            {decryptedContent ? (
              <div style={{ padding: '20px', background: 'rgba(0,0,0,0.3)', borderRadius: '8px', border: '1px solid var(--surface-border)', fontFamily: 'monospace', whiteSpace: 'pre-wrap', lineHeight: '1.5', maxHeight: '400px', overflowY: 'auto' }}>
                {decryptedContent}
              </div>
            ) : (
              <form onSubmit={handleDecrypt} style={{ background: 'rgba(0,0,0,0.2)', padding: '24px', borderRadius: '8px', border: '1px solid var(--surface-border)' }}>
                <p style={{ marginBottom: '20px', color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                  This content is encrypted. Please provide your master password to unlock it.
                </p>

                {selectedAsset.classificationLevel >= ClassificationLevels.CONFIDENTIAL && !mfaVerified && (
                  <div className="form-group" style={{ background: 'rgba(239, 68, 68, 0.05)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)', marginBottom: '20px' }}>
                    <label className="form-label" style={{ color: 'var(--accent-danger)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem' }}>
                      <ShieldAlert size={16} /> Layer 1 MFA Verification
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Enter 6-digit MFA Code (Hint: 123456)"
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value)}
                      style={{ fontSize: '1.1rem', letterSpacing: '2px', textAlign: 'center' }}
                    />
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Key size={14} /> Master Password
                  </label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="Enter password..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '12px' }} disabled={isDecrypting}>
                  {isDecrypting ? 'Decrypting...' : 'Unlock Data'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
