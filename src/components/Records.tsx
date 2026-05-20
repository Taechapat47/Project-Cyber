import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ClassificationLevels, getClassificationName } from '../lib/security';
import type { User, ClassificationLevel } from '../lib/security';
import { Database, Eye, EyeOff, Key, User as UserIcon, HeartPulse } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { store } from '../lib/store';
import { MfaAuthenticator } from './MfaAuthenticator';

const formatDate = (dateStr: string) => {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
};

// Interface for doctors
interface DoctorProfile {
  id: string;
  username: string;
  specialty: string;
  license_number: string;
  phone: string;
  clearance_level: ClassificationLevel;
}

// Interface for patients
interface PatientProfile {
  id: string;
  username: string;
  date_of_birth: string;
  gender: string;
  blood_type: string;
  medical_history: string;
  appointments: string;
  emergency_contact: string;
  clearance_level: ClassificationLevel;
}

interface RecordsProps {
  user: User | null;
  viewType: 'doctor' | 'patient';
}

export const Records: React.FC<RecordsProps> = ({ user, viewType }) => {
  const [doctorList, setDoctorList] = useState<DoctorProfile[]>([]);
  const [patientList, setPatientList] = useState<PatientProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedDoctor, setSelectedDoctor] = useState<DoctorProfile | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<PatientProfile | null>(null);

  // Security States
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [mfaVerified, setMfaVerified] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchSupabaseData = async () => {
      if (!user) return;

      try {
        if (viewType === 'patient') {
          const { data, error } = await supabase
            .from('patients')
            .select(`
              id,
              date_of_birth,
              gender,
              blood_type,
              medical_history,
              appointments,
              emergency_contact,
              users (
                username,
                clearance_level
              )
            `);

          if (error) throw error;

          if (data) {
            let formattedPatients: PatientProfile[] = data.map((pat: any) => {
              let patName = 'Unknown';
              let patLevel = 1;

              if (pat.users) {
                const userObj = Array.isArray(pat.users) ? pat.users[0] : pat.users;
                patName = userObj?.username || 'Unknown';
                patLevel = userObj?.clearance_level || 1;
              }

              return {
                id: pat.id,
                username: patName,
                date_of_birth: pat.date_of_birth,
                gender: pat.gender,
                blood_type: pat.blood_type,
                medical_history: pat.medical_history || '',
                appointments: pat.appointments || '',
                emergency_contact: pat.emergency_contact,
                clearance_level: patLevel as ClassificationLevel
              };
            });

            if (user.clearanceLevel === 1) {
              formattedPatients = formattedPatients.filter(item => item.id === user.id);
            }

            setPatientList(formattedPatients);
          }
        } else if (viewType === 'doctor') {
          const { data, error } = await supabase
            .from('doctors')
            .select(`
              id,
              specialty,
              license_number,
              phone,
              users (
                username,
                clearance_level
              )
            `);

          if (error) throw error;

          if (data) {
            const formattedDoctors: DoctorProfile[] = data.map((doc: any) => {
              let docName = 'Unknown';
              let docLevel = 1;

              if (doc.users) {
                const userObj = Array.isArray(doc.users) ? doc.users[0] : doc.users;
                docName = userObj?.username || 'Unknown';
                docLevel = userObj?.clearance_level || 1;
              }

              return {
                id: doc.id,
                username: docName,
                specialty: doc.specialty,
                license_number: doc.license_number,
                phone: doc.phone,
                clearance_level: docLevel as ClassificationLevel
              };
            });

            setDoctorList(formattedDoctors);
          }
        }
      } catch (err) {
        console.error('Error fetching records from Supabase:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSupabaseData();
  }, [user, viewType]);

  // Security handling functions
  const resetSecurityState = (level: number) => {
    setPassword('');
    setError('');
    setMfaVerified(false);
    setIsDecrypting(false);

    // If clearance is below Confidential, unlock immediately
    if (level < ClassificationLevels.CONFIDENTIAL) {
      setIsUnlocked(true);
    } else {
      setIsUnlocked(false);
    }
  };

  const handleViewDoctor = (doc: DoctorProfile) => {
    setSelectedDoctor(doc);
    setSelectedPatient(null);
    resetSecurityState(doc.clearance_level);
    if (user) store.logAction(user.id, 'VIEW_DOCTOR', doc.id);
  };

  const handleViewPatient = (pat: PatientProfile) => {
    setSelectedPatient(pat);
    setSelectedDoctor(null);
    resetSecurityState(pat.clearance_level);
    if (user) store.logAction(user.id, 'VIEW_PATIENT', pat.id);
  };

  const handleDecrypt = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetLevel = selectedDoctor ? selectedDoctor.clearance_level : selectedPatient ? selectedPatient.clearance_level : 0;
    const targetId = selectedDoctor ? selectedDoctor.id : selectedPatient ? selectedPatient.id : '';

    // MFA is handled by MfaAuthenticator component now — skip if already verified
    if (targetLevel >= ClassificationLevels.CONFIDENTIAL && !mfaVerified) {
      return; // Should not reach here — MFA component handles verification first
    }

    setIsDecrypting(true);
    setError('');

    // Simulated decryption delay
    setTimeout(() => {
      setIsUnlocked(true);
      setIsDecrypting(false);
      if (user) store.logAction(user.id, 'DECRYPT_RECORD', targetId);
    }, 600);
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

  // Field-level RBAC: Nurse (Level 2) = basic data only, Doctor (Level 3+) = full data
  const canSeeDeepData = (user?.clearanceLevel ?? 0) >= ClassificationLevels.CONFIDENTIAL;

  const canSeePatientDeepData = (patId: string) => {
    return canSeeDeepData || user?.id === patId;
  };

  const renderPatientTable = () => (
    <table className="data-table" style={{ margin: 0, width: '100%', border: 'none' }}>
      <thead>
        <tr>
          <th style={{ paddingLeft: '20px' }}>ID</th>
          <th>Name - Surname</th>
          <th>Date of Birth</th>
          <th>Gender</th>
          <th>Blood Type</th>
          {canSeeDeepData && <th>Emergency Contact</th>}
          <th style={{ textAlign: 'right', paddingRight: '20px' }}>Action</th>
        </tr>
      </thead>
      <tbody>
        {patientList.map((pat) => (
          <tr key={pat.id}>
            <td style={{ paddingLeft: '20px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{pat.id.slice(0, 8)}...</td>
            <td style={{ fontWeight: '500' }}>
              {pat.username}
              {pat.id === user?.id && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginLeft: '8px', fontSize: '0.75rem', color: 'var(--accent-warning)' }}>
                  <UserIcon size={12} /> Own
                </span>
              )}
            </td>
            <td>{formatDate(pat.date_of_birth)}</td>
            <td>{pat.gender}</td>
            <td><span style={{ color: 'var(--accent-danger)', fontWeight: 'bold' }}>{pat.blood_type}</span></td>
            {canSeeDeepData && <td>{pat.emergency_contact}</td>}
            <td style={{ textAlign: 'right', paddingRight: '20px' }}>
              <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }} onClick={() => handleViewPatient(pat)}>
                <Eye size={14} /> View Details
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const renderDoctorTable = () => (
    <table className="data-table" style={{ margin: 0, width: '100%', border: 'none' }}>
      <thead>
        <tr>
          <th style={{ paddingLeft: '20px' }}>ID</th>
          <th>Name - Surname</th>
          <th>Specialty</th>
          {canSeeDeepData && <th>License Number</th>}
          {canSeeDeepData && <th>Phone</th>}
          <th>Level</th>
          <th style={{ textAlign: 'right', paddingRight: '20px' }}>Action</th>
        </tr>
      </thead>
      <tbody>
        {doctorList.map((doc) => (
          <tr key={doc.id}>
            <td style={{ paddingLeft: '20px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{doc.id.slice(0, 8)}...</td>
            <td style={{ fontWeight: '500' }}>{doc.username}</td>
            <td>{doc.specialty}</td>
            {canSeeDeepData && <td>{doc.license_number}</td>}
            {canSeeDeepData && <td>{doc.phone}</td>}
            <td>
              <span className={`badge ${getBadgeClass(doc.clearance_level)}`}>
                {getClassificationName(doc.clearance_level)}
              </span>
            </td>
            <td style={{ textAlign: 'right', paddingRight: '20px' }}>
              <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }} onClick={() => handleViewDoctor(doc)}>
                <Eye size={14} /> View Details
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className="container animate-fade-in" style={{ padding: '40px 20px', maxWidth: '1200px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div style={{ textAlign: 'left' }}>
          <h2>{viewType === 'doctor' ? '👨‍⚕️ Doctor Data' : '🧑 Patient Data'}</h2>
          <p style={{ color: 'var(--text-muted)' }}>
            {viewType === 'doctor' ? 'View public information of hospital staff.' : 'Access patient records. Clearance level affects data visibility.'}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/vault')} style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Database size={18} /> + Add New Record
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '20px', borderBottom: '1px solid var(--surface-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Database style={{ color: 'var(--accent-primary)' }} />
            <h2 style={{ margin: 0 }}>{viewType === 'doctor' ? 'Doctors Directory' : 'Patients Directory'}</h2>
          </div>
          <p style={{ fontSize: '0.9rem', margin: 0 }}>
            {user ? (
              <>Max Clearance: <strong>Level {user.clearanceLevel}</strong></>
            ) : (
              <>Guest View</>
            )}
          </p>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px' }}>
            <div className="animate-spin" style={{
              width: '40px', height: '40px', borderRadius: '50%', border: '3px solid var(--surface-border)', borderTopColor: 'var(--accent-primary)', marginBottom: '16px'
            }}></div>
            <p style={{ color: 'var(--text-muted)' }}>Loading records...</p>
          </div>
        ) : (
          <div style={{ padding: '0' }}>
            {viewType === 'doctor' && (
              doctorList.length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No doctor data available.</div>
              ) : renderDoctorTable()
            )}

            {viewType === 'patient' && (
              patientList.length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No patient data available.</div>
              ) : renderPatientTable()
            )}
          </div>
        )}
      </div>

      {/* ---------------- Doctor Modal ---------------- */}
      {selectedDoctor && createPortal(
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100000, padding: '20px'
        }}>
          <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '500px', padding: '32px', position: 'relative' }}>
            <button onClick={() => setSelectedDoctor(null)} style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.5rem', lineHeight: 1 }}>
              &times;
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              {isUnlocked ? <UserIcon style={{ color: 'var(--accent-primary)' }} size={24} /> : <EyeOff style={{ color: 'var(--text-muted)' }} size={24} />}
              <h2 style={{ margin: 0 }}>{isUnlocked ? 'Doctor Profile' : 'Secure Data Viewer'}</h2>
            </div>

            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ marginBottom: '8px', fontSize: '1.4rem' }}>{selectedDoctor.username}</h3>
              <span className={`badge ${getBadgeClass(selectedDoctor.clearance_level)}`}>
                {getClassificationName(selectedDoctor.clearance_level)}
              </span>
            </div>

            {error && (
              <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--accent-danger)', borderRadius: '8px', marginBottom: '20px', color: 'var(--accent-danger)' }}>
                {error}
              </div>
            )}

            {isUnlocked ? (
              <div style={{ background: 'rgba(0,0,0,0.2)', padding: '20px', borderRadius: '8px', border: '1px solid var(--surface-border)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <strong style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>System ID</strong>
                    <div style={{ fontFamily: 'monospace' }}>{selectedDoctor.id}</div>
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Specialty</strong>
                    <div>{selectedDoctor.specialty}</div>
                  </div>
                  {canSeeDeepData ? (
                    <>
                      <div>
                        <strong style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>License Number</strong>
                        <div>{selectedDoctor.license_number}</div>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Contact Phone</strong>
                        <div>{selectedDoctor.phone}</div>
                      </div>
                    </>
                  ) : (
                    <div style={{ padding: '12px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '8px', color: 'var(--accent-warning)', fontSize: '0.9rem' }}>
                      🔒 License and contact details require Level 3+ (Doctor) clearance.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleDecrypt} style={{ background: 'rgba(0,0,0,0.2)', padding: '24px', borderRadius: '8px', border: '1px solid var(--surface-border)' }}>
                <p style={{ marginBottom: '20px', color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                  This content is classified. Please verify your identity to unlock it.
                </p>

                {selectedDoctor.clearance_level >= ClassificationLevels.CONFIDENTIAL && !mfaVerified && (
                  <div style={{ marginBottom: '20px' }}>
                    <MfaAuthenticator
                      userId={user?.id ?? ''}
                      onVerified={() => {
                        setMfaVerified(true);
                        setError('');
                        if (user) store.logAction(user.id, 'MFA_VERIFIED', selectedDoctor.id);
                      }}
                      onFailed={() => {
                        if (user) store.logAction(user.id, 'MFA_FAILED', selectedDoctor.id);
                      }}
                    />
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Key size={14} /> Master Password</label>
                  <input type="password" className="form-input" placeholder="Enter password..." value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '12px' }} disabled={isDecrypting}>
                  {isDecrypting ? 'Decrypting...' : 'Unlock Data'}
                </button>
              </form>
            )}
          </div>
        </div>
      , document.body)}

      {/* ---------------- Patient Modal ---------------- */}
      {selectedPatient && createPortal(
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100000, padding: '20px'
        }}>
          <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '600px', padding: '32px', position: 'relative' }}>
            <button onClick={() => setSelectedPatient(null)} style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.5rem', lineHeight: 1 }}>
              &times;
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              {isUnlocked ? <HeartPulse style={{ color: 'var(--accent-primary)' }} size={24} /> : <EyeOff style={{ color: 'var(--text-muted)' }} size={24} />}
              <h2 style={{ margin: 0 }}>{isUnlocked ? 'Patient Profile' : 'Secure Data Viewer'}</h2>
            </div>

            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ marginBottom: '8px', fontSize: '1.4rem' }}>{selectedPatient.username}</h3>
              <span className={`badge ${getBadgeClass(selectedPatient.clearance_level)}`}>
                {getClassificationName(selectedPatient.clearance_level)}
              </span>
            </div>

            {error && (
              <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--accent-danger)', borderRadius: '8px', marginBottom: '20px', color: 'var(--accent-danger)' }}>
                {error}
              </div>
            )}

            {isUnlocked ? (
              <div style={{ background: 'rgba(0,0,0,0.2)', padding: '20px', borderRadius: '8px', border: '1px solid var(--surface-border)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <strong style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Date of Birth</strong>
                    <div>{formatDate(selectedPatient.date_of_birth)}</div>
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Gender</strong>
                    <div>{selectedPatient.gender}</div>
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Blood Type</strong>
                    <div style={{ color: 'var(--accent-danger)', fontWeight: 'bold' }}>{selectedPatient.blood_type}</div>
                  </div>
                  {canSeePatientDeepData(selectedPatient.id) && (
                    <div>
                      <strong style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Emergency Contact</strong>
                      <div>{selectedPatient.emergency_contact}</div>
                    </div>
                  )}
                </div>
                {canSeePatientDeepData(selectedPatient.id) ? (
                  <>
                    <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '16px' }}>
                      <strong style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Medical History</strong>
                      <div style={{ marginTop: '8px', lineHeight: '1.5', padding: '12px', background: 'rgba(0,0,0,0.1)', borderRadius: '6px' }}>
                        {selectedPatient.medical_history || 'No recorded medical history.'}
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '16px', marginTop: '16px' }}>
                      <strong style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Appointments</strong>
                      <div style={{ marginTop: '8px', lineHeight: '1.5', padding: '12px', background: 'rgba(0,0,0,0.1)', borderRadius: '6px', whiteSpace: 'pre-wrap' }}>
                        {selectedPatient.appointments || 'No appointments scheduled.'}
                      </div>
                    </div>
                  </>
                ) : (
                  <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '16px' }}>
                    <div style={{ padding: '12px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '8px', color: 'var(--accent-warning)', fontSize: '0.9rem' }}>
                      🔒 Medical history and emergency contact require Level 3+ (Doctor) clearance.
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleDecrypt} style={{ background: 'rgba(0,0,0,0.2)', padding: '24px', borderRadius: '8px', border: '1px solid var(--surface-border)' }}>
                <p style={{ marginBottom: '20px', color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                  This content is classified. Please verify your identity to unlock it.
                </p>

                {selectedPatient.clearance_level >= ClassificationLevels.CONFIDENTIAL && !mfaVerified && (
                  <div style={{ marginBottom: '20px' }}>
                    <MfaAuthenticator
                      userId={user?.id ?? ''}
                      onVerified={() => {
                        setMfaVerified(true);
                        setError('');
                        if (user) store.logAction(user.id, 'MFA_VERIFIED', selectedPatient.id);
                      }}
                      onFailed={() => {
                        if (user) store.logAction(user.id, 'MFA_FAILED', selectedPatient.id);
                      }}
                    />
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Key size={14} /> Master Password</label>
                  <input type="password" className="form-input" placeholder="Enter password..." value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '12px' }} disabled={isDecrypting}>
                  {isDecrypting ? 'Decrypting...' : 'Unlock Data'}
                </button>
              </form>
            )}
          </div>
        </div>
      , document.body)}
    </div>
  );
};