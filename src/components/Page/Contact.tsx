import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send } from 'lucide-react';

export const Contact: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate sending
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setFormData({ name: '', email: '', subject: '', message: '' });
    }, 3000);
  };

  return (
    <div className="animate-fade-in" style={{ padding: '40px 20px', maxWidth: '1000px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h1 style={{ color: 'var(--text-main)', marginBottom: '12px' }}>Contact Us</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
          We're here to help and answer any question you might have. We look forward to hearing from you.
        </p>
      </div>

      <div className="grid-cols-2" style={{ gap: '40px', alignItems: 'start' }}>
        {/* Contact Info */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <h3>Get in Touch</h3>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ background: 'var(--hosp-tan)', padding: '12px', borderRadius: '50%', color: 'white' }}>
              <Phone size={24} />
            </div>
            <div>
              <h4 style={{ margin: 0, color: 'var(--text-main)' }}>Phone</h4>
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>+66 2 000 0000</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ background: 'var(--hosp-brown)', padding: '12px', borderRadius: '50%', color: 'white' }}>
              <Mail size={24} />
            </div>
            <div>
              <h4 style={{ margin: 0, color: 'var(--text-main)' }}>Email</h4>
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>info@pdm.co.th</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ background: 'var(--hosp-red)', padding: '12px', borderRadius: '50%', color: 'white' }}>
              <MapPin size={24} />
            </div>
            <div>
              <h4 style={{ margin: 0, color: 'var(--text-main)' }}>Location</h4>
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>123 Health Avenue, Bangkok 10110, Thailand</p>
            </div>
          </div>
          
          <div style={{ marginTop: '20px', padding: '20px', background: 'rgba(0,0,0,0.03)', borderRadius: '8px' }}>
            <h4 style={{ marginBottom: '12px' }}>Operating Hours</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, color: 'var(--text-muted)' }}>
              <li style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Emergency:</span> <strong style={{ color: 'var(--hosp-red)' }}>24/7</strong>
              </li>
              <li style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Outpatient Clinics:</span> <strong>08:00 - 20:00</strong>
              </li>
              <li style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Visiting Hours:</span> <strong>10:00 - 20:00</strong>
              </li>
            </ul>
          </div>
        </div>

        {/* Contact Form */}
        <div className="glass-panel">
          <h3>Send us a Message</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px', fontSize: '0.9rem' }}>
            Fill out the form below and our team will get back to you within 24 hours.
          </p>

          {submitted ? (
            <div style={{ padding: '20px', background: 'rgba(34, 197, 94, 0.1)', border: '1px solid var(--accent-success)', borderRadius: '8px', color: 'var(--accent-success)', textAlign: 'center' }}>
              <h4 style={{ margin: '0 0 8px 0' }}>Message Sent!</h4>
              <p style={{ margin: 0, fontSize: '0.9rem' }}>Thank you for reaching out to Pandemic Hospital.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="John Doe" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder="john@example.com" 
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="How can we help you?" 
                  value={formData.subject}
                  onChange={e => setFormData({...formData, subject: e.target.value})}
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Message</label>
                <textarea 
                  className="form-textarea" 
                  placeholder="Your message here..." 
                  style={{ minHeight: '120px' }}
                  value={formData.message}
                  onChange={e => setFormData({...formData, message: e.target.value})}
                  required
                ></textarea>
              </div>
              <button type="submit" className="btn btn-primary" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
                <Send size={18} /> Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
