<div align="center">

# 🚀 JobPilot

### Your personal command center for the job hunt.

Track applications, manage recruiter conversations, plan your day, and never miss a follow-up — all in one fast, private, installable web app.

[![Live Demo](https://img.shields.io/badge/Live_Demo-sarf--jobpilot.vercel.app-2563eb?style=for-the-badge&logo=vercel&logoColor=white)](https://sarf-jobpilot.vercel.app/)
![React](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=black)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169e1?style=for-the-badge&logo=postgresql&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5-7952b3?style=for-the-badge&logo=bootstrap&logoColor=white)

**[🌐 Open the Live App](https://sarf-jobpilot.vercel.app/)** · **[📖 Short Docs](./documentation/JobPilot%20Documentation%20(Short).docx)** · **[📚 Full Technical Docs](./documentation/JobPilot%20Documentation%20(Long).docx)**

</div>

---

## 📌 Overview

**JobPilot** is a full-stack job search tracker built with **React**, **FastAPI**, and **PostgreSQL**. A job hunt means juggling dozens of applications, recruiters, deadlines and follow-ups, and JobPilot gives you one clean dashboard for all of it.

You create an **account**, sign in, and your data is stored securely in the cloud — synced across devices, not tied to one browser. Passwords are hashed with bcrypt, sessions use HTTP-only JWT cookies, and every API call is scoped to your user ID.

What makes it more than a spreadsheet:

- ⏰ **Built-in follow-up engines** automatically move stale applications to *Follow-up* and then *No Response*, and flag contacts who haven't replied.
- 📊 **History-aware analytics** count an interview even if the application was later rejected.
- 🔥 **Daily streaks, tasks and logs** keep you consistent.
- 🎯 **Multi-role career profiles** — maintain a separate resume, portfolio, skills and projects per role you target.
- 📱 **Installable as a PWA** on desktop and mobile.

---

## 💡 Why I Built JobPilot

Job hunting isn't just about finding a job. It's about dealing with uncertainty, unanswered messages, countless applications, and the pressure of figuring out what's next. I've experienced that struggle myself, so I built **JobPilot** to bring some order to the chaos — not just as a developer building a project, but as someone navigating the journey firsthand.

Built from personal experience, with the hope of making someone else's job search a little easier.

---

## 🔐 Authentication

- **Register / Login / Logout** with email + password
- Passwords hashed with **bcrypt**
- Sessions use **HTTP-only JWT cookies** (not readable from JavaScript)
- **Per-user data isolation** — every API query is scoped by user ID
- Same account works on multiple devices — data syncs via the cloud

---

## ✨ Key Features

### 📊 Dashboard
- At-a-glance cards: **Total Apps, Interviews, Offers, Rejections, Contacts**
- Stats are calculated from each application's **status history**, not just its current status
- **Application Pipeline** bar chart (Recharts)
- Recent applications, recent networking activity, and a **Career Snapshot** with your role-specific links
- 🔥 **Day Streak** badge for consecutive days of activity
- Today's pending tasks (including upcoming ones) and daily log preview

### 💼 Applications
- Add, edit, view and delete applications with company, role, location, employment type, work mode, source, salary, recruiter, job URL and notes
- Search by company or title, and filter by status or source
- Full **status timeline** for every application
- ⚡ **Auto follow-ups**: a 5-day follow-up date is set automatically, and stale applications are moved to **Follow-up**, then **No Response**
- 8 pipeline statuses: Applied · Assessment · Interview · Follow-up · Selected · Rejected · No Response · Withdrawn

### 🤝 Contacts (People & Networking)
- Track recruiters, HR, employees, developers and alumni
- Log a **conversation history** for every contact
- Track response status and referral status
- Link contacts to applications at the same company
- ⚡ **Auto follow-ups**: a 3-day follow-up date is set automatically, and contacts who haven't replied are marked **No Response**
- 5 response statuses: Not Contacted · Message Sent · In Conversation · Follow-up · No Response

### ✅ Daily Activity
- Date-based task manager with priorities and categories
- A **Daily Log** with four prompts: accomplished, problems, tomorrow, other notes
- A **Pending Follow-ups** panel that collects every due application and contact
- Configurable daily goals (for example, "Apply to 10 companies", "Contact 5 recruiters")
- Optional motivational quote cards

### ⚙️ Settings
- **Profile** with photo upload (stored in the database)
- **Career Roles** — maintain multiple role-specific profiles, each with a resume URL, portfolio URL, skills, projects (with descriptions) and an "about me". One role is marked as the **primary** role.
- **Preferences**: light/dark theme, daily goals, feature toggles
- **Category manager** for application sources, contact types and task categories. Renaming or deleting a category updates all existing records.
- **Data & Export**:
  - 📦 JSON backup and restore
  - 🧠 **AI Career Brief**: a detailed Markdown summary of your search (profile, roles, applications grouped by status, contacts, follow-ups due, tasks, streaks and recent logs) with a strong coaching prompt that you can paste into ChatGPT or Claude
- 🗑️ Danger Zone to clear all data

### 🧭 Everywhere
- Live clock, quick-add menu and a notifications bell in the top bar
- Fully responsive with a collapsible mobile sidebar
- Light and dark themes

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend Framework** | React 19 (Create React App / `react-scripts` 5) |
| **Routing** | React Router 7 |
| **State** | React Context API (`AuthContext`, `DataContext`, `ToastContext`) |
| **UI & Styling** | Bootstrap 5 + custom CSS variables |
| **Charts** | Recharts |
| **Icons** | Lucide React |
| **Backend Framework** | FastAPI (Python 3.12) |
| **ORM & Validation** | SQLAlchemy 2.x + Pydantic v2 |
| **Authentication** | JWT (`python-jose`) + `passlib[bcrypt]` + HTTP-only cookies |
| **Database** | PostgreSQL (Neon) |
| **Frontend Hosting** | Vercel |
| **Backend Hosting** | Render |

---

## 🗂️ Project Structure

```
JobPilot/
├── documentation/            # Project Docs (Short & Long)
├── frontend/                 # React app (Create React App)
│   ├── public/
│   ├── src/
│   │   ├── App.js            # Providers + routes
│   │   ├── index.js          # Entry point
│   │   ├── api/              # client.js (fetch wrapper)
│   │   ├── context/          # AuthContext, DataContext, ToastContext
│   │   ├── pages/            # Dashboard, Applications, People, DailyActivity, Settings, Login, Register
│   │   ├── components/       # layout/, auth/, settings/, applications/, contacts/, tasks/, dashboard/, ui/
│   │   ├── data/             # constants, defaults, quotes
│   │   ├── utils/            # aiBrief, dates, ids, stats
│   │   └── styles/           # variables, global, overrides
│   ├── vercel.json           # SPA rewrite rule
│   └── package.json
├── backend/                  # FastAPI app
│   ├── app/
│   │   ├── main.py           # App entry, CORS, routers
│   │   ├── config.py         # Settings (env vars)
│   │   ├── db.py             # SQLAlchemy engine + session
│   │   ├── models.py         # 9 database tables
│   │   ├── schemas.py        # Pydantic models (camelCase aliases)
│   │   ├── security.py       # JWT + bcrypt + cookie helpers
│   │   ├── seed.py           # Default profile/preferences/categories per new user
│   │   ├── helpers.py        # Date helpers + follow-up engines
│   │   └── routers/          # auth, profile, preferences, categories, applications,
│   │                         # contacts, tasks, daily_notes, career_roles, data_io, bootstrap
│   ├── requirements.txt
│   ├── .env.example
│   └── run.ps1
└── README.md
```

---

## 🏁 Getting Started

### Use the live app

The fastest way: open **[sarf-jobpilot.vercel.app](https://sarf-jobpilot.vercel.app/)** and **create an account**. Your data is saved server-side and works across devices.

### Run locally

The app has two processes — a **FastAPI backend** and a **React frontend**. You'll need a free **[Neon](https://neon.tech)** PostgreSQL database (or any Postgres connection string).

#### 1. Backend

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv
# Windows:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env from the example and fill in your values
cp .env.example .env
```

Fill in `backend/.env`:

```
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
JWT_SECRET=<a long random string>
FRONTEND_ORIGIN=http://localhost:3000
COOKIE_SECURE=false
COOKIE_SAMESITE=lax
```

Start the server:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify: **http://127.0.0.1:8000/api/health** should return `{"ok":true,"db":true}`.
The API docs are available at **http://127.0.0.1:8000/docs**.

#### 2. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Create .env pointing at the local backend
echo "REACT_APP_API_URL=http://localhost:8000" > .env

# Start the dev server
npm start
```

The app opens at **http://localhost:3000**. Register an account and you're in.

### Available Scripts (frontend)

| Command | What it does |
|---|---|
| `npm start` | Runs the React app in development mode with hot reload |
| `npm run build` | Creates an optimized production build in `/build` |
| `npm test` | Runs the test runner |

---

## 📲 Install as an App (PWA)

JobPilot ships with a web app manifest and icons, so you can install it like a native app:

| Platform | How to install |
|---|---|
| **Chrome / Edge (desktop)** | Click the **install icon** in the address bar, or open the browser menu and choose **Install JobPilot** |
| **Android (Chrome)** | Menu (⋮) → **Install app** or **Add to Home screen** |
| **iPhone / iPad (Safari)** | Tap **Share** → **Add to Home Screen** |

Once installed, JobPilot opens in its own window with no browser chrome.

> ℹ️ JobPilot does not register a service worker, so it needs to be loaded online at least once per session; offline mode is not currently supported.

---

## 🔒 Privacy

**Your data is stored in the cloud, tied to your account.**

- All applications, contacts, tasks, notes, profile details, career roles and your profile photo are stored in a **PostgreSQL database (Neon)**, associated with your user account.
- **Passwords are hashed with bcrypt** — they are never stored in plain text.
- Sessions use **HTTP-only JWT cookies** — they cannot be read from JavaScript, and are protected against XSS-based token theft.
- **Per-user data isolation** — every API query is scoped by your user ID. You can only see and modify your own data.
- **Export or delete anytime** — go to **Settings → Data & Export** for a full JSON backup, or **Settings → Danger Zone → Clear All Data** to wipe everything.
- The only external requests are the background images for the optional motivational quote cards (loaded from Unsplash). You can turn them off in **Settings → Preferences**.

⚠️ **Back up regularly** — even in the cloud, a local JSON backup is good practice: go to **Settings → Data & Export → JSON Backup**.

---

## 🛣️ Ideas for the Future (Version 2)

- **Kanban Board**: A drag-and-drop board view for the application pipeline.
- **Browser Extension**: A Chrome extension to save job postings directly into JobPilot with one click.
- **AI Resume Tailor**: Integrate an AI API to automatically tailor your resume for a specific job description.
- **Interview Prep Tracker**: A new tab to save common questions and your answers for specific companies.
- **Offline Support**: Full PWA offline support using a service worker.
- **Agentic AI Integration**: Let an AI agent read your AI Career Brief, suggest follow-ups, and draft messages directly in the app.
- **Auth Hardening**: Rate-limiting on auth endpoints, refresh tokens with shorter JWT expiry, and session revocation.
- **Email Verification**: Confirm email addresses on signup with a verification link.

---

## 🚀 Deploying It Yourself

The live app is deployed on **Vercel** (frontend), **Render** (backend), and **Neon** (PostgreSQL). To deploy your own copy:

1. **Database**: Create a free project at [neon.tech](https://neon.tech) and copy the connection string.
2. **Backend on Render**:
   - New → Web Service → connect the repo → **Root Directory** = `backend`
   - **Runtime**: Python 3.12 (set env var `PYTHON_VERSION=3.12.8`)
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Env vars: `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_ORIGIN=https://<your-vercel-url>`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`
3. **Frontend on Vercel**:
   - Import the repo → **Root Directory** = `frontend`
   - Env var: `REACT_APP_API_URL=https://<your-render-service>.onrender.com`
   - Redeploy.

> ⚠️ **Cross-site cookies:** since Vercel and Render are on different domains, the backend must set `SameSite=None; Secure` (via the `COOKIE_SECURE` and `COOKIE_SAMESITE` env vars) and `FRONTEND_ORIGIN` must exactly match your Vercel URL — no trailing slash.

---

<div align="center">

Built with ☕, React and FastAPI by **[Mohamed Sarfaras](https://github.com/mohamedsarfaras)**

⭐ If JobPilot helps your job search, consider starring the repo!

</div>
