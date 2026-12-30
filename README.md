# 🧠 DocuMind AI

> Intelligent document processing platform with AI-powered summaries, quizzes, and analytics.

DocuMind AI lets you upload documents (PDF, DOCX, PPTX, TXT, images), extract their content, and use multi-model AI (OpenAI, Anthropic, Google) to generate rich summaries and interactive quizzes — all behind a beautiful, accessible, dark-mode-ready UI.

---

## ✨ Features

### 📄 Document Management
- Drag-and-drop upload (PDF, DOCX, PPTX, TXT, PNG/JPG/WEBP)
- Magic-byte MIME validation — not just extension checks
- OCR for images via Tesseract.js
- Document viewer with status indicators
- Organized document library with search

### 📝 AI Summaries
- Multiple summary types: **Brief**, **Detailed**, **Bullet Points**, **Executive**, **Custom**
- Choose your AI model per request
- Export summaries as text or copy to clipboard
- Full summary history

### 🎯 AI Quizzes
- Auto-generated quizzes: **MCQ**, **True/False**, **Fill-in-the-Blank**, **Short Answer**
- Interactive quiz player with real-time validation
- Scoring engine with detailed review mode
- Quiz attempt history and performance tracking

### 🤖 Multi-Model AI
- **OpenAI** (GPT-4o, GPT-4, GPT-3.5 Turbo)
- **Anthropic** (Claude 3.5 Sonnet, Claude 3 Opus/Haiku)
- **Google** (Gemini 1.5 Pro/Flash)
- Add/remove/edit models with encrypted API key storage (AES-256-GCM)
- Set default model per task type

### 👤 User Accounts & Security
- Email/password registration with bcrypt (12 rounds)
- JWT access + refresh token rotation (httpOnly cookies)
- Concurrent session management with sliding window
- CSRF double-submit cookie protection
- Rate limiting (general + auth-specific)
- Full audit logging

### 🔐 Two-Factor Authentication (2FA)
- TOTP-based 2FA (Google Authenticator, Authy, etc.)
- QR code setup wizard
- Recovery codes
- Enable/disable per user

### 📊 Dashboard & Analytics
- Document count, quiz scores, summary stats
- Performance charts (Recharts)
- Recent activity feed
- Quick-action shortcuts

### 🌙 Dark Mode & Accessibility
- Class-based dark mode with system detection
- Full keyboard navigation & shortcuts
- ARIA labels and focus management
- Screen-reader friendly
- Responsive design (mobile-first)

---

## 🛠 Tech Stack

| Layer         | Technology                                          |
|--------------|-----------------------------------------------------|
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript 5     |
| **Styling**  | Tailwind CSS 3.4+, Shadcn/UI, Radix UI, Framer Motion |
| **State**    | Zustand, React Hook Form + Zod                      |
| **Backend**  | Node.js 20+, Express.js, TypeScript 5               |
| **Database** | MySQL 8, Prisma ORM 5                               |
| **Cache**    | Redis 7 (ioredis)                                   |
| **AI**       | OpenAI SDK, Anthropic SDK, Google Generative AI SDK  |
| **Auth**     | JWT (access + refresh), bcrypt, TOTP (otpauth)       |
| **Security** | Helmet, CORS, CSRF, AES-256-GCM, rate limiting      |
| **Files**    | Multer, pdf-parse, mammoth, Tesseract.js             |
| **DevOps**   | Docker, Docker Compose, GitHub Actions               |

---

## 📋 Prerequisites

| Requirement    | Version |
|---------------|---------|
| Node.js       | 20+     |
| npm           | 10+     |
| Docker        | 24+     |
| Docker Compose| 2.20+   |
| MySQL         | 8+      |
| Redis         | 7+      |

> **Note:** MySQL and Redis are provided via Docker — no local install needed.

---

## 🚀 Quick Start (Docker)

```bash
# 1. Clone the repository
git clone https://github.com/your-org/documind-ai.git
cd documind-ai

# 2. Copy the environment template
cp .env.example .env
# Edit .env and fill in your API keys + secrets

# 3. Start everything
docker compose up -d

# 4. Open the app
# Frontend: http://localhost:3000
# Backend:  http://localhost:4000/api/v1/health
```

---

## 🔧 Manual Setup (Development)

### 1. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Start infrastructure

```bash
# Start MySQL and Redis only
docker compose up mysql redis -d
```

### 3. Set up the database

```bash
cd backend

# Run migrations
npx prisma migrate dev

# (Optional) Seed sample data
npm run db:seed

# Open Prisma Studio to inspect data
npm run db:studio
```

### 4. Start dev servers

