import React, { useState, useEffect } from 'react';
import type { User } from '../lib/security';
import { supabase } from '../lib/supabase';
import { Calendar, Trash2, Loader2, AlertCircle } from 'lucide-react';

interface MyAppointmentsProps {
  user: User;
}

export const MyAppointments: React.FC<MyAppointmentsProps> = ({ user }) => {
  const [appointments, setAppointments] = useState<{id: string, text: string, username?: string}[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    fetchAppointments();
  }, [user]);

  const fetchAppointments = async () => {
    setIsLoading(true);
    try {
      let query = supabase.from('patients').select('id, appointments, users(username)');
      
      if (user.clearanceLevel === 1) {
        query = query.eq('id', user.id);
      } else if (user.clearanceLevel < 4) {
        // Levels 2 and 3 shouldn't be here, but just in case
        setAppointments([]);
        return;
      }

      const { data, error: dbError } = await query;

      if (dbError) {
        setError(dbError.message);
      } else if (data) {
        const appts: {id: string, text: string, username?: string}[] = [];
        data.forEach((p: any) => {
          if (p.appointments) {
            const lines = p.appointments.split('\n').filter((a: string) => a.trim() !== '');
            lines.forEach((l: string) => {
              appts.push({
                id: p.id,
                text: l,
                username: p.users?.username
              });
            });
          }
        });
        setAppointments(appts);
      } else {
        setAppointments([]);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load appointments.');
    } finally {
      setIsLoading(false);
    }
  };

  const cancelAppointment = async (indexToCancel: number) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;

    setIsUpdating(true);
    const apptToCancel = appointments[indexToCancel];
    
    // Get all appointments for this patient from current state
    const patientAppts = appointments.filter(a => a.id === apptToCancel.id);
    const updatedPatientAppts = patientAppts.filter(a => a !== apptToCancel);
    const newAppointmentText = updatedPatientAppts.map(a => a.text).join('\n');

    const { error: updateError } = await supabase
      .from('patients')
      .update({ appointments: newAppointmentText })
      .eq('id', apptToCancel.id);

    setIsUpdating(false);

    if (updateError) {
      alert('Failed to cancel appointment: ' + updateError.message);
    } else {
      const updatedAppointments = appointments.filter((_, idx) => idx !== indexToCancel);
      setAppointments(updatedAppointments);
    }
  };

  if (user.clearanceLevel !== 1 && user.clearanceLevel < 4) {
    return (
      <div className="container animate-fade-in" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <div className="glass-panel" style={{ maxWidth: '500px', margin: '0 auto', padding: '60px 40px' }}>
          <AlertCircle size={64} color="var(--accent-warning)" style={{ margin: '0 auto 24px', display: 'block' }} />
          <h2 style={{ color: 'var(--text-main)', marginBottom: '16px' }}>Restricted Access</h2>
          <p style={{ color: 'var(--text-muted)' }}>
            This page is for patients to view their own appointments, or Level 4 Admins. Staff members should use the Patient Data portal.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container animate-fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
        <Calendar size={32} color="var(--accent-primary)" />
        <h2>{user.clearanceLevel >= 4 ? 'All Appointments' : 'My Appointments'}</h2>
      </div>

      <div className="glass-panel">
        {error && (
          <div style={{ backgroundColor: 'rgba(255, 68, 68, 0.1)', color: '#ff4444', padding: '12px', borderRadius: '4px', marginBottom: '20px' }}>
            {error}
          </div>
        )}

        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px' }}>
            <div className="animate-spin" style={{ 
              width: '40px', height: '40px', borderRadius: '50%', border: '3px solid var(--surface-border)', borderTopColor: 'var(--accent-primary)', marginBottom: '16px' 
            }}></div>
            <p style={{ color: 'var(--text-muted)' }}>Loading appointments...</p>
          </div>
        ) : appointments.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p>You have no scheduled appointments.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {appointments.map((appt, idx) => (
              <div key={idx} style={{ 
                padding: '20px', 
                border: '1px solid var(--surface-border)', 
                borderRadius: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: 'rgba(0,0,0,0.02)'
              }}>
                <div style={{ flex: 1 }}>
                  {user.clearanceLevel >= 4 && (
                    <strong style={{ display: 'block', color: 'var(--accent-primary)', marginBottom: '4px' }}>
                      Patient: {appt.username || 'Unknown'} (ID: {appt.id.slice(0,8)})
                    </strong>
                  )}
                  <p style={{ margin: 0, lineHeight: '1.5' }}>{appt.text}</p>
                </div>
                <button 
                  onClick={() => cancelAppointment(idx)}
                  disabled={isUpdating}
                  style={{ 
                    background: 'rgba(239, 68, 68, 0.1)', 
                    color: 'var(--accent-danger)', 
                    border: '1px solid var(--accent-danger)',
                    padding: '8px 16px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginLeft: '16px',
                    opacity: isUpdating ? 0.5 : 1
                  }}
                >
                  <Trash2 size={16} />
                  Cancel
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
