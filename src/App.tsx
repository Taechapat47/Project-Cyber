import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, Navigate, useLocation } from 'react-router-dom';
import { Login } from './components/Modal/Login';
import { Register } from './components/Modal/Register';
import { Dashboard } from './components/Page/Dashboard';
import { Vault } from './components/Vault';
import { Records } from './components/Records';
import { About } from './components/Page/About';
import { Contact } from './components/Page/Contact';
import { Header } from './components/Header/Header';
import type { User } from './lib/security';
import { store } from './lib/store';
import './index.css';

import { ConsultDoctor } from './components/Page/ConsultDoctor';
import { BookAppointment } from './components/Page/BookAppointment';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Get session from local store
    const currentUser = store.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
  }, []);

  useEffect(() => {
    if ((location.state as any)?.showLogin) {
      setShowLoginModal(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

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
          <Route path="/" element={<Dashboard />} />
          <Route path="/about" element={<div className="container"><About /></div>} />
          <Route path="/contact" element={<div className="container"><Contact /></div>} />
          <Route path="/consult" element={
            user ? <ConsultDoctor user={user} /> : <Navigate to="/" state={{ showLogin: true }} replace />
          } />
          <Route path="/book-appointment" element={
            user ? <BookAppointment user={user} /> : <Navigate to="/" state={{ showLogin: true }} replace />
          } />
          <Route path="/vault" element={user ? <div className="container"><Vault user={user} onSuccess={() => navigate('/patient-data')} /></div> : <Navigate to="/" state={{ showLogin: true }} replace />} />
          <Route path="/doctor-data" element={user ? <div className="container"><Records user={user} viewType="doctor" /></div> : <Navigate to="/" state={{ showLogin: true }} replace />} />
          <Route path="/patient-data" element={user ? <div className="container"><Records user={user} viewType="patient" /></div> : <Navigate to="/" state={{ showLogin: true }} replace />} />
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
