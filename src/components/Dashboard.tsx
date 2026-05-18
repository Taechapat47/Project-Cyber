import React from 'react';
import type { User } from '../lib/security';
import { User as UserIcon, Activity, Bed, Stethoscope, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface DashboardProps {
  user: User | null;
}

export const Dashboard: React.FC<DashboardProps> = () => {
  const navigate = useNavigate();

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* Hero Section */}
      <div className="hero-banner">
        <h1>Strength Doesn't Equal Good Health</h1>
        <div className="hero-search">
          <Search size={20} color="var(--text-muted)" />
          <input type="text" placeholder="Are you healthy or has nothing been found yet?" />
          <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 8px' }}>
            <Activity size={20} color="var(--hosp-red)" />
          </button>
        </div>
      </div>

      {/* Action Cards */}
      <div className="action-cards-container">
        <div className="action-card bg-hosp-green" onClick={() => navigate('/doctor-data')} style={{ cursor: 'pointer' }}>
          <UserIcon size={32} />
          <h3>Find a Doctor</h3>
          <p>Choose by name, specialty and more.</p>
        </div>
        <div className="action-card bg-hosp-gray" onClick={() => navigate('/consult')} style={{ cursor: 'pointer' }}>
          <Stethoscope size={32} />
          <h3>Doctor Consult</h3>
          <p>Doctor Consultation 24/7. Anywhere. Anytime.</p>
        </div>
        <div className="action-card bg-hosp-tan" onClick={() => navigate('/book-appointment')} style={{ cursor: 'pointer' }}>
          <Bed size={32} />
          <h3>Book Appointment</h3>
          <p>Schedule your visit online.</p>
        </div>
        <div className="action-card bg-hosp-brown" onClick={() => navigate('/contact')} style={{ cursor: 'pointer' }}>
          <Activity size={32} />
          <h3>Contact Us</h3>
          <p>Get in touch with us.</p>
        </div>
      </div>

    </div>
  );
};
