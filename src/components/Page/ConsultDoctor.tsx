import React, { useState } from 'react';
import { Video, Mic, MicOff, VideoOff, PhoneOff, Send, User as UserIcon, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { User } from '../../lib/security';

interface ConsultProps {
  user: User | null;
}

export const ConsultDoctor: React.FC<ConsultProps> = ({ user }) => {
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);

  // Check whether the current user is a doctor (Level 3 or higher)
  const isDoctor = user ? user.clearanceLevel >= 3 : false;

  const [messages, setMessages] = useState<{ sender: string, text: string }[]>([
    {
      sender: isDoctor ? 'patient' : 'doctor',
      text: isDoctor
        ? 'Hello Doctor, I have a headache and a high fever. Please advise.'
        : 'Hello, what symptoms are you experiencing? Please describe your condition.'
    }
  ]);

  const [inputMsg, setInputMsg] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Access control: block access if no user is provided or the user is only a nurse (Level 2)
  if (!user || user.clearanceLevel === 2) {
    return (
      <div className="container animate-fade-in" style={{ padding: '80px 20px', textAlign: 'center', maxWidth: '800px' }}>
        <AlertCircle size={64} style={{ color: 'var(--accent-warning)', margin: '0 auto 24px' }} />
        <h2 style={{ marginBottom: '16px' }}>Restricted Access</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', lineHeight: '1.6' }}>
          This teleconsultation system is reserved for <strong>Patients</strong> and <strong>Doctors</strong> only.<br />
          Staff or nurses should check information through the Patient's Data menu instead.
        </p>
      </div>
    );
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim() || isSending) return;

    const newMsg = inputMsg;
    const currentSender = isDoctor ? 'doctor' : 'patient';

    setMessages(prev => [...prev, { sender: currentSender, text: newMsg }]);
    setInputMsg('');
    setIsSending(true);

    try {
      if (!isDoctor) {
        // [Patient side] save symptoms to the medical_records table
        await supabase.from('medical_records').insert({
          patient_id: user.id,
          title: 'Symptom Report (Teleconsult)',
          description: newMsg,
          required_clearance: 1 // Level 1 so the patient can view their own history later
        });

        setTimeout(() => {
          setMessages(prev => [...prev, { sender: 'doctor', text: 'Your symptoms have been recorded in your medical history. The doctor will review and assess your condition further.' }]);
          setIsSending(false);
        }, 1500);

      } else {
        // [Doctor side] simulate patient response
        setTimeout(() => {
          setMessages(prev => [...prev, { sender: 'patient', text: 'Understood, Doctor. Thank you for your advice.' }]);
          setIsSending(false);
        }, 1500);
      }
    } catch (error) {
      console.error('Error saving symptom:', error);
      setIsSending(false);
    }
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '40px 20px', maxWidth: '1200px' }}>
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <h2>Online Teleconsultation</h2>
        <p style={{ color: 'var(--text-muted)' }}>Secure and private consultation with our medical professionals.</p>
      </div>

      <div className="grid-cols-2" style={{ gap: '24px', alignItems: 'stretch' }}>
        {/* Video Call Section */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', padding: '20px' }}>
          <div style={{ flex: 1, backgroundColor: '#000', borderRadius: '12px', minHeight: '400px', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {videoEnabled ? (
              <div style={{ textAlign: 'center', color: '#fff' }}>
                <UserIcon size={64} style={{ opacity: 0.5, marginBottom: '16px' }} />
                <p>{isDoctor ? 'Waiting for Patient to join...' : 'Waiting for Doctor to join...'}</p>
              </div>
            ) : (
              <div style={{ color: '#fff', textAlign: 'center' }}>
                <VideoOff size={48} style={{ opacity: 0.5, marginBottom: '16px' }} />
                <p>Video is turned off</p>
              </div>
            )}

            <div style={{ position: 'absolute', bottom: '20px', right: '20px', width: '120px', height: '160px', backgroundColor: '#333', borderRadius: '8px', border: '2px solid rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UserIcon size={32} color={isDoctor ? "var(--accent-primary)" : "#fff"} style={{ opacity: 0.8 }} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '20px' }}>
            <button className="btn" style={{ padding: '12px', borderRadius: '50%', backgroundColor: micEnabled ? 'rgba(0,0,0,0.1)' : '#ef4444', color: micEnabled ? 'inherit' : '#fff' }} onClick={() => setMicEnabled(!micEnabled)}>
              {micEnabled ? <Mic size={20} /> : <MicOff size={20} />}
            </button>
            <button className="btn" style={{ padding: '12px', borderRadius: '50%', backgroundColor: videoEnabled ? 'rgba(0,0,0,0.1)' : '#ef4444', color: videoEnabled ? 'inherit' : '#fff' }} onClick={() => setVideoEnabled(!videoEnabled)}>
              {videoEnabled ? <Video size={20} /> : <VideoOff size={20} />}
            </button>
            <button className="btn btn-primary" style={{ padding: '12px 24px', backgroundColor: '#ef4444', borderColor: '#ef4444', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <PhoneOff size={20} /> End Call
            </button>
          </div>
        </div>

        {/* Chat Section */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', padding: '20px', height: '100%' }}>
          <h3 style={{ marginBottom: '16px', paddingBottom: '16px', borderBottom: '1px solid var(--surface-border)' }}>
            Live Chat {isDoctor ? '(Doctor View)' : '& Symptom Report'}
          </h3>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px', minHeight: '350px' }}>
            {messages.map((msg, idx) => {
              const isMe = msg.sender === (isDoctor ? 'doctor' : 'patient');
              return (
                <div key={idx} style={{
                  alignSelf: isMe ? 'flex-end' : 'flex-start',
                  backgroundColor: isMe ? 'var(--accent-primary)' : 'rgba(0,0,0,0.05)',
                  color: isMe ? '#fff' : 'var(--text-main)',
                  padding: '10px 16px',
                  borderRadius: '16px',
                  borderBottomRightRadius: isMe ? '4px' : '16px',
                  borderBottomLeftRadius: !isMe ? '4px' : '16px',
                  maxWidth: '80%'
                }}>
                  {msg.text}
                </div>
              );
            })}
            {isSending && (
              <div style={{ alignSelf: 'flex-start', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                {isDoctor ? 'Patient is typing...' : 'Saving symptom report to the database...'}
              </div>
            )}
          </div>

          <form onSubmit={handleSend} style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              className="form-input"
              placeholder={isDoctor ? "Type your advice or ask the patient..." : "Describe your symptoms here..."}
              style={{ flex: 1 }}
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              disabled={isSending}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '10px' }} disabled={isSending}>
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};