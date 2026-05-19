import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, LogOut, DatabaseBackup, LogIn, Search, Newspaper, ShieldAlert, FileText } from 'lucide-react';
import { getClassificationName } from '../../lib/security';
import type { User } from '../../lib/security';

interface HeaderProps {
    user: User | null;
    onLogout: () => void;
    onLoginClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ user, onLogout, onLoginClick }) => {
    return (
        <header className="hosp-header">
            {/* Top Bar: Logo, Search, User Info */}
            <div className="hosp-top-bar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ background: 'var(--hosp-tan)', color: 'white', padding: '8px', borderRadius: '50%' }}>
                        <ShieldCheck size={28} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <Link to="/" style={{ textDecoration: 'none' }}>
                            <h1 style={{ margin: 0, fontSize: '1.4rem', cursor: 'pointer', color: 'var(--text-main)', lineHeight: '1' }}>
                                Pandemic Hospital
                            </h1>
                        </Link>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', letterSpacing: '1px', textTransform: 'uppercase' }}>International Hospital</span>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', borderRadius: '999px', padding: '8px 16px', border: '1px solid var(--surface-border)' }}>
                        <input type="text" placeholder="Search" style={{ border: 'none', background: 'transparent', outline: 'none', width: '200px', color: 'var(--text-main)' }} />
                        <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><Search size={18} /></button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                        {user ? (
                            <>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                                    <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{user.username}</span>
                                    <span style={{ fontSize: '0.8rem', color: 'var(--accent-warning)' }}>
                                        Level {user.clearanceLevel} ({getClassificationName(user.clearanceLevel)})
                                    </span>
                                </div>
                                <button onClick={onLogout} className="btn btn-secondary" style={{ padding: '8px', border: 'none' }} title="Logout">
                                    <LogOut size={20} />
                                </button>
                            </>
                        ) : (
                            <button onClick={onLoginClick} className="btn btn-secondary" style={{ padding: '8px', border: 'none' }}>
                                <LogIn size={18} /> Login
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Second Tier: Navigation Bar */}
            <div className="hosp-nav-bar">
                <Link to="/about" className="hosp-nav-link">About Hospital</Link>
                <Link to="/news" className="hosp-nav-link">
                    <Newspaper size={14} style={{ display: 'inline', marginRight: '4px' }} /> News
                </Link>
                <Link to="/consult" className="hosp-nav-link">Consult Doctor</Link>
                <Link to="/book-appointment" className="hosp-nav-link">Book Appointment</Link>
                <Link to="/contact" className="hosp-nav-link">Contact Us</Link>
                {user && (
                    <>
                        <Link to="/doctor-data" className="hosp-nav-link">
                            <DatabaseBackup size={14} style={{ display: 'inline', marginRight: '4px' }} /> Doctor's Data
                        </Link>
                        <Link to="/patient-data" className="hosp-nav-link">
                            <DatabaseBackup size={14} style={{ display: 'inline', marginRight: '4px' }} /> Patient's Data
                        </Link>
                        {user.clearanceLevel >= 4 && (
                            <>
                                <Link to="/top-secret" className="hosp-nav-link" style={{ color: 'var(--accent-danger)' }}>
                                    <ShieldAlert size={14} style={{ display: 'inline', marginRight: '4px' }} /> Top Secret
                                </Link>
                                <Link to="/audit-log" className="hosp-nav-link">
                                    <FileText size={14} style={{ display: 'inline', marginRight: '4px' }} /> Audit Log
                                </Link>
                            </>
                        )}
                    </>
                )}
            </div>
        </header>
    );
};
