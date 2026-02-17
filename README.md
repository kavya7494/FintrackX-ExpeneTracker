# FinTrack X — AI-Powered Personal Finance Analytics SaaS

A production-ready full-stack fintech application built with the MERN stack, featuring multi-wallet management, transaction tracking, budget monitoring, AI-powered insights, PDF reports, and a premium dark/light UI.

---

## 🚀 Tech Stack

### Backend
- **Node.js** + **Express.js**
- **MongoDB** (Mongoose ODM)
- **JWT** (access + refresh token rotation)
- **bcryptjs** / **Helmet** / **CORS** / **Rate Limiting**
- **PDFKit** (financial report generation)
- **Nodemailer** (email notifications)

### Frontend
- **React 18** (Vite 5)
- **Redux Toolkit** (global state)
- **React Router 6**
- **Tailwind CSS 3.4** (dark mode, glassmorphism)
- **Framer Motion** (animations)
- **Recharts** (charts & analytics)
- **React Hook Form** + **Zod** (validation)
- **Axios** (HTTP client with interceptors)

---

## 📁 Project Structure

```
fintrack-x/
├── backend/
│   ├── config/          # DB connection, constants
│   ├── controllers/     # Route handlers
│   ├── middlewares/      # Auth, error handling, rate limiting
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express routes
│   ├── services/        # Email, insights, PDF
│   ├── utils/           # Helpers, validators, token utils
│   ├── server.js        # Express app entry
│   ├── seed.js          # Database seeder
│   └── .env             # Environment variables
├── frontend/
│   ├── src/
│   │   ├── app/         # Redux store, App router
│   │   ├── components/  # Reusable UI components
│   │   ├── features/    # Redux slices (auth, wallets, etc.)
│   │   ├── hooks/       # Custom React hooks
│   │   ├── layouts/     # MainLayout, AuthLayout, Sidebar
│   │   ├── pages/       # All page components
│   │   └── utils/       # API client, helpers
│   └── index.html
└── README.md
```

---

## ⚡ Quick Start

### Prerequisites
- **Node.js** >= 18
- **MongoDB** (local or Atlas)

### 1. Clone & Configure

```bash
cd fintrack-x/backend
cp .env.example .env
# Edit .env with your MongoDB URI and secrets
```

### 2. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 3. Seed Database (Optional)

```bash
cd backend
npm run seed
```

This creates demo data: 3 users, 6 wallets, 108 transactions, 9 budgets.

### 4. Run Development Servers

