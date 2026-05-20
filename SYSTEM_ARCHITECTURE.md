# 🏥 Pandemic Hospital — System Architecture Document

> **เอกสารนี้คือ "Single Source of Truth" ของระบบทั้งหมด**
> ทุกครั้งที่มีการปรับปรุงระบบ ไฟล์นี้จะต้องได้รับการอัปเดตให้ตรงกับสถานะปัจจุบันเสมอ

---

## 📋 สารบัญ

- [ข้อมูลโปรเจกต์](#ข้อมูลโปรเจกต์)
- [Technology Stack](#technology-stack)
- [โครงสร้างไฟล์](#โครงสร้างไฟล์)
- [สถาปัตยกรรมระบบ](#สถาปัตยกรรมระบบ)
- [ระบบ Routing](#ระบบ-routing)
- [ระบบ Authentication](#ระบบ-authentication)
- [ระบบ Security & Access Control](#ระบบ-security--access-control)
- [ระบบ Encryption (AES-GCM)](#ระบบ-encryption-aes-gcm)
- [ระบบ Data Store](#ระบบ-data-store)
- [Supabase Database](#supabase-database)
- [รายละเอียด Components](#รายละเอียด-components)
- [ระบบ CSS / Design System](#ระบบ-css--design-system)
- [Change Log](#change-log)

---

## ข้อมูลโปรเจกต์

| รายการ | รายละเอียด |
|---|---|
| **ชื่อโปรเจกต์** | Project-Cyber (Pandemic Hospital International Hospital) |
| **ประเภท** | Web Application — ระบบจัดการข้อมูลโรงพยาบาลพร้อมระบบ Cyber Security |
| **Version** | 0.0.0 |
| **Repository** | Taechapat47/Project-Cyber |
| **Dev Server** | `npm run dev` (Vite) |
| **อัปเดตล่าสุด** | 2026-05-19 |

---

## Technology Stack

| เทคโนโลยี | เวอร์ชัน | หน้าที่ |
|---|---|---|
| **React** | ^19.2.6 | UI Framework |
| **TypeScript** | ~6.0.2 | Type Safety |
| **Vite** | ^8.0.12 | Build Tool & Dev Server |
| **React Router DOM** | ^7.15.1 | Client-side Routing |
| **Supabase JS** | ^2.105.4 | Backend-as-a-Service (Database) |
| **Lucide React** | ^1.14.0 | Icon Library |
| **ESLint** | ^10.3.0 | Linting |
| **@vitejs/plugin-react** | ^6.0.1 | Vite React Plugin |

### Environment Variables (`.env`)

| Variable | คำอธิบาย |
|---|---|
| `VITE_SUPABASE_URL` | URL ของ Supabase project |
| `VITE_SUPABASE_ANON_KEY` | Anon Key สำหรับ Supabase client |

---

## โครงสร้างไฟล์

```
Project-Cyber/
├── .env                          # Environment variables (Supabase)
├── .gitignore
├── index.html                    # HTML entry point
├── package.json                  # Dependencies & scripts
├── vite.config.ts                # Vite configuration
├── tsconfig.json                 # TypeScript config (base)
├── tsconfig.app.json             # TypeScript config (app)
├── tsconfig.node.json            # TypeScript config (node)
├── eslint.config.js              # ESLint configuration
├── SYSTEM_ARCHITECTURE.md        # 📌 ไฟล์นี้ — เอกสารสถาปัตยกรรมระบบ
├── public/
│   ├── favicon.svg
│   └── icons.svg
└── src/
    ├── main.tsx                  # React entry point (BrowserRouter wrap)
    ├── App.tsx                   # Root component — Routes, Auth state, Modals
    ├── App.css                   # CSS (เดิมจาก Vite template — ไม่ได้ใช้งานจริง)
    ├── index.css                 # 🎨 Global Design System (หลัก)
    ├── assets/
    │   ├── hero.png              # Hero section image
    │   ├── react.svg
    │   └── vite.svg
    ├── components/
    │   ├── Header/
    │   │   └── Header.tsx        # Navigation Header (2-tier: top bar + nav bar)
    │   ├── Modal/
    │   │   ├── Login.tsx         # Login Modal (Supabase auth + audit log)
    │   │   └── Register.tsx      # Register Modal (Supabase + auto-classify + audit log)
    │   ├── Dashboard.tsx         # หน้าแรก (Hero + Action Cards)
    │   ├── About.tsx             # เกี่ยวกับโรงพยาบาล
    │   ├── Contact.tsx           # ติดต่อเรา (Form + Info)
    │   ├── News.tsx              # 📰 ข่าวสาร/ประกาศ (Public)
    │   ├── ConsultDoctor.tsx     # Teleconsultation (Video call + Chat UI)
    │   ├── BookAppointment.tsx   # จองนัดหมาย (Form)
    │   ├── Vault.tsx             # เพิ่มข้อมูลลับ (Auto-classify + Encrypt + audit log)
    │   ├── Records.tsx           # ดูข้อมูล Doctor/Patient (Supabase + Security + audit log)
    │   ├── TopSecret.tsx         # 🔴 เอกสารลับสุดยอด — Level 4 Only (Financial/Budget)
    │   ├── AuditLogViewer.tsx    # 📋 Audit Trail — Level 4 Only (ดูประวัติการเข้าถึง)
    │   └── MfaAuthenticator.tsx  # 🔐 TOTP MFA Component (ใช้ร่วมกันทุกหน้า)
    └── lib/
        ├── supabase.ts           # Supabase Client initialization
        ├── security.ts           # Bell-LaPadula + Classification + RLS
        ├── crypto.ts             # AES-GCM Encryption/Decryption (Web Crypto API)
        ├── totp.ts               # 🔑 TOTP Simulation (Time-based OTP)
        └── store.ts              # LocalStorage Data Store + Audit Log
```

---

## สถาปัตยกรรมระบบ

```
┌─────────────────────────────────────────────────────────┐
│                      Browser (Client)                    │
│                                                          │
│  ┌─────────────┐  ┌──────────┐  ┌─────────────────────┐ │
│  │  React App  │──│  Router   │──│     Components      │ │
│  │  (App.tsx)  │  │ (7 routes)│  │ (Dashboard, Records │ │
│  │             │  │           │  │  Vault, About, etc.) │ │
│  └──────┬──────┘  └──────────┘  └──────────┬──────────┘ │
│         │                                   │            │
│  ┌──────┴──────────────────────────────────┴──────────┐ │
│  │                    lib/ Layer                       │ │
│  │  ┌───────────┐  ┌──────────┐  ┌──────────────────┐ │ │
│  │  │ security  │  │  crypto  │  │     store        │ │ │
│  │  │ (BLP+RLS) │  │ (AES-GCM)│  │ (localStorage)   │ │ │
│  │  └───────────┘  └──────────┘  └──────────────────┘ │ │
│  │                    ┌──────────┐                      │ │
│  │                    │ supabase │                      │ │
│  │                    │ (client) │                      │ │
│  │                    └────┬─────┘                      │ │
│  └─────────────────────────┼───────────────────────────┘ │
└────────────────────────────┼─────────────────────────────┘
                             │ HTTPS
                   ┌─────────┴─────────┐
                   │   Supabase Cloud   │
                   │  ┌──────────────┐  │
                   │  │ users table  │  │
                   │  │ doctors table│  │
                   │  │ patients tbl │  │
                   │  └──────────────┘  │
                   └───────────────────┘
```

---

## ระบบ Routing

Entry point: `src/main.tsx` → `<BrowserRouter>` → `<App />`

| Path | Component | ต้อง Login | Level ขั้นต่ำ | คำอธิบาย |
|---|---|---|---|---|
| `/` | `Dashboard` | ❌ | — | หน้าแรก — Hero banner + 4 Action Cards |
| `/about` | `About` | ❌ | — | ประวัติโรงพยาบาล + สถิติ |
| `/news` | `News` | ❌ | — | 📰 ข่าวสาร/ประกาศของโรงพยาบาล |
| `/contact` | `Contact` | ❌ | — | ข้อมูลติดต่อ + Form |
| `/consult` | `ConsultDoctor` | ❌ | — | Teleconsultation UI (Video + Chat) |
| `/book-appointment` | `BookAppointment` | ❌ | — | ฟอร์มจองนัดหมาย |
| `/vault` | `Vault` | ✅ | 1+ | เพิ่มข้อมูลลับ (Auto-classify + Encrypt) |
| `/doctor-data` | `Records (viewType="doctor")` | ✅ | 1+ | ตาราง Doctor Directory |
| `/patient-data` | `Records (viewType="patient")` | ✅ | 1+ | ตาราง Patient Directory |
| `/top-secret` | `TopSecret` | ✅ | **4** | 🔴 เอกสารลับสุดยอด (Financial/Budget) |
| `/audit-log` | `AuditLogViewer` | ✅ | **4** | 📋 Audit Trail ประวัติการเข้าถึงระบบ |

> **Protected Routes**: ถ้า `user === null` จะ `<Navigate to="/" />` กลับหน้าแรก
> **Director-only Routes**: `/top-secret` และ `/audit-log` แสดงหน้า Access Denied ถ้า Level < 4

---

## ระบบ Authentication

### Login (`src/components/Modal/Login.tsx`)

- **วิธีการ**: Query ตาราง `users` ใน Supabase โดยตรง (`email` + `password`)
- **ไม่ได้ใช้** Supabase Auth — ใช้ Custom Table `users` แทน
- **Session**: เก็บใน `localStorage` ผ่าน `store.login(user)`
- **Login Flow**:
  1. User กรอก email + password
  2. Query: `supabase.from('users').select('*').eq('email', email).eq('password', password)`
  3. ถ้าพบ → `store.login(user)` → `window.location.href = '/'`
  4. ถ้าไม่พบ → แสดง error

### Register (`src/components/Modal/Register.tsx`)

- **Fields**: Email, First Name, Last Name, Password
- **Auto Clearance Level by Email**:
  - `@pdm.co.th` domain:
    - prefix `director` → Level 4 (Director)
    - prefix `dr.` / `doctor` → Level 3 (Doctor)
    - prefix `nurse` → Level 2 (Nurse)
    - default `@pdm.co.th` → Level 2 (Nurse)
  - อื่นๆ (gmail, hotmail ฯลฯ) → Level 1 (Patient/Guest)
- **Register Flow**:
  1. ตรวจ email ซ้ำ
  2. Insert into `users` table
  3. แสดง alert → สลับไปหน้า Login

### Session Management (`src/lib/store.ts`)

- `store.login(user)` → `localStorage.setItem('cyber_auth', JSON.stringify(user))`
- `store.logout()` → `localStorage.removeItem('cyber_auth')`
- `store.getCurrentUser()` → อ่านจาก localStorage
- **ไม่มี token expiration** — session อยู่จนกว่าจะ logout

---

## ระบบ Security & Access Control

### Bell-LaPadula Model (`src/lib/security.ts`)

ใช้หลัก **"No Read Up"** — ผู้ใช้ไม่สามารถอ่านข้อมูลที่มีระดับสูงกว่าตนเอง

| Level | ชื่อ | Role | สิทธิ์อ่าน |
|---|---|---|---|
| 1 | Public | Guest/Patient | เฉพาะ Level 1 + ข้อมูลตัวเอง (Level 3 ถ้า ownerId ตรง) |
| 2 | Internal | Nurse | Level 1-2 |
| 3 | Confidential | Doctor | Level 1-3 |
| 4 | **Top Secret** | Director | Level 1-4 (ทุกระดับ) + Financial/Budget data |

### Row-Level Security (RLS)

- สำหรับ Level 3 (Confidential) data: Patient (Level 1) สามารถอ่านได้ **เฉพาะ** ถ้า `asset.ownerId === user.id`
- implement ใน function `canReadData(user, asset)`

### Auto Data Classification (`autoClassifyData`)

ระบบจัดประเภทข้อมูลอัตโนมัติจากเนื้อหา:

| ตรวจพบ Keyword | Classification |
|---|---|
| `encryption key`, `database password`, `financial account`, `root access` | Level 4 (Top Secret) |
| `ehr`, `patient record`, `diagnosis`, `allergy`, `blood test`, Thai National ID (13 digits) | Level 3 (Confidential) |
| `internal`, `staff schedule`, `sop`, `standard operating procedure` | Level 2 (Internal) |
| ไม่ตรงกฎใดๆ | Level 1 (Public) |

### MFA Verification (TOTP-based)

- ข้อมูลระดับ Confidential ขึ้นไป ต้องผ่าน MFA
- **ใช้ TOTP Simulation** (`src/lib/totp.ts`) — รหัส 6 หลักที่เปลี่ยนทุก 30 วินาที
- **MfaAuthenticator Component** (`src/components/MfaAuthenticator.tsx`):
  - แสดงรหัส TOTP แบบ real-time พร้อม countdown timer
  - ปุ่ม Copy สำหรับคัดลอกรหัส
  - รองรับ grace period (รหัสจาก window ก่อนหน้ายังใช้ได้)
- ต้องกรอก MFA + Master Password เพื่อ unlock data
- ใช้ใน: `Records.tsx`, `TopSecret.tsx`

### Field-Level RBAC (Records.tsx)

- **Nurse (Level 2)** — เห็นเฉพาะข้อมูลพื้นฐาน:
  - Patient: ID, Name, DOB, Gender, Blood Type (ซ่อน Emergency Contact, Medical History)
  - Doctor: ID, Name, Specialty (ซ่อน License Number, Phone)
  - Detail Modal แสดงข้อความ 🔒 "Level 3+ required"
- **Doctor (Level 3+)** — เห็นข้อมูลทั้งหมด

---

## ระบบ Encryption (AES-GCM)

**ไฟล์**: `src/lib/crypto.ts`

ใช้ **Web Crypto API** สำหรับเข้ารหัส/ถอดรหัสข้อมูลฝั่ง Client

### สเปค

| Parameter | ค่า |
|---|---|
| Algorithm | AES-GCM |
| Key Derivation | PBKDF2 |
| Iterations | 100,000 |
| Key Length | 256-bit |
| Digest | SHA-256 |
| Salt | 16 bytes (random) |
| IV | 12 bytes (random) |

### Encryption Flow

1. สร้าง random salt (16 bytes) + IV (12 bytes)
2. Derive AES key จาก password ด้วย PBKDF2
3. Encrypt plaintext ด้วย AES-GCM
4. รวม `salt + iv + ciphertext` → encode เป็น Base64

### Decryption Flow

1. Decode Base64 → แยก salt (0-16), iv (16-28), ciphertext (28+)
2. Derive AES key จาก password + salt
3. Decrypt ด้วย AES-GCM + IV

### การใช้งาน

- ข้อมูล Level 3 (Confidential) และ Level 4 (Restricted) **จะถูกเข้ารหัสก่อนบันทึก**
- ต้องใช้ Master Password ในการดู

---

## ระบบ Data Store

**ไฟล์**: `src/lib/store.ts`

ใช้ **localStorage** เป็น data store ฝั่ง client สำหรับ:

| Key | ข้อมูล | คำอธิบาย |
|---|---|---|
| `cyber_users` | `User[]` | รายชื่อ users (default 4 คน) |
| `cyber_data` | `DataAsset[]` | ข้อมูลที่เก็บใน Vault |
| `cyber_auth` | `User` | Session ปัจจุบัน |
| `cyber_audit` | `AuditLog[]` | บันทึกการกระทำ |

### Default Users (LocalStorage)

| ID | Username | Level | Role |
|---|---|---|---|
| `patient-123` | patient_john | 1 | Patient |
| `staff-111` | reception_amy | 2 | Nurse |
| `doctor-456` | dr_smith | 3 | Doctor |
| `admin-789` | it_admin | 4 | Director |

> **Password ทุกคน**: `password123`

### Audit Logging

- `store.logAction(userId, action, targetId)` — บันทึกทุก action ลง `cyber_audit`
- ข้อมูล: id, userId, action, targetId, timestamp
- **ถูกเรียกใช้จริง** ในทุกจุดสำคัญ:
  - `Login.tsx` — LOGIN, LOGIN_FAILED
  - `Register.tsx` — REGISTER
  - `App.tsx` — LOGOUT
  - `Records.tsx` — VIEW_DOCTOR, VIEW_PATIENT, MFA_VERIFIED, MFA_FAILED, DECRYPT_RECORD
  - `Vault.tsx` — SAVE_DATA
  - `TopSecret.tsx` — ATTEMPT_VIEW_TOP_SECRET, MFA_VERIFIED, MFA_FAILED, DECRYPTED_TOP_SECRET
- **Audit Log Viewer**: หน้า `/audit-log` สำหรับ Director ดูประวัติการเข้าถึงทั้งหมด

---

## Supabase Database

### ตาราง `users`

| Column | Type | คำอธิบาย |
|---|---|---|
| id | UUID | Primary Key |
| email | text | Email (unique) |
| username | text | ชื่อ-สกุล |
| password | text | รหัสผ่าน (plaintext — สำหรับ demo) |
| clearance_level | integer | ระดับสิทธิ์ (1-4) |

### ตาราง `doctors`

| Column | Type | คำอธิบาย |
|---|---|---|
| id | UUID | FK → users.id |
| specialty | text | ความเชี่ยวชาญ |
| license_number | text | เลขใบอนุญาต |
| phone | text | เบอร์โทร |

> **Relation**: `doctors.id → users (username, clearance_level)` (JOIN query)

### ตาราง `patients`

| Column | Type | คำอธิบาย |
|---|---|---|
| id | UUID | FK → users.id |
| date_of_birth | text | วันเกิด |
| gender | text | เพศ |
| blood_type | text | กรุ๊ปเลือด |
| medical_history | text | ประวัติการรักษา |
| emergency_contact | text | ผู้ติดต่อฉุกเฉิน |

> **Relation**: `patients.id → users (username, clearance_level)` (JOIN query)

---

## รายละเอียด Components

### 1. `Header.tsx` — Navigation Header

- **โครงสร้าง 2 ระดับ**:
  - **Top Bar**: Logo ("Pandemic Hospital International Hospital") + Search bar + User info / Login button
  - **Nav Bar**: About Hospital, Consult Doctor, Book Appointment, Contact Us + (ถ้า login: Doctor's Data, Patient's Data)
- **Icons**: ShieldCheck (logo), LogOut, LogIn, DatabaseBackup, Search
- **Sticky**: `position: sticky; top: 0; z-index: 10`

### 2. `Dashboard.tsx` — หน้าแรก

- **Hero Banner**: พื้นหลัง `--hosp-red` + ข้อความ "Strength Doesn't Equal Good Health" + Search bar
- **4 Action Cards** (grid 4 columns):
  - 🟢 Find a Doctor → `/doctor-data`
  - 🔘 Doctor Consult → `/consult`
  - 🟤 Book Appointment → `/book-appointment`
  - 🟫 Contact Us → `/contact`

### 3. `Login.tsx` — Login Modal

- **Overlay**: Full screen dark backdrop + blur
- **Fields**: Email, Password
- **Auth**: Query `users` table ใน Supabase
- **ปุ่ม**: Login, สลับไป Register
- **Close button**: ✕ มุมขวาบน

### 4. `Register.tsx` — Register Modal

- **Fields**: Email, First Name, Last Name, Password
- **Auto Clearance**: กำหนด level จาก email domain อัตโนมัติ
- **Validation**: ตรวจ email ซ้ำก่อน insert
- **ปุ่ม**: Register, สลับไป Login

### 5. `Vault.tsx` — เพิ่มข้อมูลลับ

- **Form Fields**:
  - Document Title
  - Classification (Auto-detected) — แสดง badge ระดับ
  - Patient ID (Optional — สำหรับ RLS) — แสดงเฉพาะ Level ≥ 3
  - Sensitive Content (textarea)
  - Encryption Password — แสดงเฉพาะ Level ≥ 3
- **Auto Classification**: วิเคราะห์เนื้อหาและกำหนด level อัตโนมัติ
- **Encryption**: ข้อมูล Level 3-4 จะเข้ารหัส AES-GCM ก่อนบันทึก
- **บันทึกลง**: localStorage ผ่าน `store.saveDataAsset()`
- **Redirect**: ไปหน้า `/patient-data` หลังบันทึก

### 6. `Records.tsx` — ดูข้อมูล Doctor/Patient

- **2 modes**: `viewType="doctor"` หรือ `viewType="patient"`
- **Data Source**: Supabase (JOIN กับ `users` table)
- **Doctor Table Columns**: ID, Name, Specialty, License, Phone, Level, Action
- **Patient Table Columns**: ID, Name, DOB, Gender, Blood Type, Emergency Contact, Action
- **RLS for Patient**: Level 1 users เห็นเฉพาะข้อมูลตัวเอง
- **View Detail Modal**:
  - ข้อมูล Level < 3 → เปิดดูได้ทันที
  - ข้อมูล Level ≥ 3 → ต้องผ่าน MFA (123456) + Master Password
  - หลัง verify → แสดงข้อมูลเต็ม (decrypt)

### 7. `About.tsx` — เกี่ยวกับโรงพยาบาล

- **Layout**: 2 columns (Text + Stats panel)
- **เนื้อหา**: Our History (1998), Digital Transformation (2015), Our Mission Today
- **Stats Panel**: Year 1998, 1.5M+ patients, 350+ specialists, Tier 4 security

### 8. `Contact.tsx` — ติดต่อเรา

- **Layout**: 2 columns (Contact Info + Contact Form)
- **Info**: Phone, Email, Address, Operating Hours
- **Form Fields**: Full Name, Email, Subject, Message
- **Submit**: Simulate sending → แสดง success message 3 วินาที

### 9. `ConsultDoctor.tsx` — Teleconsultation

- **Layout**: 2 columns (Video + Chat)
- **Video Section**: Mock video call UI + camera/mic controls + self-view
- **Chat Section**: Live chat interface + simulated doctor reply
- **Controls**: Toggle Mic, Toggle Video, End Call
- **Auto Reply**: Doctor จะตอบอัตโนมัติหลัง 2 วินาที

### 10. `BookAppointment.tsx` — จองนัดหมาย

- **Form Sections**: Department & Doctor → Date & Time → Patient Details
- **Departments**: Cardiology, Neurology, Pediatrics, General Medicine
- **Doctors**: Dr. John Smith, Dr. Jane Doe, Dr. Albert Lee
- **Submit**: แสดง ✅ Confirmation message 4 วินาที

---

## ระบบ CSS / Design System

**ไฟล์หลัก**: `src/index.css`
**Font**: Inter (Google Fonts — weights: 300, 400, 500, 600, 700)

### Color Palette

| Variable | สี | ใช้สำหรับ |
|---|---|---|
| `--bg-color` | `#f8fafc` | Background |
| `--surface-color` | `#ffffff` | Card/Panel surfaces |
| `--surface-border` | `#e2e8f0` | Borders |
| `--text-main` | `#0f172a` | Primary text |
| `--text-muted` | `#64748b` | Secondary text |
| `--accent-primary` | `#0284c7` | Buttons, links (Blue) |
| `--accent-secondary` | `#8b5cf6` | Purple accent |
| `--accent-danger` | `#ef4444` | Error, danger (Red) |
| `--accent-warning` | `#f59e0b` | Warnings (Amber) |
| `--accent-success` | `#10b981` | Success (Emerald) |
| `--hosp-red` | `#8b252c` | Hospital brand (Hero) |
| `--hosp-green` | `#00a87e` | Hospital brand |
| `--hosp-gray` | `#808285` | Hospital brand |
| `--hosp-tan` | `#c5a975` | Hospital brand |
| `--hosp-brown` | `#8d6b63` | Hospital brand |

### UI Components

| Class | คำอธิบาย |
|---|---|
| `.glass-panel` | Card container — white bg, border, shadow |
| `.hosp-header` | Sticky header |
| `.hosp-top-bar` | Header top section |
| `.hosp-nav-bar` | Navigation bar |
| `.hosp-nav-link` | Nav link with hover underline |
| `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-danger` | Button styles |
| `.form-group`, `.form-label`, `.form-input`, `.form-textarea` | Form elements |
| `.badge`, `.badge-public/internal/confidential/restricted` | Security level badges |
| `.container` | Max-width container |
| `.grid-cols-2`, `.grid-cols-3` | Grid layouts |
| `.hero-banner`, `.hero-search` | Dashboard hero section |
| `.action-card`, `.action-cards-container` | Dashboard action cards |
| `.data-table` | Data table styling |
| `.animate-fade-in` | Fade-in animation |
| `.bg-hosp-green/gray/tan/brown` | Background color utilities |

### Theme

- **Light Theme เท่านั้น** — ไม่มี Dark Mode
- **Design Style**: Clean, Professional, Hospital-themed

---

## Change Log

| วันที่ | การเปลี่ยนแปลง | ไฟล์ที่เกี่ยวข้อง |
|---|---|---|
| 2026-05-19 | สร้างเอกสาร SYSTEM_ARCHITECTURE.md — บันทึกสถานะระบบเริ่มต้น | `SYSTEM_ARCHITECTURE.md` |
| 2026-05-19 | เปลี่ยนชื่อ Level 4 จาก "Restricted" → "Top Secret" ตาม PDF spec | `security.ts`, `index.css`, `Vault.tsx`, `Records.tsx` |
| 2026-05-19 | เพิ่มหน้า Top Secret — เอกสารลับสุดยอด (Financial/Budget) สำหรับ Director only | `TopSecret.tsx`, `App.tsx`, `Header.tsx` |
| 2026-05-19 | เพิ่มหน้า News & Announcements — ข่าวสารสาธารณะ | `News.tsx`, `App.tsx`, `Header.tsx` |
| 2026-05-19 | เพิ่มหน้า Audit Log Viewer — ดูประวัติการเข้าถึงระบบ สำหรับ Director only | `AuditLogViewer.tsx`, `App.tsx`, `Header.tsx` |
| 2026-05-19 | เพิ่ม Audit Logging จริงในทุกจุดสำคัญ (Login, Logout, Register, View, Decrypt) | `Login.tsx`, `Register.tsx`, `App.tsx`, `Records.tsx`, `Vault.tsx` |
| 2026-05-19 | เพิ่ม Field-Level RBAC — Nurse เห็นเฉพาะข้อมูลพื้นฐาน, Doctor เห็นทั้งหมด | `Records.tsx` |
| 2026-05-19 | เปลี่ยน MFA จาก Mock (123456) เป็น TOTP Simulation พร้อม Authenticator UI | `totp.ts`, `MfaAuthenticator.tsx`, `Records.tsx`, `TopSecret.tsx` |

---

> ⚠️ **หมายเหตุสำหรับผู้พัฒนา**: เมื่อมีการปรับปรุงระบบ (เพิ่ม/ลบ/แก้ไข component, เปลี่ยน logic, เปลี่ยน database schema ฯลฯ) **ต้องอัปเดตไฟล์นี้ทุกครั้ง** เพื่อให้เป็น source of truth ที่ถูกต้องเสมอ
