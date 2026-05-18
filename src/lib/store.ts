import type { User, DataAsset } from './security';

const STORE_KEY_USERS = 'cyber_users';
const STORE_KEY_DATA = 'cyber_data';
const STORE_KEY_AUTH = 'cyber_auth';
const STORE_KEY_AUDIT = 'cyber_audit';

export interface AuditLog {
  id: string;
  userId: string | 'GUEST';
  action: string;
  targetId: string;
  timestamp: number;
}

// Helper to init default data
const initStore = () => {
  if (!localStorage.getItem(STORE_KEY_USERS)) {
    localStorage.setItem(STORE_KEY_USERS, JSON.stringify([
      { id: 'patient-123', username: 'patient_john', password: 'password123', clearanceLevel: 1 },
      { id: 'staff-111', username: 'reception_amy', password: 'password123', clearanceLevel: 2 },
      { id: 'doctor-456', username: 'dr_smith', password: 'password123', clearanceLevel: 3 },
      { id: 'admin-789', username: 'it_admin', password: 'password123', clearanceLevel: 4 }
    ]));
  }
  if (!localStorage.getItem(STORE_KEY_DATA)) {
    // Some sample data
    localStorage.setItem(STORE_KEY_DATA, JSON.stringify([
      { id: '1', title: 'Hospital Services & Visiting Hours', classificationLevel: 1, content: 'Visiting hours are from 9 AM to 8 PM daily. We offer general and specialized care.', createdAt: Date.now() },
      { id: '2', title: 'Nursing Staff Night Shift Schedule', classificationLevel: 2, content: 'Internal: Night shift rotations for Ward A. Please refer to SOP for handovers.', createdAt: Date.now() }
    ]));
  }
  if (!localStorage.getItem(STORE_KEY_AUDIT)) {
    localStorage.setItem(STORE_KEY_AUDIT, JSON.stringify([]));
  }
};

initStore();

export const store = {
  // --- USERS ---
  getUsers: (): User[] => JSON.parse(localStorage.getItem(STORE_KEY_USERS) || '[]'),
  
  registerUser: (user: User) => {
    const users = store.getUsers();
    users.push(user);
    localStorage.setItem(STORE_KEY_USERS, JSON.stringify(users));
  },

  // --- AUTH ---
  authenticate: (username: string, password?: string): User | null => {
    const users = store.getUsers();
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      store.login(user);
      return user;
    }
    return null;
  },

  login: (user: User) => {
    localStorage.setItem(STORE_KEY_AUTH, JSON.stringify(user));
  },
  
  logout: () => {
    localStorage.removeItem(STORE_KEY_AUTH);
  },
  
  getCurrentUser: (): User | null => {
    const auth = localStorage.getItem(STORE_KEY_AUTH);
    return auth ? JSON.parse(auth) : null;
  },

  // --- DATA ASSETS ---
  getDataAssets: (): DataAsset[] => {
    return JSON.parse(localStorage.getItem(STORE_KEY_DATA) || '[]');
  },

  saveDataAsset: (asset: DataAsset) => {
    const assets = store.getDataAssets();
    assets.push(asset);
    localStorage.setItem(STORE_KEY_DATA, JSON.stringify(assets));
  },

  // --- AUDIT LOGGING ---
  getAuditLogs: (): AuditLog[] => {
    return JSON.parse(localStorage.getItem(STORE_KEY_AUDIT) || '[]');
  },

  logAction: (userId: string | 'GUEST', action: string, targetId: string) => {
    const logs = store.getAuditLogs();
    logs.push({
      id: Date.now().toString(),
      userId,
      action,
      targetId,
      timestamp: Date.now()
    });
    localStorage.setItem(STORE_KEY_AUDIT, JSON.stringify(logs));
  }
};
