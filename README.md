# Smart Attendance System — Face Recognition & Biometric Management

A modern, enterprise-grade, high-performance web application built with **React.js**, **Tailwind CSS**, **Recharts**, and **Lucide React**. Designed with a **Pure White + Emerald Green** theme.

---

## 🎨 Design Theme & Palette

| Token | Hex Code | Purpose |
|---|---|---|
| **Background** | `#FFFFFF` | Pure white interface, cards, and canvas |
| **Primary Green** | `#22C55E` | Buttons, active markers, biometric indicators, logo mark |
| **Dark Green** | `#16A34A` | Hover states, active text accents, focus outlines |
| **Light Green** | `#DCFCE7` | Pill badges, subtle glowing auras, icon containers |
| **Text** | `#0F172A` | Primary headings, body text, data numbers (Slate 900) |
| **Border** | `#E5E7EB` | Soft borders, separators, input outlines |

---

## 🖥️ Application Architecture

### 1. Dashboard Layout (`src/components/DashboardPage.jsx`)
* **Sidebar Navigation (`Sidebar.jsx`):**
  * Smart Attendance logo with biometric scanner badge and application name.
  * Nav items with Lucide React icons:
    * **Dashboard (Active)**
    * **Student Management**
    * **Face Recognition**
    * **Attendance Records**
    * **Reports & Analytics**
    * **Settings**
  * Hardware telemetry badge (*"Terminals Online · AI Match Engine v4.2"*).
  * Logout action (switches back to Login Page).
  * Mobile responsive toggle & off-canvas drawer.

* **Top Navigation (`TopNavigation.jsx`):**
  * Page title that dynamically updates per active menu view.
  * Working real-time search bar that filters students and logs instantly.
  * Notification center with unread badge and dropdown feed.
  * User profile with avatar, name, and administrative role.
  * Current date indicator.

* **Statistics Cards (`StatCards.jsx`):**
  * **Total Students:** 1,450 (`+4.2% vs last term`)
  * **Present Today:** 1,328 (`+2.8% vs yesterday`)
  * **Absent Today:** 74 (`-1.4% reduced by 12`)
  * **Attendance Percentage:** 91.6% (`+3.1% above target`)

* **Attendance Overview Chart (`AttendanceChart.jsx`):**
  * Built with **Recharts** (`ResponsiveContainer`, `BarChart`, `Bar`, `XAxis`, `YAxis`, `Tooltip`).
  * Grouped weekly breakdown showing **Present** (`#22C55E`), **Late** (`#F59E0B`), and **Absent** (`#F43F5E`).
  * Custom sleek tooltip with hover stats and totals.

* **Today's Attendance Summary (`TodaySummaryCard.jsx`):**
  * Clean progress breakdown with a multi-segment progress bar.
  * Exact counts and percentage pills for Present, Late, and Absent categories.

* **Recent Attendance Table (`RecentAttendanceTable.jsx`):**
  * Displays Student ID, Name & Avatar, Department, Date, Check-in Time, Terminal/Confidence, and Status.
  * Colored status badges:
    * **Present:** `#DCFCE7` background with `#16A34A` text
    * **Late:** Amber badge with amber text
    * **Absent:** Rose badge with rose text
  * Real-time search filter and status filter pills (`All`, `Present`, `Late`, `Absent`).

* **Interactive Sub-Views:**
  * **Student Management:** Student directory, Face ID enrollment status, and enrollment actions.
  * **Face Recognition Terminals:** Live biometric scanning viewport, target landmark lock, and terminal telemetry.
  * **Attendance Records:** Historical audit logs with date picker filters and CSV export.
  * **Reports & Analytics:** Departmental breakdown benchmarks and compliance rates.
  * **Settings:** Biometric match threshold, late arrival grace window, 3D anti-spoofing toggle, and API URL config.

---

### 2. Login Page (`src/components/LoginCard.jsx` & `BrandingSection.jsx`)
* Fully preserved Pure White + Emerald Green login interface.
* Password visibility toggle, Remember Me persistence, and Forgot Password modal.
* Operator / Admin role toggle.
* Real backend authentication integration with `POST /api/auth/login`.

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

### 4. Lint Check (0 Warnings, 0 Errors)
```bash
npm run lint
```
