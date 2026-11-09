# FaceAttend — Enterprise Face Recognition Attendance System

A modern, enterprise-grade, high-performance Login Interface built for **Face Recognition Attendance Systems**. Designed with a **Pure White + Emerald Green** theme inspired by modern biometric SaaS applications.

---

## 🎨 Design System & Color Palette

| Token | Hex Code | Purpose |
|---|---|---|
| **Background** | `#FFFFFF` | Pure white interface, clean cards and views |
| **Primary Green** | `#22C55E` | Buttons, active badges, biometric indicators, logo mark |
| **Dark Green** | `#16A34A` | Hover states, active text accents, focus outlines |
| **Light Green** | `#DCFCE7` | Pill badges, subtle glowing auras, icon containers |
| **Heading** | `#374151` | Primary titles, input labels, key emphasis text |
| **Description** | `#9CA3AF` | Subtitles, field placeholders, tertiary text |
| **Border** | `#E5E7EB` | Soft borders, separators, input outlines |

---

## 🖥️ Layout & Features

### 1. Left Section (Branding & Biometric Showcase)
- **FaceAttend Branding:** Emerald green logo with biometric icon and Enterprise badge.
- **Storytelling:** "Welcome Back!" & "Sign in to manage your attendance system."
- **Minimal Face Recognition Illustration:**
  - Viewfinder with corner target brackets in `#22C55E`.
  - Geometric facial landmark mesh SVG with animated laser scan line.
  - Live AI indicators: "Anti-Spoofing 3D", "MATCH CONFIRMED · 99.8%".
  - Low-latency telemetry cards (&lt; 300ms verification, Multi-terminal sync).
  - Floating badges for touchless attendance and edge AI verification.

### 2. Right Section (Enterprise Login Card)
- **Welcome Back Header:** Clean typography with context subtitle.
- **Admin Login Option:** Segmented role toggle (Staff / Operator vs. Administrator Mode with optional Security Token / PIN).
- **Email Address Field:** Icon integration, format validation, and immediate feedback.
- **Password Field:** Password visibility toggle (Show/Hide with Eye/EyeOff icons).
- **Remember Me Functionality:** Persists email in `localStorage` across sessions.
- **Forgot Password Modal:** Interactive email reset modal with validation and server communication.
- **Green Sign In Button:** Emerald green (`#22C55E` &rarr; `#16A34A`), smooth hover, active press animations, and loading spinner state.
- **Real Backend Authentication API Integration:**
  - Connects to `POST /api/auth/login` (configurable at runtime or via `.env`).
  - No fake or hardcoded login success. Real error feedback for invalid credentials or offline servers.
  - Interactive **API Settings Modal** to test endpoint reachability and view the expected JSON payload schema.
- **Biometric Face Scan Modal:**
  - Interactive webcam face scan kiosk simulation for live face attendance preview.
- **Enterprise Footer:**
  - 256-Bit SSL Encryption, SOC2 Type II, and ISO 27001 badges.
  - Live terminal telemetry indicator ("All Terminals Online").
  - Biometric Privacy and Help Desk links.

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```

### 3. Production Build
```bash
npm run build
```

### 4. Lint Check
```bash
npm run lint
```

---

## 🔌 Backend Authentication API Integration

The application communicates with your backend authentication endpoint using a standard JSON payload:

### Request: `POST /api/auth/login`
```json
{
  "email": "operator@organization.com",
  "password": "yourPasswordHere",
  "role": "operator"
}
```

### Expected Response:
```json
{
  "token": "jwt-token-string",
  "user": {
    "email": "operator@organization.com",
    "name": "Alex Carter",
    "role": "operator"
  }
}
```

To configure your backend URL, either:
1. Update `VITE_API_URL` in `.env`
2. Or click **API Settings** in the login card footer to configure the endpoint directly in the browser.
