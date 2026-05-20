import React, { useState, useEffect } from 'react';
import { Calendar, Clock, User as UserIcon, FileText, CheckCircle, ShieldAlert } from 'lucide-react';
import type { User } from '../lib/security';
import { ClassificationLevels, getClassificationName } from '../lib/security';
import { supabase } from '../lib/supabase';

interface BookAppointmentProps {
  user: User;
}

export const BookAppointment: React.FC<BookAppointmentProps> = ({ user }) => {
  const [submitted, setSubmitted] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Form State
  const [patientId, setPatientId] = useState('');
  const [department, setDepartment] = useState('');
  const [doctor, setDoctor] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [symptoms, setSymptoms] = useState('');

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
    if (!patientId) {
      alert("Please select a patient.");
      return;
    }

    setIsSubmitting(true);
    const patient = patients.find(p => p.id === patientId);
    
    const existingAppointments = patient?.appointments || '';
    const newAppointmentText = `${existingAppointments ? existingAppointments + '\n' : ''}• ${date} เวลา ${time} | ${department} | ${doctor ? doctor : 'แพทย์ที่ว่าง'} | อาการ: ${symptoms} | โทร: ${phone} | อีเมล: ${email}`;
    
    const { error } = await supabase
      .from('patients')
      .update({ appointments: newAppointmentText })
      .eq('id', patientId);

    setIsSubmitting(false);

    if (!error) {
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setPatientId('');
        setDepartment('');
        setDoctor('');
        setDate('');
        setTime('');
        setPhone('');
        setEmail('');
        setSymptoms('');
      }, 4000);
    } else {
      alert('Failed to book appointment.');
    }
  };

  if (user.clearanceLevel < ClassificationLevels.CONFIDENTIAL) {
    return (
      <div className="container animate-fade-in" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <div className="glass-panel" style={{ maxWidth: '500px', margin: '0 auto', padding: '60px 40px' }}>
          <ShieldAlert size={64} color="var(--accent-danger)" style={{ margin: '0 auto 24px', display: 'block' }} />
          <h2 style={{ color: 'var(--accent-danger)', marginBottom: '16px' }}>Access Denied</h2>
          <p style={{ fontSize: '1.1rem', marginBottom: '8px' }}>
            Booking an appointment requires <strong>Level 3 (Doctor)</strong> clearance or higher.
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

  return (
    <div className="container animate-fade-in" style={{ padding: '40px 20px', maxWidth: '800px' }}>
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h2>Book an Appointment</h2>
        <p style={{ color: 'var(--text-muted)' }}>Schedule a visit for a patient. The record will be attached to their medical history.</p>
      </div>

      {submitted ? (
        <div className="glass-panel animate-fade-in" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <CheckCircle size={64} color="var(--accent-success)" style={{ margin: '0 auto 20px' }} />
          <h3>Appointment Confirmed!</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '12px' }}>The appointment has been successfully booked and appended to the patient's medical history.</p>
          <button className="btn btn-primary" style={{ marginTop: '24px' }} onClick={() => setSubmitted(false)}>
            Book Another Appointment
          </button>
        </div>
      ) : isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px' }}>
          <div className="animate-spin" style={{ 
            width: '40px', height: '40px', borderRadius: '50%', border: '3px solid var(--surface-border)', borderTopColor: 'var(--accent-primary)', marginBottom: '16px' 
          }}></div>
          <p style={{ color: 'var(--text-muted)' }}>Loading appointment system...</p>
        </div>
      ) : (
        <div className="glass-panel">
          <form onSubmit={handleSubmit}>
            <h3 style={{ marginBottom: '24px', borderBottom: '1px solid var(--surface-border)', paddingBottom: '12px' }}>Department & Doctor</h3>
            
            <div className="grid-cols-2" style={{ gap: '20px', marginBottom: '24px' }}>
              <div className="form-group">
                <label className="form-label">Department</label>
                <select className="form-input" value={department} onChange={e => setDepartment(e.target.value)} required>
                  <option value="">Select Department</option>
                  {[...new Set(doctors.map(d => d.specialty))].map(spec => (
                    <option key={spec} value={spec}>{spec}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Doctor (Optional)</label>
                <select className="form-input" value={doctor} onChange={e => setDoctor(e.target.value)}>
                  <option value="">Any Available Doctor</option>
                  {doctors
                    .filter(d => !department || d.specialty === department)
                    .map(d => {
                      const name = Array.isArray(d.users) ? d.users[0]?.username : d.users?.username;
                      return (
                        <option key={d.id} value={name}>{name} ({d.specialty})</option>
                      );
                    })}
                </select>
              </div>
            </div>

            <h3 style={{ marginBottom: '24px', borderBottom: '1px solid var(--surface-border)', paddingBottom: '12px', marginTop: '32px' }}>Date & Time</h3>
            
            <div className="grid-cols-2" style={{ gap: '20px', marginBottom: '24px' }}>
              <div className="form-group">
                <label className="form-label"><Calendar size={14} style={{ display: 'inline', marginRight: '6px' }} /> Preferred Date</label>
                <input type="date" className="form-input" value={date} onChange={e => setDate(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label"><Clock size={14} style={{ display: 'inline', marginRight: '6px' }} /> Preferred Time</label>
                <input type="time" className="form-input" value={time} onChange={e => setTime(e.target.value)} required />
              </div>
            </div>

            <h3 style={{ marginBottom: '24px', borderBottom: '1px solid var(--surface-border)', paddingBottom: '12px', marginTop: '32px' }}>Patient Details</h3>
            
            <div className="form-group">
              <label className="form-label"><UserIcon size={14} style={{ display: 'inline', marginRight: '6px' }} /> Select Patient</label>
              <select className="form-input" value={patientId} onChange={e => setPatientId(e.target.value)} required>
                <option value="">-- Choose a Patient --</option>
                {patients.map(p => {
                  const name = Array.isArray(p.users) ? p.users[0]?.username : p.users?.username;
                  return (
                    <option key={p.id} value={p.id}>{name} (ID: {p.id.slice(0, 8)})</option>
                  );
                })}
              </select>
            </div>
            
            <div className="grid-cols-2" style={{ gap: '20px', marginBottom: '24px' }}>
              <div className="form-group">
                <label className="form-label">Contact Phone Number</label>
                <input type="tel" className="form-input" placeholder="e.g. +66 81 234 5678" value={phone} onChange={e => setPhone(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Email Address</label>
                <input type="email" className="form-input" placeholder="e.g. patient@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '32px' }}>
              <label className="form-label"><FileText size={14} style={{ display: 'inline', marginRight: '6px' }} /> Symptoms or Reason for Visit</label>
              <textarea className="form-textarea" placeholder="Briefly describe the symptoms..." value={symptoms} onChange={e => setSymptoms(e.target.value)} required></textarea>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px', fontSize: '1.1rem' }} disabled={isSubmitting}>
              {isSubmitting ? 'Booking...' : 'Confirm Appointment'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
