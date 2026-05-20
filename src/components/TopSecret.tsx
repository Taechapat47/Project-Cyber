import React, { useState } from 'react';
import type { User } from '../lib/security';
import { ClassificationLevels, getClassificationName } from '../lib/security';
import { ShieldAlert, Lock, Key, DollarSign, TrendingUp, FileWarning, Eye, EyeOff } from 'lucide-react';
import { store } from '../lib/store';
import { MfaAuthenticator } from './MfaAuthenticator';
import { supabase } from '../lib/supabase'; // ✅ เพิ่มการเชื่อมต่อ Supabase

interface TopSecretProps {
  user: User;
}

// Sample Top Secret financial/budget data
const TOP_SECRET_DATA = [
  {
    id: 'ts-001',
    title: 'Annual Hospital Budget Report 2026',
    category: 'Budget',
    summary: 'Total annual budget allocation and expenditure breakdown.',
    content: `CONFIDENTIAL — TOP SECRET
Annual Budget Report — Fiscal Year 2026

Total Budget Allocation: ฿850,000,000
Operating Expenses: ฿520,000,000
Medical Equipment Procurement: ฿180,000,000
Staff Salaries & Benefits: ฿320,000,000
Research & Development: ฿45,000,000
IT Infrastructure & Cybersecurity: ฿28,000,000
Emergency Reserve Fund: ฿15,000,000

Net Revenue: ฿1,200,000,000
Net Profit Margin: 12.4%

Notes: Budget review pending board approval for Q3 adjustments.`,
    amount: '฿850M',
  },
  {
    id: 'ts-002',
    title: 'Executive Salary Structure',
    category: 'Financial',
    summary: 'Compensation packages for C-level executives.',
    content: `CONFIDENTIAL — TOP SECRET
Executive Compensation Report

Director of Hospital: ฿4,500,000/year + Benefits
Chief Medical Officer: ฿3,800,000/year + Benefits
Chief Financial Officer: ฿3,200,000/year + Benefits
Head of Surgery: ฿3,500,000/year + Benefits
Head of Cybersecurity: ฿2,800,000/year + Benefits

Total Executive Compensation: ฿17,800,000/year
Stock Options Pool: ฿5,000,000

Note: Includes housing allowance, vehicle, insurance, and annual bonus (15-25%).`,
    amount: '฿17.8M',
  },
  {
    id: 'ts-003',
    title: 'Government Healthcare Grant Allocation',
    category: 'Budget',
    summary: 'Distribution of government funding across departments.',
    content: `CONFIDENTIAL — TOP SECRET
Government Grant Allocation — FY2026

Total Grant Received: ฿320,000,000

Department Allocation:
- Emergency Medicine: ฿85,000,000 (26.6%)
- Oncology Research: ฿65,000,000 (20.3%)
- Pediatric Care: ฿48,000,000 (15.0%)
- Mental Health Services: ฿35,000,000 (10.9%)
- Public Health Outreach: ฿42,000,000 (13.1%)
- Administrative: ฿25,000,000 (7.8%)
- Contingency: ฿20,000,000 (6.3%)

Compliance: Audited by Ministry of Public Health. Next audit: December 2026.`,
    amount: '฿320M',
  },
  {
    id: 'ts-004',
    title: 'Database Infrastructure Access Keys',
    category: 'Security',
    summary: 'Root access credentials for critical hospital systems.',
    content: `CONFIDENTIAL — TOP SECRET
Critical Infrastructure Access Report

Primary Database Server: db-prod-main.pdm.internal
Root Access Key: [ENCRYPTED — AES-256]
Backup Server: db-backup-01.pdm.internal
Disaster Recovery Site: dr-site.pdm.co.th

Encryption Master Key Rotation Schedule:
- Last Rotation: 2026-04-01
- Next Rotation: 2026-07-01
- Key Length: 4096-bit RSA

IMPORTANT: This document must never be printed or shared outside Level 4 clearance personnel.`,
    amount: 'N/A',
  },
];

