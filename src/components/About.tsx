import React from 'react';
import { Building2, ShieldCheck, HeartPulse, Award } from 'lucide-react';

export const About: React.FC = () => {
  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>

      {/* Page Header */}
      <div style={{ textAlign: 'center', marginBottom: '16px' }}>
        <h1 style={{ color: 'var(--text-main)', fontSize: '2.5rem', marginBottom: '16px' }}>About International Hospital</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: '800px', margin: '0 auto' }}>
          Pioneering the future of healthcare through compassion, innovation, and uncompromising data security.
        </p>
      </div>

      {/* Main Content Grid */}
      <div className="grid-cols-2" style={{ gap: '48px', alignItems: 'center' }}>

        {/* Left Column: History Text */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <h2 style={{ color: 'var(--hosp-red)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Building2 size={28} /> Our History
            </h2>
            <p style={{ color: 'var(--text-main)', fontSize: '1.05rem', lineHeight: '1.8' }}>
              Founded in 1998, <strong>International Hospital</strong> began with a simple yet ambitious vision: to provide world-class medical care accessible to everyone. Starting as a modest 50-bed community clinic, we quickly grew into a leading regional healthcare provider, driven by our commitment to patient-centric care and medical excellence.
            </p>
          </div>

          <div>
            <h2 style={{ color: 'var(--hosp-green)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <ShieldCheck size={28} /> The Digital Transformation
            </h2>
            <p style={{ color: 'var(--text-main)', fontSize: '1.05rem', lineHeight: '1.8' }}>
              In 2015, recognizing the critical importance of patient privacy in the digital age, we completely overhauled our infrastructure. We pioneered the <strong>Secure Health Vault System</strong>—a military-grade electronic health record (EHR) network. Today, we are proud to be the only hospital in the region offering Bell-LaPadula based multi-level security, ensuring that your most sensitive medical data is protected against any cyber threats.
            </p>
          </div>

          <div>
            <h2 style={{ color: 'var(--hosp-tan)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <HeartPulse size={28} /> Our Mission Today
            </h2>
            <p style={{ color: 'var(--text-main)', fontSize: '1.05rem', lineHeight: '1.8' }}>
              Today, International Hospital operates over 500 beds with a team of 2,000+ dedicated healthcare professionals. From complex neurological surgeries to routine wellness checkups, our mission remains unchanged: to heal, to comfort, and to safeguard our patients' well-being both physically and digitally.
            </p>
          </div>
        </div>

        {/* Right Column: Statistics / Achievements */}
        <div className="glass-panel" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '24px', padding: '40px' }}>
          <h3 style={{ textAlign: 'center', color: 'var(--text-main)', marginBottom: '16px' }}>
            <Award size={24} style={{ display: 'inline', marginRight: '8px', color: 'var(--hosp-tan)' }} />
            Excellence in Numbers
          </h3>

          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #cbd5e1', paddingBottom: '16px' }}>
            <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Year Established</span>
            <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '1.2rem' }}>1998</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #cbd5e1', paddingBottom: '16px' }}>
            <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Total Patients Served</span>
            <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '1.2rem' }}>1.5M+</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #cbd5e1', paddingBottom: '16px' }}>
            <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Medical Specialists</span>
            <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '1.2rem' }}>350+</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #cbd5e1', paddingBottom: '16px' }}>
            <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Data Security Rating</span>
            <span style={{ fontWeight: 700, color: 'var(--accent-success)', fontSize: '1.2rem' }}>Tier 4 (Max)</span>
          </div>

          <div style={{ marginTop: '16px', textAlign: 'center' }}>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
              "Strength Doesn't Equal Good Health. True health requires expert care and absolute trust."
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};
