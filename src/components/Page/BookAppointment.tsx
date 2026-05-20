import React, { useState } from 'react';
import { Calendar, Clock, User, FileText, CheckCircle } from 'lucide-react';
import type { User as UserType } from '../../lib/security';

interface BookAppointmentProps {
  user?: UserType | null;
}

export const BookAppointment: React.FC<BookAppointmentProps> = () => {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
    }, 4000);
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '40px 20px', maxWidth: '800px' }}>
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h2>Book an Appointment</h2>
        <p style={{ color: 'var(--text-muted)' }}>Schedule a visit with our specialists.</p>
      </div>

      {submitted ? (
        <div className="glass-panel animate-fade-in" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <CheckCircle size={64} color="var(--accent-success)" style={{ margin: '0 auto 20px' }} />
          <h3>Appointment Confirmed!</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '12px' }}>Your appointment has been successfully booked. We will send you a confirmation email shortly.</p>
          <button className="btn btn-primary" style={{ marginTop: '24px' }} onClick={() => setSubmitted(false)}>
            Book Another Appointment
          </button>
        </div>
      ) : (
        <div className="glass-panel">
          <form onSubmit={handleSubmit}>
            <h3 style={{ marginBottom: '24px', borderBottom: '1px solid var(--surface-border)', paddingBottom: '12px' }}>Department & Doctor</h3>
            
            <div className="grid-cols-2" style={{ gap: '20px', marginBottom: '24px' }}>
              <div className="form-group">
                <label className="form-label">Department</label>
                <select className="form-input" required>
                  <option value="">Select Department</option>
                  <option value="cardiology">Cardiology</option>
                  <option value="neurology">Neurology</option>
                  <option value="pediatrics">Pediatrics</option>
                  <option value="general">General Medicine</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Doctor (Optional)</label>
                <select className="form-input">
                  <option value="">Any Available Doctor</option>
                  <option value="smith">Dr. John Smith</option>
                  <option value="doe">Dr. Jane Doe</option>
                  <option value="lee">Dr. Albert Lee</option>
                </select>
              </div>
            </div>

            <h3 style={{ marginBottom: '24px', borderBottom: '1px solid var(--surface-border)', paddingBottom: '12px', marginTop: '32px' }}>Date & Time</h3>
            
            <div className="grid-cols-2" style={{ gap: '20px', marginBottom: '24px' }}>
              <div className="form-group">
                <label className="form-label"><Calendar size={14} style={{ display: 'inline', marginRight: '6px' }} /> Preferred Date</label>
                <input type="date" className="form-input" required />
              </div>
              <div className="form-group">
                <label className="form-label"><Clock size={14} style={{ display: 'inline', marginRight: '6px' }} /> Preferred Time</label>
                <input type="time" className="form-input" required />
              </div>
            </div>

            <h3 style={{ marginBottom: '24px', borderBottom: '1px solid var(--surface-border)', paddingBottom: '12px', marginTop: '32px' }}>Patient Details</h3>
            
            <div className="form-group">
              <label className="form-label"><User size={14} style={{ display: 'inline', marginRight: '6px' }} /> Full Name</label>
              <input type="text" className="form-input" placeholder="Enter your full name" required />
            </div>
            
            <div className="grid-cols-2" style={{ gap: '20px', marginBottom: '24px' }}>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input type="tel" className="form-input" placeholder="e.g. +66 81 234 5678" required />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input type="email" className="form-input" placeholder="e.g. patient@example.com" required />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '32px' }}>
              <label className="form-label"><FileText size={14} style={{ display: 'inline', marginRight: '6px' }} /> Symptoms or Reason for Visit</label>
              <textarea className="form-textarea" placeholder="Briefly describe your symptoms..." required></textarea>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px', fontSize: '1.1rem' }}>
              Confirm Appointment
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
