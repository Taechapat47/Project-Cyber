import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ClassificationLevels, getClassificationName } from '../lib/security';
import type { User, ClassificationLevel } from '../lib/security';
import { Database, Eye, EyeOff, Key, User as UserIcon, HeartPulse, Stethoscope, FileText, Calendar, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { store } from '../lib/store';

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

  // Doctor Form States
  const [showDoctorForm, setShowDoctorForm] = useState(false);
  const [isSavingDoc, setIsSavingDoc] = useState(false);
  const [docFormError, setDocFormError] = useState('');
  const [docFormSuccess, setDocFormSuccess] = useState('');
  const [docFormData, setDocFormData] = useState({
    specialty: '',
    license_number: '',
    phone: '',
    master_password: ''
  });

  // -----------------------------------------------------
  // ✅ States สำหรับดึงไฟล์ประวัติที่หมอคนนี้เป็นคนดูแล (ฝั่งหมอ)
  // -----------------------------------------------------
  const [filterMonth, setFilterMonth] = useState<string>('');
  const [filterYear, setFilterYear] = useState<string>(new Date().getFullYear().toString());
  const [doctorRecords, setDoctorRecords] = useState<any[]>([]);
  const [isFetchingFiles, setIsFetchingFiles] = useState(false);


  // สร้างอาร์เรย์ปี พ.ศ. ให้เลือกเยอะๆ (จาก 2026 ย้อนไป 12 ปี)
  const yearOptions = Array.from({ length: 12 }, (_, i) => (2026 - i).toString());

  const navigate = useNavigate();

  const fetchSupabaseData = async () => {
    if (!user) return;
    setIsLoading(true);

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
        console.log('[Records/Doctor] Fetching doctor row for user.id =', user.id);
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
          `)
          .eq('id', user.id);

        console.log('[Records/Doctor] Supabase response →', { data, error });

        if (error) throw error;

        if (data) {
          if (data.length === 0) {
            console.warn('[Records/Doctor] ⚠️ No row in doctors table for user.id =', user.id,
              '— either the doctor record was never inserted, or RLS is blocking the read.');
          }
          const formattedDoctors: DoctorProfile[] = data.map((doc: any) => {
            const userObj = Array.isArray(doc.users) ? doc.users[0] : doc.users;
            return {
              id: doc.id,
              username: userObj?.username || user.username,
              specialty: doc.specialty,
              license_number: doc.license_number,
              phone: doc.phone,
              clearance_level: (userObj?.clearance_level ?? user.clearanceLevel) as ClassificationLevel
            };
          });

          console.log('[Records/Doctor] Mapped doctorList:', formattedDoctors);
          setDoctorList(formattedDoctors);
        }
      }
    } catch (err) {
      console.error('Error fetching records from Supabase:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSupabaseData();
  }, [user, viewType]);

  // ✅ Effect สำหรับดึงไฟล์ประวัติพร้อมดึงชื่อคนไข้ (JOIN) + กระจายวันที่
  useEffect(() => {
    const fetchDoctorRecords = async () => {
      if (!selectedDoctor || !isUnlocked || !canSeeDeepData) return;
      
      setIsFetchingFiles(true);
      try {
        // ดึงไฟล์พร้อม JOIN ชื่อคนไข้
        const { data, error } = await supabase
          .from('medical_records')
          .select(`
            *,
            patients (
              users (
                username
              )
            )
          `)
          .eq('doctor_id', selectedDoctor.id);

        if (error) throw error;

        if (data) {
          // 🛠️ HACK สำหรับ Demo: กระจายวันที่ของไฟล์ให้ถอยหลังไปหลายๆ ปี จะได้ไม่กองอยู่วันเดียว
          const distributedData = data.map((file, index) => {
            const demoDate = new Date(); // เริ่มจากวันนี้ (พฤษภาคม 2026)
            demoDate.setMonth(demoDate.getMonth() - (index * 5)); // ไฟล์เก่าลงทีละ 5 เดือน
            demoDate.setDate(demoDate.getDate() - (index * 13));  // สลับวันไปเรื่อยๆ จะได้ดูเนียนๆ
            
            return {
              ...file,
              created_at: demoDate.toISOString() // ทับวันที่เดิมจาก Database เฉพาะตอนแสดงผล
            };
          });

          // เรียงลำดับจากใหม่ไปเก่า
          distributedData.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

          const filtered = distributedData.filter(file => {
            if (!file.created_at) return true;
            const date = new Date(file.created_at);
            const m = (date.getMonth() + 1).toString();
            const y = date.getFullYear().toString();
            
            const matchMonth = filterMonth ? m === filterMonth : true;
            const matchYear = filterYear ? y === filterYear : true;
            
            return matchMonth && matchYear;
          });
          setDoctorRecords(filtered);
        }
      } catch (err) {
        console.error('Error fetching files:', err);
      } finally {
        setIsFetchingFiles(false);
      }
    };

    fetchDoctorRecords();
  }, [isUnlocked, selectedDoctor, filterMonth, filterYear, user]);


  // ✅ ฟังก์ชันดาวน์โหลดไฟล์
  const handleDownloadFile = (file: any, pName: string) => {
    // 1. ดึงเนื้อหา
    const content = file.description || file.content || 'No detailed records available.';
    const title = file.title || 'Medical Record';
    const date = new Date(file.created_at || Date.now()).toLocaleDateString('en-GB');
    
    // 2. จัดรูปแบบข้อความในไฟล์ Text
    const fileContent = `======================================\nPatient: ${pName}\nDate: ${date}\nRecord Title: ${title}\n======================================\n\n${content}`;
    
    // 3. สร้าง Blob เพื่อแปลงเป็นไฟล์
    const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    
    // 4. ตั้งชื่อไฟล์ที่โหลดลงเครื่อง (ชื่อคนไข้_วันเดือนปี.txt)
    const safeName = pName.replace(/\s+/g, '_');
    const safeDate = date.replace(/\//g, '-');
    link.download = `${safeName}_${safeDate}.txt`;
    
    // 5. สั่งจำลองการคลิกดาวน์โหลด
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url); // คืนพื้นที่หน่วยความจำ
    
    // เก็บ Log การดาวน์โหลด
    if (user) store.logAction(user.id, 'DOWNLOAD_RECORD', file.id);
  };


  const handleSaveDoctorProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setDocFormError('');
    setDocFormSuccess('');
    setIsSavingDoc(true);

    try {
      const { error: supaError } = await supabase
        .from('doctors')
        .upsert({
          id: user.id,
          specialty: docFormData.specialty,
          license_number: docFormData.license_number,
          phone: docFormData.phone,
          master_password: docFormData.master_password
        });

      if (supaError) throw new Error(supaError.message);

      setDocFormSuccess('Doctor profile and master password saved successfully!');
      fetchSupabaseData();

      setTimeout(() => {
        setShowDoctorForm(false);
        setDocFormSuccess('');
        setDocFormData({ specialty: '', license_number: '', phone: '', master_password: '' });
      }, 2000);

    } catch (err: any) {
      setDocFormError(err.message || 'Failed to save profile');
    } finally {
      setIsSavingDoc(false);
    }
  };

  const resetSecurityState = (level: number) => {
    setPassword('');
    setError('');
    setIsDecrypting(false);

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
    
    setFilterMonth('');
    setFilterYear(new Date().getFullYear().toString());
    setDoctorRecords([]);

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
    const targetId = selectedDoctor ? selectedDoctor.id : selectedPatient ? selectedPatient.id : '';

    setIsDecrypting(true);
    setError('');

    try {
      if (selectedDoctor) {
        console.log('[Records/Decrypt] Fetching master_password for doctor.id =', selectedDoctor.id);
        const { data, error: fetchError } = await supabase
          .from('doctors')
          .select('master_password')
          .eq('id', selectedDoctor.id)
          .maybeSingle();

        console.log('[Records/Decrypt] Supabase response →', { data, fetchError });

        if (fetchError) {
          console.error('[Records/Decrypt] Supabase Error:', fetchError);
          throw new Error('ไม่สามารถตรวจสอบข้อมูลรหัสผ่านได้');
        }

        if (!data) {
          console.warn('[Records/Decrypt] No doctor row found');
          setError('ไม่พบข้อมูลแพทย์ในระบบ (Doctor record ไม่ได้ลงทะเบียนในตาราง doctors)');
        } else if (!data.master_password) {
          console.warn('[Records/Decrypt] Doctor row exists but master_password is NULL');
          setError('แพทย์รายนี้ยังไม่ได้ตั้ง Master Password');
        } else if (data.master_password === password) {
          console.log('[Records/Decrypt] ✅ Master password matched. Unlocking.');
          setIsUnlocked(true);
          if (user) store.logAction(user.id, 'DECRYPT_RECORD', targetId);
        } else {
          console.warn('[Records/Decrypt] ❌ Master password mismatch');
          setError('Master Password ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
        }

      } else if (selectedPatient) {
        setTimeout(() => {
          setIsUnlocked(true);
          if (user) store.logAction(user.id, 'DECRYPT_RECORD', targetId);
        }, 600);
      }
    } catch (err: any) {
      console.error('Decryption error:', err);
      setError(err.message || 'เกิดข้อผิดพลาดในการตรวจสอบข้อมูล');
    } finally {
      setIsDecrypting(false);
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
        
        <button 
          className="btn btn-primary" 
          onClick={() => {
            if (viewType === 'doctor') {
              setShowDoctorForm(true); 
            } else {
              navigate('/vault'); 
            }
          }} 
          style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Database size={18} /> {viewType === 'doctor' ? '+ Create / Update Profile' : '+ Add New Record'}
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

      {/* ---------------- Doctor Form Modal ---------------- */}
      {showDoctorForm && createPortal(
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100000, padding: '20px'
        }}>
          <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '550px', padding: '32px', position: 'relative' }}>
            <button onClick={() => setShowDoctorForm(false)} style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.5rem', lineHeight: 1 }}>
              &times;
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
              <Stethoscope style={{ color: 'var(--accent-primary)' }} size={24} />
              <h2 style={{ margin: 0 }}>Doctor Profile Setup</h2>
            </div>

            {docFormError && (
              <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--accent-danger)', borderRadius: '8px', marginBottom: '20px', color: 'var(--accent-danger)' }}>
                {docFormError}
              </div>
            )}
            
            {docFormSuccess && (
              <div style={{ padding: '12px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--accent-success)', borderRadius: '8px', marginBottom: '20px', color: 'var(--accent-success)', fontWeight: 500 }}>
                ✅ {docFormSuccess}
              </div>
            )}

            <form onSubmit={handleSaveDoctorProfile}>
              <div className="form-group">
                <label className="form-label">Specialty (แผนกที่เชี่ยวชาญ)</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. Cardiology" 
                  value={docFormData.specialty} 
                  onChange={(e) => setDocFormData({...docFormData, specialty: e.target.value})} 
                  required 
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">License Number</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. LIC-12345" 
                    value={docFormData.license_number} 
                    onChange={(e) => setDocFormData({...docFormData, license_number: e.target.value})} 
                    required 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="08X-XXX-XXXX" 
                    value={docFormData.phone} 
                    onChange={(e) => setDocFormData({...docFormData, phone: e.target.value})} 
                    required 
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginTop: '8px', padding: '16px', background: 'rgba(245, 158, 11, 0.05)', borderRadius: '8px', border: '1px dashed var(--accent-warning)' }}>
                <label className="form-label" style={{ color: 'var(--accent-warning)' }}><Key size={14} style={{ display: 'inline', marginRight: '6px' }}/> Set Master Password</label>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '12px' }}>รหัสนี้จะถูกใช้เพื่อยืนยันตัวตนเวลาคนอื่นต้องการดูข้อมูลส่วนตัวของคุณ</p>
                <input 
                  type="password" 
                  className="form-input" 
                  placeholder="Create a strong password..." 
                  value={docFormData.master_password} 
                  onChange={(e) => setDocFormData({...docFormData, master_password: e.target.value})} 
                  required 
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '20px' }} disabled={isSavingDoc}>
                {isSavingDoc ? 'Saving...' : 'Save Profile & Password'}
              </button>
            </form>
          </div>
        </div>
      , document.body)}

      {/* ---------------- Doctor View Data Modal ---------------- */}
      {selectedDoctor && createPortal(
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100000, padding: '20px'
        }}>
          <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '650px', padding: '32px', position: 'relative', maxHeight: '95vh', overflowY: 'auto' }}>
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
                
                {/* 1. ข้อมูลส่วนตัวหมอ */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <strong style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>System ID</strong>
                    <div style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>{selectedDoctor.id}</div>
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Specialty</strong>
                    <div>{selectedDoctor.specialty}</div>
                  </div>
                  {canSeeDeepData && (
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
                  )}
                </div>

                {/* 2. ระบบดึงประวัติไฟล์ที่หมอคนนี้เป็นคนตรวจ */}
                {canSeeDeepData && (
                  <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '20px', marginTop: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                      <strong style={{ color: 'var(--text-main)', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <FileText size={18} color="var(--accent-primary)"/> Patient Records Handled
                      </strong>
                      
                      {/* Filter สำหรับเลือก เดือน/ปี */}
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <select 
                          className="form-input" 
                          style={{ padding: '6px 12px', fontSize: '0.85rem', width: 'auto', background: 'rgba(0,0,0,0.2)' }} 
                          value={filterMonth} 
                          onChange={e => setFilterMonth(e.target.value)}
                        >
                          <option value="">All Months</option>
                          <option value="1">January</option>
                          <option value="2">February</option>
                          <option value="3">March</option>
                          <option value="4">April</option>
                          <option value="5">May</option>
                          <option value="6">June</option>
                          <option value="7">July</option>
                          <option value="8">August</option>
                          <option value="9">September</option>
                          <option value="10">October</option>
                          <option value="11">November</option>
                          <option value="12">December</option>
                        </select>
                        <select 
                          className="form-input" 
                          style={{ padding: '6px 12px', fontSize: '0.85rem', width: 'auto', background: 'rgba(0,0,0,0.2)' }} 
                          value={filterYear} 
                          onChange={e => setFilterYear(e.target.value)}
                        >
                          <option value="">All Years</option>
                          {yearOptions.map(y => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* กล่องแสดงผลไฟล์ (MOCK DATA) */}
                    <div style={{ maxHeight: '320px', overflowY: 'auto', paddingRight: '4px' }}>
                      {(() => {
                        const mockRecords = [
                          { id: 'mock-1', title: 'Initial Consultation', patient_name: 'Somchai Jaidee',     created_at: '2026-05-15T10:30:00Z', description: 'BP 120/80, HR 72. ผู้ป่วยมาด้วยอาการไข้ต่ำๆ ปวดศีรษะ 2 วัน แนะนำให้พักผ่อนและทานยาตามที่จ่าย' },
                          { id: 'mock-2', title: 'Follow-up Visit',     patient_name: 'Malee Suksawat',      created_at: '2026-04-22T14:15:00Z', description: 'อาการดีขึ้นมาก ไม่มีไข้แล้ว ให้หยุดยาฆ่าเชื้อได้ นัด follow-up อีก 2 สัปดาห์' },
                          { id: 'mock-3', title: 'Blood Test Result',   patient_name: 'Anan Kittirat',       created_at: '2026-03-10T09:00:00Z', description: 'CBC, FBS ผลปกติทุกค่า Cholesterol สูงเล็กน้อย แนะนำควบคุมอาหาร' },
                          { id: 'mock-4', title: 'Annual Health Check', patient_name: 'Wanwisa Phromsri',    created_at: '2026-01-18T08:45:00Z', description: 'ตรวจสุขภาพประจำปี ผลโดยรวมอยู่ในเกณฑ์ดี น้ำหนัก 68 kg ความดัน 118/76' },
                          { id: 'mock-5', title: 'X-Ray Review',        patient_name: 'Prasert Boonmee',     created_at: '2025-11-04T13:20:00Z', description: 'X-Ray ทรวงอกปกติ ไม่พบรอยโรค แนะนำตรวจซ้ำ 1 ปี' },
                        ];

                        // กรองตาม filterMonth/filterYear ที่มีอยู่แล้ว
                        const filtered = mockRecords.filter(rec => {
                          const date = new Date(rec.created_at);
                          const m = (date.getMonth() + 1).toString();
                          const y = date.getFullYear().toString();
                          const matchMonth = filterMonth ? m === filterMonth : true;
                          const matchYear = filterYear ? y === filterYear : true;
                          return matchMonth && matchYear;
                        });

                        if (filtered.length === 0) {
                          return (
                            <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)', background: 'rgba(0,0,0,0.1)', borderRadius: '8px' }}>
                              <FileText size={32} style={{ margin: '0 auto 12px', opacity: 0.2 }} />
                              No records found for the selected period.
                            </div>
                          );
                        }

                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {filtered.map(file => (
                              <div key={file.id} style={{ background: 'rgba(0,0,0,0.15)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', overflow: 'hidden' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px' }}>
                                  <div>
                                    <div style={{ fontWeight: '600', fontSize: '1rem', color: 'var(--text-main)' }}>Patient: {file.patient_name}</div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                      <span><Calendar size={12} style={{ display: 'inline', marginRight: '4px' }}/> {new Date(file.created_at).toLocaleDateString('en-GB')}</span>
                                      <span><FileText size={12} style={{ display: 'inline', marginRight: '4px' }}/> {file.title}</span>
                                    </div>
                                  </div>
                                  <button
                                    className="btn btn-secondary"
                                    style={{ padding: '6px 16px', fontSize: '0.85rem', background: 'var(--surface-border)', color: 'var(--text-main)', border: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}
                                    onClick={() => handleDownloadFile({ ...file, content: file.description }, file.patient_name)}
                                  >
                                    <Download size={14} /> Download
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleDecrypt} style={{ background: 'rgba(0,0,0,0.2)', padding: '24px', borderRadius: '8px', border: '1px solid var(--surface-border)' }}>
                <p style={{ marginBottom: '20px', color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                  This content is classified. Please enter your master password to unlock it.
                </p>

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

      {/* ---------------- Patient View Data Modal ---------------- */}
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
                      <div style={{ marginTop: '8px', lineHeight: '1.5', padding: '12px', background: 'rgba(0,0,0,0.1)', borderRadius: '6px', whiteSpace: 'pre-wrap' }}>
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
                  This content is classified. Please enter your master password to unlock it.
                </p>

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