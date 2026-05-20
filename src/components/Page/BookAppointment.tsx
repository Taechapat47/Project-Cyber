import React, { useState, useEffect } from 'react';
import { Calendar, Clock, User as UserIcon, FileText, CheckCircle, ShieldAlert } from 'lucide-react';
import type { User } from '../../lib/security';
import { ClassificationLevels } from '../../lib/security';
import { supabase } from '../../lib/supabase';

interface BookAppointmentProps {
  user: User;
}

export const BookAppointment: React.FC<BookAppointmentProps> = ({ user }) => {
  const [submitted, setSubmitted] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [patientId, setPatientId] = useState('');
  const [department, setDepartment] = useState('');
  const [doctor, setDoctor] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (user.clearanceLevel >= ClassificationLevels.CONFIDENTIAL) {
          const [patientsRes, doctorsRes] = await Promise.all([
            supabase.from('patients').select('id, appointments, users(username)'),
            supabase.from('doctors').select('id, specialty, users(username)')
          ]);
          if (patientsRes.data) setPatients(patientsRes.data);
          if (doctorsRes.data) setDoctors(doctorsRes.data);
        }
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [user.clearanceLevel]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId && user.clearanceLevel >= ClassificationLevels.CONFIDENTIAL) {
      alert("Please select a patient.");
      return;
    }

    setIsSubmitting(true);
    
    // If patient is booking for themselves, use their ID
    const targetPatientId = user.clearanceLevel === 1 ? user.id : patientId;
    
    // Find patient to append appointments (only works for staff right now)
    const patient = patients.find(p => p.id === targetPatientId);
    
    const existingAppointments = patient?.appointments || '';
    const newAppointmentText = `${existingAppointments}${existingAppointments ? '\n' : ''}Department: ${department}, Doctor: ${doctor || 'Any'}, Date: ${date}, Time: ${time}, Patient ID: ${targetPatientId}, Symptoms: ${symptoms}, Phone: ${phone}, Email: ${email}`;
    
    const { error } = await supabase
      .from('patients')
      .update({ appointments: newAppointmentText })
      .eq('id', targetPatientId);

    setIsSubmitting(false);

    if (error) {
      alert("Failed to book appointment: " + error.message);
    } else {
      setSubmitted(true);
    }
  };

  if (submitted) {
    return (
      <div className="container animate-fade-in" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <div className="glass-panel" style={{ maxWidth: '500px', margin: '0 auto', padding: '60px 40px' }}>
          <CheckCircle size={64} color="var(--accent-success)" style={{ margin: '0 auto 24px', display: 'block' }} />
          <h2 style={{ color: 'var(--text-main)', marginBottom: '16px' }}>Appointment Confirmed</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>
            Your appointment has been successfully scheduled. You will receive a confirmation email shortly.
          </p>
          <button onClick={() => setSubmitted(false)} className="btn btn-primary" style={{ width: '100%' }}>
            Book Another Appointment
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container animate-fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
        <Calendar size={32} color="var(--accent-primary)" />
        <h2>Book an Appointment</h2>
      </div>

      <div className="grid-cols-2" style={{ alignItems: 'flex-start' }}>
        <div className="glass-panel">
          <form onSubmit={handleSubmit}>
            
            {user.clearanceLevel >= ClassificationLevels.CONFIDENTIAL && (
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <UserIcon size={16} /> Patient (Staff Only)
                </label>
                {isLoading ? (
                  <div style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Loading patients...
                  </div>
                ) : (
                  <select 
                    className="form-input" 
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    required
                  >
                    <option value="">Select a Patient</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.users?.username || p.id}</option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="form-group" style={{ marginTop: '16px' }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={16} /> Department
              </label>
              <select 
                className="form-input"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                required
              >
                <option value="">Select Department</option>
                <option value="General Practice">General Practice</option>
                <option value="Cardiology">Cardiology</option>
                <option value="Neurology">Neurology</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Pediatrics">Pediatrics</option>
              </select>
            </div>

            {user.clearanceLevel >= ClassificationLevels.CONFIDENTIAL && (
              <div className="form-group" style={{ marginTop: '16px' }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <UserIcon size={16} /> Preferred Doctor (Optional)
                </label>
                {isLoading ? (
                  <div style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Loading doctors...
                  </div>
                ) : (
                  <select 
                    className="form-input"
                    value={doctor}
                    onChange={(e) => setDoctor(e.target.value)}
                  >
                    <option value="">Any Available Doctor</option>
                    {doctors.map(d => (
                      <option key={d.id} value={d.users?.username}>{d.users?.username || d.id} - {d.specialty}</option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="grid-cols-2" style={{ gap: '16px', marginTop: '16px' }}>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Calendar size={16} /> Preferred Date
                </label>
                <input 
                  type="date" 
                  className="form-input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Clock size={16} /> Preferred Time
                </label>
                <input 
                  type="time" 
                  className="form-input"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginTop: '16px' }}>
              <label className="form-label">Symptoms / Reason for Visit</label>
              <textarea 
                className="form-input" 
                rows={4} 
                placeholder="Briefly describe your symptoms or reason for the appointment..."
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                required
              ></textarea>
            </div>

            <div className="grid-cols-2" style={{ gap: '16px', marginTop: '16px' }}>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input 
                  type="tel" 
                  className="form-input" 
                  placeholder="e.g., 081-234-5678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder="e.g., patient@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '32px' }} disabled={isSubmitting}>
              {isSubmitting ? 'Booking...' : 'Confirm Appointment'}
            </button>
          </form>
        </div>

        <div>
          <div className="glass-panel" style={{ marginBottom: '24px', background: 'rgba(56, 189, 248, 0.05)', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
            <h3 style={{ color: 'var(--accent-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={20} /> Appointment Guidelines
            </h3>
            <ul style={{ color: 'var(--text-main)', lineHeight: '1.6', paddingLeft: '20px', fontSize: '0.95rem' }}>
              <li style={{ marginBottom: '8px' }}>Please arrive at least 15 minutes before your scheduled time.</li>
              <li style={{ marginBottom: '8px' }}>Bring a valid ID and your health insurance card.</li>
              <li style={{ marginBottom: '8px' }}>Cancellations must be made at least 24 hours in advance.</li>
              <li>For emergencies, please call our 24/7 hotline at <strong>1669</strong>.</li>
            </ul>
          </div>
          
          <div className="glass-panel">
             <h3 style={{ color: 'var(--text-main)', marginBottom: '16px' }}>Need Help?</h3>
             <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6' }}>
               If you're unsure which department to select or need assistance with booking, our support team is ready to help.
             </p>
             <div style={{ marginTop: '16px', padding: '16px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px' }}>
               <strong style={{ display: 'block', color: 'var(--text-main)', marginBottom: '4px' }}>Support Hotline</strong>
               <span style={{ color: 'var(--accent-primary)', fontSize: '1.2rem', fontWeight: 600 }}>02-123-4567</span>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};