export const TopSecret: React.FC<TopSecretProps> = ({ user }) => {
  const [selectedItem, setSelectedItem] = useState<typeof TOP_SECRET_DATA[0] | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [mfaVerified, setMfaVerified] = useState(false);

  // Check if user has Level 4 clearance
  if (user.clearanceLevel < ClassificationLevels.TOP_SECRET) {
    return (
      <div className="container animate-fade-in" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <div className="glass-panel" style={{ maxWidth: '500px', margin: '0 auto', padding: '60px 40px' }}>
          <ShieldAlert size={64} color="var(--accent-danger)" style={{ margin: '0 auto 24px', display: 'block' }} />
          <h2 style={{ color: 'var(--accent-danger)', marginBottom: '16px' }}>Access Denied</h2>
          <p style={{ fontSize: '1.1rem', marginBottom: '8px' }}>
            This area requires <strong>Level 4 (Director)</strong> clearance.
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

  const handleView = (item: typeof TOP_SECRET_DATA[0]) => {
    setSelectedItem(item);
    setIsUnlocked(false);
    setPassword('');
    setMfaVerified(false);
    setError('');
    store.logAction(user.id, 'ATTEMPT_VIEW_TOP_SECRET', item.id);
  };

  // ✅ ปรับปรุงฟังก์ชันการถอดรหัสให้เชื่อมต่อฐานข้อมูล Supabase จริง
  const handleDecrypt = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!mfaVerified) {
      setError('Please verify Layer 1 (MFA Authentication) first.');
      return;
    }

    setIsDecrypting(true);
    setError('');

    try {
      // คิวรี่ไปดึงข้อมูล master_password ของตัว Director เองจากตาราง doctors
      const { data, error: fetchError } = await supabase
        .from('users')
        .select('master_password')
        .eq('id', user.id)
        .maybeSingle();

      if (fetchError) {
        console.error("Supabase Error:", fetchError);
        throw new Error('ไม่สามารถยืนยันสิทธิ์กับฐานข้อมูลรักษาความปลอดภัยได้');
      }

      if (!data) {
        setError('ไม่พบบัญชีผู้ใช้ในฐานข้อมูล');
      } else if (!data.master_password) {
        setError('บัญชี Director นี้ยังไม่ได้ตั้ง Master Password');
      } else if (data.master_password === password) {
        setIsUnlocked(true);
        store.logAction(user.id, 'DECRYPT_TOP_SECRET', selectedItem?.id || '');
      } else {
        setError('Master Password ของ Director ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'เกิดข้อผิดพลาดของระบบรักษาความปลอดภัยปลายทาง');
    } finally {
      setIsDecrypting(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Budget': return <TrendingUp size={20} />;
      case 'Financial': return <DollarSign size={20} />;
      case 'Security': return <Lock size={20} />;
      default: return <FileWarning size={20} />;
    }
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '40px 20px', maxWidth: '1200px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div style={{ textAlign: 'left' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <ShieldAlert size={28} color="var(--accent-danger)" /> Top Secret Documents
          </h2>
          <p style={{ color: 'var(--text-muted)' }}>
            Level 4 classified financial and organizational data. Director access only.
          </p>
        </div>
        <span className="badge badge-top-secret" style={{ fontSize: '0.85rem', padding: '8px 16px' }}>
          TOP SECRET — Level 4
        </span>
      </div>

      {/* Warning Banner */}
      <div style={{
        background: 'rgba(239, 68, 68, 0.08)',
        border: '1px solid rgba(239, 68, 68, 0.3)',
        borderRadius: '8px',
        padding: '16px 24px',
        marginBottom: '24px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
      }}>
        <FileWarning size={20} color="var(--accent-danger)" />
        <span style={{ color: 'var(--accent-danger)', fontWeight: 500 }}>
          WARNING: All access to this section is monitored and logged. Unauthorized disclosure is a criminal offense.
        </span>
      </div>

      {/* Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
        {TOP_SECRET_DATA.map((item) => (
          <div key={item.id} className="glass-panel" style={{
            cursor: 'pointer',
            transition: 'all 0.2s',
            border: '1px solid rgba(239, 68, 68, 0.2)',
          }}
          onClick={() => handleView(item)}
          onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--accent-danger)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(239, 68, 68, 0.2)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'; }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '8px', borderRadius: '8px', color: 'var(--accent-danger)' }}>
                  {getCategoryIcon(item.category)}
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem' }}>{item.title}</h4>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{item.category}</span>
                </div>
              </div>
              {item.amount !== 'N/A' && (
                <span style={{ fontWeight: 700, color: 'var(--accent-danger)', fontSize: '1.1rem' }}>{item.amount}</span>
              )}
            </div>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>{item.summary}</p>
            <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--accent-danger)' }}>
              <Lock size={12} /> Encrypted — Requires MFA + Password
            </div>
          </div>
        ))}
      </div>

      {/* Detail Modal */}
      {selectedItem && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100000, padding: '20px'
        }}>
          <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '600px', padding: '32px', position: 'relative', maxHeight: '95vh', overflowY: 'auto' }}>
            <button onClick={() => setSelectedItem(null)} style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.5rem', lineHeight: 1 }}>
              &times;
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              {isUnlocked ? <Eye style={{ color: 'var(--accent-danger)' }} size={24} /> : <EyeOff style={{ color: 'var(--text-muted)' }} size={24} />}
              <h2 style={{ margin: 0 }}>{isUnlocked ? 'Decrypted Document' : 'Secure Viewer'}</h2>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ marginBottom: '8px', fontSize: '1.2rem' }}>{selectedItem.title}</h3>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span className="badge badge-top-secret">Top Secret</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{selectedItem.category}</span>
              </div>
            </div>

            {error && (
              <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--accent-danger)', borderRadius: '8px', marginBottom: '20px', color: 'var(--accent-danger)' }}>
                {error}
              </div>
            )}

            {isUnlocked ? (
              <div style={{ background: 'rgba(0,0,0,0.03)', padding: '20px', borderRadius: '8px', border: '1px solid var(--surface-border)' }}>
                <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '0.9rem', lineHeight: '1.6', margin: 0, color: 'var(--text-main)' }}>
                  {selectedItem.content}
                </pre>
              </div>
            ) : (
              <form onSubmit={handleDecrypt} style={{ background: 'rgba(239, 68, 68, 0.03)', padding: '24px', borderRadius: '8px', border: '1px solid solid rgba(239, 68, 68, 0.2)' }}>
                <p style={{ marginBottom: '20px', color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                  This document is <strong>Top Secret</strong>. Dual verification required.
                </p>

                {!mfaVerified && (
                  <div style={{ marginBottom: '20px' }}>
                    <MfaAuthenticator
                      onVerified={() => {
                        setMfaVerified(true);
                        setError('');
                        store.logAction(user.id, 'MFA_VERIFIED', selectedItem?.id || '');
                      }}
                      onFailed={() => {
                        store.logAction(user.id, 'MFA_FAILED', selectedItem?.id || '');
                      }}
                    />
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Director Master Password</label>
                  <input type="password" className="form-input" placeholder="Enter director decryption password..." value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '12px', backgroundColor: 'var(--accent-danger)', borderColor: 'var(--accent-danger)' }} disabled={isDecrypting}>
                  {isDecrypting ? 'Decrypting...' : 'Decrypt & View'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};