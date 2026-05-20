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
import { Footer } from './components/Footer';
import { NotFound } from './components/NotFound';
import { MyAppointments } from './components/MyAppointments';
import { TopSecret } from './components/TopSecret';
import { AuditLogViewer } from './components/AuditLogViewer';
import { News } from './components/News';
import { ConsultDoctor } from './components/Page/ConsultDoctor';
import { BookAppointment } from './components/Page/BookAppointment';
import type { User } from './lib/security';
import { store } from './lib/store';
import './index.css';

const RequireAuth = ({ user, setShowLoginModal, children }: { user: User | null, setShowLoginModal: (show: boolean) => void, children: React.ReactNode }) => {
  useEffect(() => {
    if (!user) {
      setShowLoginModal(true);
    }
  }, [user, setShowLoginModal]);

  return user ? <>{children}</> : <Navigate to="/" />;
};

function App() {
  const [user, setUser] = useState<User | null>(() => store.getCurrentUser());
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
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
          <Route path="/news" element={<News />} />
          <Route path="/consult" element={<RequireAuth user={user} setShowLoginModal={setShowLoginModal}><ConsultDoctor user={user} /></RequireAuth>} />
          <Route path="/book-appointment" element={<RequireAuth user={user} setShowLoginModal={setShowLoginModal}><BookAppointment user={user!} /></RequireAuth>} />
          <Route path="/vault" element={<RequireAuth user={user} setShowLoginModal={setShowLoginModal}><div className="container"><Vault user={user!} onSuccess={() => navigate('/patient-data')} /></div></RequireAuth>} />
          <Route path="/doctor-data" element={<RequireAuth user={user} setShowLoginModal={setShowLoginModal}><div className="container"><Records user={user} viewType="doctor" /></div></RequireAuth>} />
          <Route path="/patient-data" element={<RequireAuth user={user} setShowLoginModal={setShowLoginModal}><div className="container"><Records user={user} viewType="patient" /></div></RequireAuth>} />
          <Route path="/top-secret" element={<RequireAuth user={user} setShowLoginModal={setShowLoginModal}><TopSecret user={user!} /></RequireAuth>} />
          <Route path="/audit-log" element={<RequireAuth user={user} setShowLoginModal={setShowLoginModal}><AuditLogViewer user={user!} /></RequireAuth>} />
          <Route path="/my-appointments" element={<RequireAuth user={user} setShowLoginModal={setShowLoginModal}><MyAppointments user={user!} /></RequireAuth>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <Footer />

      {/* Modals overlay */}
      {showLoginModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000 }}>
          <Login
            onSwitchToRegister={() => { setShowLoginModal(false); setShowRegisterModal(true); }}
            onClose={() => setShowLoginModal(false)}
            onLoginSuccess={(u) => { setUser(u); setShowLoginModal(false); navigate('/'); }}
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
