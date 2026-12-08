# AssessIQ — Mini Online Test Application (MERN Stack)

AssessIQ is a full-stack online examination platform built with **MongoDB, Express.js, React (Vite), Node.js, and Tailwind CSS**. It is engineered with strict server-side security controls, server-authoritative exam timing, atomic single-submission guarantees, detailed score analytics, and role-based admin question management.

---

## Technology Stack

- **Frontend:** React 18 (Vite), React Router DOM, Tailwind CSS v4, Axios, Lucide React
- **Backend:** Node.js, Express.js, Helmet, CORS, Express Rate Limit
- **Database:** MongoDB + Mongoose
- **Authentication & Security:** JWT (JSON Web Tokens), bcrypt password hashing (12 salt rounds)

---

## Key Security & Exam Integrity Features

1. **Answer Key Protection:** `correctAnswer` and `explanation` are stripped from all exam endpoints (`/api/tests/start`, `/api/tests/active`, `/api/tests/:attemptId/questions`). Answers are evaluated strictly on the server and revealed only after the attempt is finalized.
2. **Server-Authoritative 10-Minute Timer:** `startedAt` and `expiresAt` are persisted in MongoDB. Remaining time is calculated from the server clock (`serverTime` & `expiresAt`), so refreshing, closing/reopening the browser, or tampering with client storage cannot reset or extend the exam.
3. **Atomic Single Submission:** `POST /api/tests/:attemptId/submit` and `POST /api/tests/:attemptId/auto-submit` use a single-document atomic MongoDB state transition (`in_progress` → `submitting` → `completed` / `auto_submitted`) to reject duplicate/concurrent submissions.
4. **One Active Attempt Constraint:** A partial unique index on `TestAttempt` ensures a user can never have more than one `in_progress` test at a time.
5. **Automatic Timeout Finalization:** Expired attempts are finalized automatically via a background sweeper and whenever active state, dashboard, history, or result endpoints are accessed. Late manual submissions after `expiresAt` are rejected while preserving previously saved answers.
6. **Role-Based Access Control (RBAC):** Admin routes (`/api/admin/*`) and pages (`/admin/*`) are guarded by `protect` + `requireAdmin` middleware and `AdminRoute`.

---

## Project Structure

```text
├── backend/
│   ├── src/
│   │   ├── config/          # Environment & MongoDB connection
│   │   ├── controllers/     # Auth, Test, and Admin route handlers
│   │   ├── middleware/      # JWT auth, admin guard, validation, error handler
│   │   ├── models/          # User, Question, TestAttempt Mongoose schemas
│   │   ├── routes/          # Express REST API routers
│   │   ├── utils/           # Seed script, admin creator, atomic evaluator, validators
│   │   ├── app.js           # Express app setup
│   │   └── server.js        # Server entrypoint & expiry sweeper
│   ├── tests/               # Integration & security test suite
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components & route guards
│   │   ├── context/         # AuthContext & ToastContext
│   │   ├── hooks/           # useAuth, useToast, useCountdown
│   │   ├── layouts/         # AuthLayout, DashboardLayout, ExamLayout
│   │   ├── pages/           # All 11 application pages
│   │   ├── services/        # Axios API client & domain services
│   │   ├── utils/           # Formatters & validators
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── .env.example
└── README.md
```

---

## Environment Variables

Copy the example `.env` files before running in a new environment:

### Backend (`backend/.env`)

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/assessiq_exam
JWT_SECRET=replace_with_a_strong_random_jwt_secret_key
JWT_EXPIRES_IN=7d
TEST_DURATION_SECONDS=600
QUESTIONS_PER_TEST=10
PASSING_PERCENTAGE=60
CLIENT_URL=http://localhost:5173
```

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:5000/api
```

---

## Installation & Running Locally

### Prerequisites
- **Node.js** v18+ (tested with v24.21.0)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or MongoDB Atlas URI

### 1. Install Backend Dependencies & Seed Questions

```bash
cd backend
npm install
cp .env.example .env   # Edit JWT_SECRET and MONGODB_URI as needed
npm run seed           # Seeds 20 initial MCQ questions (also auto-seeds on startup if empty)
```

### 2. Create the First Admin Account

Use the included CLI utility to create a new admin account (or promote an existing user by email):

```bash
cd backend
npm run create-admin -- "Admin Name" "admin@example.com" "StrongAdminPass@123"
```

> Password requirements: at least 8 characters, including 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.

### 3. Start the Backend Server

```bash
cd backend
npm run dev
```

The API server runs on `http://localhost:5000`.

### 4. Install & Start the Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The React application runs on `http://localhost:5173`.

---

## Running Backend Integration Tests

```bash
cd backend
npm test
```

This runs the automated integration suite (`tests/api.test.js`) against a dedicated test database (`assessiq_exam_test`) verifying authentication, answer protection, server-authoritative timers, atomic double-submission prevention, timeout auto-submission, history isolation, and admin RBAC.

---

## Deploying as a Single Project on Vercel

This repository is pre-configured for **single-project Vercel Services deployment** using [`vercel.json`](vercel.json), [`backend/index.js`](backend/index.js), and [`frontend/vercel.json`](frontend/vercel.json):

1. Create a cloud MongoDB database on **MongoDB Atlas** and copy your connection string (`MONGODB_URI`).
2. In **Vercel**, import the repository with **Root Directory = `.` (repository root)**.
3. Add these **Environment Variables** in Vercel Project Settings:
   - `MONGODB_URI`: Your MongoDB Atlas connection string
   - `JWT_SECRET`: A strong random 64+ character secret
   - `PASSING_PERCENTAGE`: `60` (optional)
   - `TEST_DURATION_SECONDS`: `600` (optional)
   - `QUESTIONS_PER_TEST`: `10` (optional)
4. Click **Deploy**. Vercel builds `frontend/dist` for `/` and deploys Express as `/api/*` on the same domain.
5. Create your first admin account against the production database from your local terminal:
   ```bash
   cd backend
   $env:MONGODB_URI="your_mongodb_atlas_uri"
   npm run create-admin -- "Admin Name" "admin@example.com" "StrongAdminPass@123"
   ```
