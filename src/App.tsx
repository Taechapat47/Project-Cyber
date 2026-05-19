import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import { Login } from './components/Modal/Login';
import { Register } from './components/Modal/Register';
import { Dashboard } from './components/Dashboard';
import { Vault } from './components/Vault';
import { Records } from './components/Records';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { News } from './components/News';
import { TopSecret } from './components/TopSecret';
import { AuditLogViewer } from './components/AuditLogViewer';
import { Header } from './components/Header/Header';
import type { User } from './lib/security';
import { store } from './lib/store';
import './index.css';

import { ConsultDoctor } from './components/ConsultDoctor';
import { BookAppointment } from './components/BookAppointment';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Get session from local store
    const currentUser = store.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
  }, []);

  const handleLogout = () => {
    if (user) {
      store.logAction(user.id, 'LOGOUT', '');
    }
    store.logout();
    setUser(null);
    navigate('/');
  };

  return (
    <>
      <Header user={user} onLogout={handleLogout} onLoginClick={() => setShowLoginModal(true)} />

      <main style={{ width: '100%' }}>
        <Routes>
          <Route path="/" element={<Dashboard user={user} />} />
          <Route path="/about" element={<div className="container"><About /></div>} />
          <Route path="/contact" element={<div className="container"><Contact /></div>} />
          <Route path="/news" element={<News />} />
          <Route path="/consult" element={<ConsultDoctor />} />
          <Route path="/book-appointment" element={<BookAppointment />} />
          <Route path="/vault" element={user ? <div className="container"><Vault user={user} onSuccess={() => navigate('/patient-data')} /></div> : <Navigate to="/" />} />
          <Route path="/doctor-data" element={user ? <div className="container"><Records user={user} viewType="doctor" /></div> : <Navigate to="/" />} />
          <Route path="/patient-data" element={user ? <div className="container"><Records user={user} viewType="patient" /></div> : <Navigate to="/" />} />
          <Route path="/top-secret" element={user ? <TopSecret user={user} /> : <Navigate to="/" />} />
          <Route path="/audit-log" element={user ? <AuditLogViewer user={user} /> : <Navigate to="/" />} />
        </Routes>
      </main>

      {/* Modals overlay */}
      {showLoginModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000 }}>
          <Login 
            onSwitchToRegister={() => { setShowLoginModal(false); setShowRegisterModal(true); }} 
            onClose={() => setShowLoginModal(false)}
          />
        </div>
      )}
      {showRegisterModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000 }}>
          <Register 
            onSwitchToLogin={() => { setShowRegisterModal(false); setShowLoginModal(true); }} 
            onClose={() => setShowRegisterModal(false)}
          />
        </div>
      )}
    </>
  );
}

export default App;
