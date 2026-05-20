import React from 'react';
import { Newspaper, Calendar, ArrowRight, Bell } from 'lucide-react';

const NEWS_ITEMS = [
  {
    id: 1,
    date: '2026-05-18',
    category: 'Service Update',
    title: 'New Cardiology Wing Opens Next Month',
    summary: 'Pandemic Hospital is proud to announce the opening of our state-of-the-art Cardiology Wing, equipped with the latest cardiac imaging technology and 24/7 catheterization lab.',
    image: '🏥',
  },
  {
    id: 2,
    date: '2026-05-15',
    category: 'Health Advisory',
    title: 'Seasonal Flu Vaccination Drive — Free for All Patients',
    summary: 'Annual flu vaccination is now available at all outpatient clinics. Walk-ins welcome from 9 AM to 4 PM, Monday through Friday. Protect yourself and your loved ones this season.',
    image: '💉',
  },
  {
    id: 3,
    date: '2026-05-10',
    category: 'Technology',
    title: 'Enhanced Data Security: New Encryption Protocols Deployed',
    summary: 'Our IT department has successfully deployed AES-256 encryption across all patient record systems, ensuring the highest standard of data protection in compliance with international healthcare regulations.',
    image: '🔒',
  },
  {
    id: 4,
    date: '2026-05-05',
    category: 'Event',
    title: 'Annual Health Fair 2026 — Open to the Public',
    summary: 'Join us on June 15 for our Annual Health Fair! Free health screenings, BMI checks, blood pressure monitoring, and consultations with our specialists. Fun activities for children included.',
    image: '🎪',
  },
  {
    id: 5,
    date: '2026-04-28',
    category: 'Achievement',
    title: 'Pandemic Hospital Earns Tier 4 Cybersecurity Certification',
    summary: 'We are honored to receive the highest level of cybersecurity certification from the National Health Security Board, recognizing our robust data classification and access control systems.',
    image: '🏆',
  },
  {
    id: 6,
    date: '2026-04-20',
    category: 'Staff',
    title: 'Welcome New Chief of Neurology — Dr. Somchai Prasert',
    summary: 'Dr. Somchai Prasert joins our team as the new Chief of Neurology, bringing 20 years of experience from Siriraj Hospital. He specializes in stroke treatment and neurological rehabilitation.',
    image: '👨‍⚕️',
  },
];

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'Service Update': return 'var(--hosp-green)';
    case 'Health Advisory': return 'var(--accent-warning)';
    case 'Technology': return 'var(--accent-primary)';
    case 'Event': return 'var(--hosp-tan)';
    case 'Achievement': return 'var(--accent-success)';
    case 'Staff': return 'var(--hosp-brown)';
    default: return 'var(--text-muted)';
  }
};

export const News: React.FC = () => {
  return (
    <div className="container animate-fade-in" style={{ padding: '40px 20px', maxWidth: '1000px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h1 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', color: 'var(--text-main)' }}>
          <Newspaper size={32} color="var(--hosp-red)" /> News & Announcements
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto' }}>
          Stay updated with the latest hospital news, health advisories, and upcoming events.
        </p>
      </div>

      {/* Featured Article */}
      <div className="glass-panel" style={{
        marginBottom: '32px',
        padding: '0',
        overflow: 'hidden',
        border: '1px solid rgba(139, 37, 44, 0.2)',
      }}>
        <div style={{ display: 'flex', flexDirection: 'row' }}>
          <div style={{
            background: 'var(--hosp-red)',
            color: 'white',
            padding: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '4rem',
            minWidth: '180px',
          }}>
            {NEWS_ITEMS[0].image}
          </div>
          <div style={{ padding: '32px', flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <span style={{
                background: getCategoryColor(NEWS_ITEMS[0].category),
                color: 'white',
                padding: '4px 12px',
                borderRadius: '999px',
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'uppercase',
              }}>
                {NEWS_ITEMS[0].category}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <Calendar size={14} /> {NEWS_ITEMS[0].date}
              </span>
            </div>
            <h2 style={{ marginBottom: '12px', fontSize: '1.5rem' }}>{NEWS_ITEMS[0].title}</h2>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.7', margin: 0 }}>{NEWS_ITEMS[0].summary}</p>
            <button className="btn btn-primary" style={{ marginTop: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              Read More <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* News Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
        {NEWS_ITEMS.slice(1).map((item) => (
          <div key={item.id} className="glass-panel" style={{
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 25px rgba(0,0,0,0.1)'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 15px rgba(0,0,0,0.05)'; }}
          >
            <div style={{ display: 'flex', gap: '16px' }}>
              <div style={{
                fontSize: '2.5rem',
                width: '60px',
                height: '60px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(0,0,0,0.03)',
                borderRadius: '12px',
                flexShrink: 0,
              }}>
                {item.image}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span style={{
                    background: getCategoryColor(item.category),
                    color: 'white',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                  }}>
                    {item.category}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{item.date}</span>
                </div>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '1rem', lineHeight: '1.4' }}>{item.title}</h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {item.summary}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Notification Banner */}
      <div style={{
        marginTop: '32px',
        padding: '20px 24px',
        background: 'rgba(2, 132, 199, 0.08)',
        border: '1px solid rgba(2, 132, 199, 0.2)',
        borderRadius: '8px',
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
      }}>
        <Bell size={24} color="var(--accent-primary)" />
        <div>
          <h4 style={{ margin: 0, color: 'var(--accent-primary)' }}>Subscribe to Updates</h4>
          <p style={{ margin: 0, fontSize: '0.9rem' }}>Get the latest news delivered to your email. Contact us at info@pdm.co.th to subscribe.</p>
        </div>
      </div>
    </div>
  );
};
