import React, { useState } from 'react';
import { Video, Mic, MicOff, VideoOff, PhoneOff, Send, User } from 'lucide-react';

export const ConsultDoctor: React.FC = () => {
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [messages, setMessages] = useState<{sender: string, text: string}[]>([
    { sender: 'doctor', text: 'Hello! I am Dr. Smith. How can I help you today?' }
  ]);
  const [inputMsg, setInputMsg] = useState('');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;
    setMessages([...messages, { sender: 'patient', text: inputMsg }]);
    setInputMsg('');
    
    // Simulate doctor reply
    setTimeout(() => {
      setMessages(prev => [...prev, { sender: 'doctor', text: 'I see. Can you tell me more about your symptoms?' }]);
    }, 2000);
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
                <User size={64} style={{ opacity: 0.5, marginBottom: '16px' }} />
                <p>Waiting for Doctor to join...</p>
              </div>
            ) : (
              <div style={{ color: '#fff', textAlign: 'center' }}>
                <VideoOff size={48} style={{ opacity: 0.5, marginBottom: '16px' }} />
                <p>Video is turned off</p>
              </div>
            )}
            
            {/* Self View */}
            <div style={{ position: 'absolute', bottom: '20px', right: '20px', width: '120px', height: '160px', backgroundColor: '#333', borderRadius: '8px', border: '2px solid rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={32} color="#fff" style={{ opacity: 0.5 }} />
            </div>
          </div>

          {/* Controls */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '20px' }}>
            <button 
              className="btn" 
              style={{ padding: '12px', borderRadius: '50%', backgroundColor: micEnabled ? 'rgba(0,0,0,0.1)' : '#ef4444', color: micEnabled ? 'inherit' : '#fff' }}
              onClick={() => setMicEnabled(!micEnabled)}
            >
              {micEnabled ? <Mic size={20} /> : <MicOff size={20} />}
            </button>
            <button 
              className="btn" 
              style={{ padding: '12px', borderRadius: '50%', backgroundColor: videoEnabled ? 'rgba(0,0,0,0.1)' : '#ef4444', color: videoEnabled ? 'inherit' : '#fff' }}
              onClick={() => setVideoEnabled(!videoEnabled)}
            >
              {videoEnabled ? <Video size={20} /> : <VideoOff size={20} />}
            </button>
            <button 
              className="btn btn-primary" 
              style={{ padding: '12px 24px', backgroundColor: '#ef4444', borderColor: '#ef4444', display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <PhoneOff size={20} /> End Call
            </button>
          </div>
        </div>

        {/* Chat Section */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', padding: '20px', height: '100%' }}>
          <h3 style={{ marginBottom: '16px', paddingBottom: '16px', borderBottom: '1px solid var(--surface-border)' }}>Live Chat</h3>
          
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px', minHeight: '350px' }}>
            {messages.map((msg, idx) => (
              <div key={idx} style={{ 
                alignSelf: msg.sender === 'patient' ? 'flex-end' : 'flex-start',
                backgroundColor: msg.sender === 'patient' ? 'var(--accent-primary)' : 'rgba(0,0,0,0.05)',
                color: msg.sender === 'patient' ? '#fff' : 'var(--text-main)',
                padding: '10px 16px',
                borderRadius: '16px',
                borderBottomRightRadius: msg.sender === 'patient' ? '4px' : '16px',
                borderBottomLeftRadius: msg.sender === 'doctor' ? '4px' : '16px',
                maxWidth: '80%'
              }}>
                {msg.text}
              </div>
            ))}
          </div>

          <form onSubmit={handleSend} style={{ display: 'flex', gap: '8px' }}>
            <input 
              type="text" 
              className="form-input" 
              placeholder="Type your message..." 
              style={{ flex: 1 }}
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '10px' }}>
              <Send size={18} />
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};
