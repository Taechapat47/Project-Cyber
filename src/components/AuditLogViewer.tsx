import React, { useState, useEffect } from 'react';
import type { User } from '../lib/security';
import { ClassificationLevels, getClassificationName } from '../lib/security';
import { ShieldAlert, FileText, RefreshCw, Trash2, Filter } from 'lucide-react';
import { store } from '../lib/store';
import type { AuditLog } from '../lib/store';

interface AuditLogViewerProps {
  user: User;
}

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  'LOGIN': { label: '🔑 Login', color: 'var(--accent-success)' },
  'LOGOUT': { label: '🚪 Logout', color: 'var(--text-muted)' },
  'REGISTER': { label: '📝 Register', color: 'var(--accent-primary)' },
  'VIEW_RECORD': { label: '👁️ View Record', color: 'var(--accent-primary)' },
  'ATTEMPT_VIEW_TOP_SECRET': { label: '🔴 Attempt Top Secret', color: 'var(--accent-warning)' },
  'MFA_VERIFIED': { label: '✅ MFA Verified', color: 'var(--accent-success)' },
  'MFA_FAILED': { label: '❌ MFA Failed', color: 'var(--accent-danger)' },
  'DECRYPTED_TOP_SECRET': { label: '🔓 Decrypted Top Secret', color: 'var(--accent-danger)' },
  'DECRYPT_RECORD': { label: '🔓 Decrypt Record', color: 'var(--accent-warning)' },
  'VIEW_DOCTOR': { label: '👨‍⚕️ View Doctor', color: 'var(--accent-primary)' },
  'VIEW_PATIENT': { label: '🧑 View Patient', color: 'var(--accent-primary)' },
  'SAVE_DATA': { label: '💾 Save Data', color: 'var(--accent-success)' },
  'ACCESS_DENIED': { label: '🚫 Access Denied', color: 'var(--accent-danger)' },
};

export const AuditLogViewer: React.FC<AuditLogViewerProps> = ({ user }) => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filterAction, setFilterAction] = useState<string>('ALL');

  const loadLogs = () => {
    const allLogs = store.getAuditLogs();
    // Sort newest first
    setLogs(allLogs.sort((a, b) => b.timestamp - a.timestamp));
  };

  useEffect(() => {
    loadLogs();
  }, []);

  // Check access
  if (user.clearanceLevel < ClassificationLevels.TOP_SECRET) {
    return (
      <div className="container animate-fade-in" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <div className="glass-panel" style={{ maxWidth: '500px', margin: '0 auto', padding: '60px 40px' }}>
          <ShieldAlert size={64} color="var(--accent-danger)" style={{ margin: '0 auto 24px', display: 'block' }} />
          <h2 style={{ color: 'var(--accent-danger)', marginBottom: '16px' }}>Access Denied</h2>
          <p style={{ fontSize: '1.1rem', marginBottom: '8px' }}>
            Audit logs require <strong>Level 4 (Director)</strong> clearance.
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

  const filteredLogs = filterAction === 'ALL' ? logs : logs.filter(l => l.action === filterAction);
  const uniqueActions = [...new Set(logs.map(l => l.action))];

  const formatTimestamp = (ts: number) => {
    return new Date(ts).toLocaleString('th-TH', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  };

  const getActionDisplay = (action: string) => {
    return ACTION_LABELS[action] || { label: action, color: 'var(--text-muted)' };
  };

  const handleClearLogs = () => {
    if (confirm('Are you sure you want to clear all audit logs?')) {
      localStorage.setItem('cyber_audit', JSON.stringify([]));
      loadLogs();
    }
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '40px 20px', maxWidth: '1200px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <FileText size={28} color="var(--accent-primary)" /> Audit Trail
          </h2>
          <p style={{ color: 'var(--text-muted)' }}>
            Complete activity log of all system access events. {logs.length} total entries.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={loadLogs} className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <RefreshCw size={16} /> Refresh
          </button>
          <button onClick={handleClearLogs} className="btn btn-danger" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Trash2 size={16} /> Clear
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="glass-panel" style={{ padding: '16px 24px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <Filter size={18} color="var(--text-muted)" />
        <label style={{ fontWeight: 500, fontSize: '0.9rem' }}>Filter by Action:</label>
        <select
          className="form-input"
          style={{ width: 'auto', padding: '8px 12px' }}
          value={filterAction}
          onChange={(e) => setFilterAction(e.target.value)}
        >
          <option value="ALL">All Actions ({logs.length})</option>
          {uniqueActions.map(a => (
            <option key={a} value={a}>{getActionDisplay(a).label} ({logs.filter(l => l.action === a).length})</option>
          ))}
        </select>
        <span style={{ marginLeft: 'auto', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          Showing {filteredLogs.length} of {logs.length} entries
        </span>
      </div>

      {/* Log Table */}
      <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
        {filteredLogs.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <FileText size={48} style={{ opacity: 0.3, marginBottom: '16px' }} />
            <p style={{ fontSize: '1.1rem' }}>No audit log entries found.</p>
            <p style={{ fontSize: '0.9rem' }}>Activity will be recorded as users interact with the system.</p>
          </div>
        ) : (
          <table className="data-table" style={{ margin: 0, width: '100%', border: 'none' }}>
            <thead>
              <tr>
                <th style={{ paddingLeft: '20px', width: '200px' }}>Timestamp</th>
                <th style={{ width: '120px' }}>User ID</th>
                <th>Action</th>
                <th>Target</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.slice(0, 100).map((log) => {
                const actionDisplay = getActionDisplay(log.action);
                return (
                  <tr key={log.id}>
                    <td style={{ paddingLeft: '20px', fontFamily: 'monospace', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {formatTimestamp(log.timestamp)}
                    </td>
                    <td style={{ fontWeight: 500, fontSize: '0.9rem' }}>
                      {log.userId === 'GUEST' ? (
                        <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Guest</span>
                      ) : (
                        <span style={{ fontFamily: 'monospace' }}>{log.userId.slice(0, 12)}...</span>
                      )}
                    </td>
                    <td>
                      <span style={{ color: actionDisplay.color, fontWeight: 500 }}>
                        {actionDisplay.label}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {log.targetId || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