```bash
# Terminal 1 — Backend (hot reload)
cd backend
npm run dev    # → http://localhost:4000

# Terminal 2 — Frontend (hot reload)
cd frontend
npm run dev    # → http://localhost:3000
```

---

## 🔑 Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable                    | Description                            | Default / Example               |
|----------------------------|----------------------------------------|---------------------------------|
| `NODE_ENV`                 | Environment mode                       | `development`                   |
| `PORT`                     | Backend server port                    | `4000`                          |
| `APP_URL`                  | Backend base URL                       | `http://localhost:4000`         |
| `FRONTEND_URL`             | Frontend base URL (CORS)               | `http://localhost:3000`         |
| `DATABASE_URL`             | MySQL connection string                | `mysql://user:pass@host:3306/db`      |
| `REDIS_URL`                | Redis connection string                | `redis://:password@localhost:6379` |
| `JWT_ACCESS_SECRET`        | Access token signing secret (32+ chars)| —                               |
| `JWT_REFRESH_SECRET`       | Refresh token signing secret (32+ chars)| —                              |
| `JWT_ACCESS_EXPIRY`        | Access token lifetime                  | `15m`                           |
| `JWT_REFRESH_EXPIRY`       | Refresh token lifetime                 | `7d`                            |
| `ENCRYPTION_KEY`           | 32-byte hex key for AES-256-GCM       | Generate with `crypto.randomBytes(32)` |
| `OPENAI_API_KEY`           | OpenAI API key                         | `sk-...`                        |
| `ANTHROPIC_API_KEY`        | Anthropic API key                      | `sk-ant-...`                    |
| `GOOGLE_AI_API_KEY`        | Google Generative AI key               | —                               |
| `AWS_S3_BUCKET`            | S3 bucket name (optional)              | —                               |
| `AWS_S3_REGION`            | S3 region (optional)                   | `us-east-1`                     |
| `MAX_FILE_SIZE_MB`         | Max upload size in MB                  | `50`                            |
| `ALLOWED_FILE_TYPES`       | Comma-separated extensions             | `pdf,docx,pptx,txt,png,jpg,...` |
| `RATE_LIMIT_WINDOW_MS`     | Rate limit window (ms)                 | `900000` (15 min)               |
| `RATE_LIMIT_MAX_REQUESTS`  | Requests per window                    | `100`                           |
| `CORS_ORIGINS`             | Allowed origins (comma-separated)      | `http://localhost:3000`         |
| `LOG_LEVEL`                | Logging level                          | `info`                          |

---

## 📁 Project Structure

```
AI/
├── .env.example               # Env var template
├── docker-compose.yml         # Dev stack (PG, Redis, API, UI)
├── PROJECT_STATUS.md          # Build progress tracker
├── README.md                  # This file
│
├── backend/
│   ├── package.json           # Backend deps + scripts
│   ├── tsconfig.json          # TS strict + path aliases
│   ├── prisma/
│   │   └── schema.prisma      # All data models
│   └── src/
│       ├── index.ts           # Express entry point
│       ├── config/            # Env, CORS, DB, Redis
│       ├── controllers/       # Route handlers
│       ├── services/          # Business logic + AI
│       ├── middleware/        # Security + validation
│       ├── routes/            # Route definitions
│       ├── validators/        # Zod schemas
│       ├── utils/             # Helpers (logger, crypto, errors)
│       └── types/             # TypeScript types
│
└── frontend/
    ├── package.json           # Frontend deps + scripts
    ├── tsconfig.json          # TS strict + Next.js
    ├── tailwind.config.ts     # Theme + animations
    └── src/
        ├── app/               # Next.js App Router pages
        ├── components/        # UI components (Shadcn + custom)
        ├── hooks/             # React hooks
        ├── lib/               # API client, utils, validations
        ├── stores/            # Zustand stores
        └── types/             # TypeScript types
```

---

## 🔒 Security Highlights

- **Helmet** — strict security headers on every response
- **CORS** — explicit origin whitelist (no wildcards in production)
- **CSRF** — double-submit cookie pattern on all mutations
- **JWT** — short-lived access tokens (15m) + httpOnly refresh cookies (7d)
- **bcrypt** — password hashing with 12 salt rounds
- **AES-256-GCM** — encrypted API key storage at rest
- **Rate limiting** — Redis-backed sliding window (general + auth endpoints)
- **Zod validation** — input validation on every API endpoint
- **MIME validation** — magic-byte file type checking (not just extensions)
- **Audit logging** — every request tracked with unique request IDs
- **2FA / TOTP** — optional two-factor authentication with recovery codes

---

## 📜 License

MIT © DocuMind AI