```bash
# Terminal 1 — Backend (port 5000)
cd backend
npm run dev

# Terminal 2 — Frontend (port 5173)
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 🔑 Demo Credentials

| Role  | Email               | Password   |
|-------|---------------------|------------|
| Admin | admin@fintrack.com  | Admin@123  |
| User  | demo@fintrack.com   | Demo@123   |
| User  | john@fintrack.com   | John@123   |

---

## 🎯 Features

### 💼 Multi-Wallet System
- Bank, UPI, Credit Card, Cash wallets
- Color-coded cards with balance tracking
- Per-wallet income/expense statistics

### 💸 Transaction Engine
- Full CRUD with advanced filtering
- Search, sort, paginate
- Category-based tracking (18 categories)
- Recurring transaction support
- Real-time budget alerts on expense creation

### 📊 Budget Monitoring
- Monthly category-based budgets
- Animated progress bars (safe/warning/exceeded)
- 80% and 100% threshold email alerts

### 🧠 AI Insight Engine
- Automatic trend analysis (current vs previous month)
- Category growth detection
- Personalized financial tips

### 📈 Analytics Dashboard
- Income vs Expense (bar chart)
- Category Breakdown (pie chart)
- Spending Trend (area chart)
- Savings Growth (line chart)
- Configurable time periods (3/6/12 months)

### 📄 PDF Financial Reports
- Branded A4 PDF with summary, categories, insights
- Wallet overview with page numbers
- Downloadable from the Reports page

### 🛡️ Admin Panel
- User management with block/unblock
- Platform-wide analytics
- User growth charts, top categories

### 🎨 Premium UI
- Dark/light theme with system sync
- Glassmorphism cards with backdrop blur
- Emerald/cyan/gold accent palette on navy
- Smooth Framer Motion animations
- Fully responsive (mobile-first)

---

## 🔒 Security

- JWT access (15min) + refresh (7d) token rotation
- bcrypt password hashing (salt: 12)
- HTTP-only cookie support
- Helmet security headers
- CORS with credentials
- Rate limiting (auth: 20/15min, general: 200/15min)
- Role-based access control (user/admin)

---

## 📡 API Endpoints

| Method | Endpoint                          | Auth | Description            |
|--------|-----------------------------------|------|------------------------|
| POST   | /api/auth/register                | No   | Register user          |
| POST   | /api/auth/login                   | No   | Login                  |
| POST   | /api/auth/refresh-token           | No   | Rotate tokens          |
| POST   | /api/auth/logout                  | Yes  | Logout                 |
| GET    | /api/auth/me                      | Yes  | Get current user       |
| PUT    | /api/auth/profile                 | Yes  | Update profile         |
| POST   | /api/auth/forgot-password         | No   | Send reset email       |
| POST   | /api/auth/reset-password/:token   | No   | Reset password         |
| GET    | /api/wallets                      | Yes  | List wallets           |
| POST   | /api/wallets                      | Yes  | Create wallet          |
| GET    | /api/wallets/:id                  | Yes  | Get wallet             |
| PUT    | /api/wallets/:id                  | Yes  | Update wallet          |
| DELETE | /api/wallets/:id                  | Yes  | Delete wallet          |
| GET    | /api/transactions                 | Yes  | List (filter/paginate) |
| POST   | /api/transactions                 | Yes  | Create transaction     |
| PUT    | /api/transactions/:id             | Yes  | Update transaction     |
| DELETE | /api/transactions/:id             | Yes  | Delete transaction     |
| GET    | /api/transactions/stats           | Yes  | Get stats              |
| GET    | /api/budgets                      | Yes  | List budgets           |
| POST   | /api/budgets                      | Yes  | Create budget          |
| PUT    | /api/budgets/:id                  | Yes  | Update budget          |
| DELETE | /api/budgets/:id                  | Yes  | Delete budget          |
| GET    | /api/analytics/dashboard          | Yes  | Dashboard analytics    |
| GET    | /api/analytics/insights           | Yes  | AI insights            |
| GET    | /api/analytics/income-vs-expense  | Yes  | Income vs expense      |
| GET    | /api/analytics/category-breakdown | Yes  | Category breakdown     |
| GET    | /api/analytics/savings-growth     | Yes  | Savings growth         |
| GET    | /api/analytics/spending-trend     | Yes  | Spending trend         |
| GET    | /api/analytics/download-report    | Yes  | Download PDF report    |
| POST   | /api/analytics/send-summary       | Yes  | Email monthly summary  |
| GET    | /api/admin/dashboard              | Admin| Admin dashboard        |
| GET    | /api/admin/users                  | Admin| User management        |
| PATCH  | /api/admin/users/:id/toggle-block | Admin| Block/unblock user     |
| GET    | /api/admin/analytics              | Admin| Platform analytics     |

---

## 📋 Environment Variables

| Variable            | Description                  |
|---------------------|------------------------------|
| PORT                | Server port (default: 5000)  |
| MONGODB_URI         | MongoDB connection string    |
| JWT_ACCESS_SECRET   | JWT access token secret      |
| JWT_REFRESH_SECRET  | JWT refresh token secret     |
| JWT_ACCESS_EXPIRY   | Access token TTL (e.g. 15m)  |
| JWT_REFRESH_EXPIRY  | Refresh token TTL (e.g. 7d)  |
| EMAIL_HOST          | SMTP host                    |
| EMAIL_PORT          | SMTP port                    |
| EMAIL_USER          | SMTP username                |
| EMAIL_PASS          | SMTP password                |
| EMAIL_FROM          | From address                 |
| CLIENT_URL          | Frontend URL                 |

---

## License

MIT
