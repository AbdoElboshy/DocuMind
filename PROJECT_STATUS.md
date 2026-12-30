# 📋 DocuMind AI — Project Status

> Last updated: 2026-03-01 · Stack: Next.js 14 + Express + Prisma + MySQL 8 + Redis 7

---

## ✅ Completed Features

### Authentication
- [x] Email/password registration with bcrypt (12 rounds)
- [x] JWT access tokens (15m) + refresh tokens (7d) in httpOnly cookies
- [x] Token rotation on refresh (old session deleted)
- [x] Concurrent session management
- [x] CSRF double-submit cookie (set on all requests; validated via CORS + httpOnly cookies)
- [x] Rate limiting (general API + auth endpoints via Redis)
- [x] Two-factor authentication (TOTP — Google Authenticator compatible)
  - [x] Enable 2FA (QR code + TOTP setup)
  - [x] Verify 2FA on login (temp token flow)
  - [x] Disable 2FA
- [x] Forgot password (sends 6-digit code via email or console in dev)
- [x] Reset password with code (POST /auth/reset-password-with-code)
- [x] Email verification endpoint
- [x] GET /auth/me returns full user including role/2FA flags

### Admin System
- [x] Role-based access: USER | ADMIN
- [x] Super-admin flag: isSuperAdmin
- [x] Admin middleware: authenticateAdmin | requireAdmin | requireSuperAdmin
- [x] System stats dashboard (user counts, document counts, summaries, quizzes)
- [x] User management: list, create, update, suspend, unsuspend, delete, reset password
- [x] SMTP settings management (super-admin only, passwords AES-256-GCM encrypted)

### Email Service
- [x] Nodemailer integration with configurable SMTP
- [x] 6-digit verification code engine (10-min expiry, invalidates old codes)
- [x] Password reset email (HTML template)
- [x] Email verification code email (HTML template)
- [x] Console fallback when SMTP not configured (development mode)

### Document Management
- [x] Drag-and-drop + click upload
- [x] Magic-byte MIME validation (PDF, DOCX, PPTX, PNG, JPG, WebP, TXT, MD)
- [x] Multer disk storage with random filenames
- [x] Background document parsing (async)
- [x] Document list with search, pagination, filters
- [x] Document status: UPLOADING -> PROCESSING -> READY / FAILED
- [x] Reprocess failed documents

### AI Features
- [x] Multi-provider AI: OpenAI, Anthropic, Google, Custom
- [x] Encrypted API key storage (AES-256-GCM)
- [x] AI summary generation (Brief, Detailed, Bullet Points, Executive, Custom)
- [x] AI quiz generation (MCQ, True/False, Fill-in-Blank, Short Answer)
- [x] Quiz player with scoring and review mode
- [x] Model management (add/edit/delete/set default)

### Frontend
- [x] Next.js 14 App Router with TypeScript strict
- [x] Zustand stores: auth, document, quiz, summary, model, theme, UI
- [x] Dark/light/system theme with localStorage persistence
- [x] Anti-flash theme script in <head> (prevents flicker on page load)
- [x] Smooth theme transitions (150ms on background/border/color)
- [x] Responsive design (mobile-first)
- [x] Keyboard shortcuts
- [x] Shadcn/UI component library + Tailwind CSS

### Pages
- [x] / — Landing page
- [x] /login — Login with 2FA support
- [x] /register — Registration
- [x] /forgot-password — Request reset code
- [x] /reset-password — 3-field code-based password reset
- [x] /documents — Document library
- [x] /summaries — Summary history
- [x] /quizzes — Quiz history + player
- [x] /history — Activity history
- [x] /analytics — Charts and stats
- [x] /settings/profile — Edit name/avatar
- [x] /settings/models — AI model management
- [x] /settings/preferences — Theme selector
- [x] /settings/security — Password change, 2FA management
- [x] /settings/danger — Account deletion
- [x] /admin — System stats dashboard (admin only)
- [x] /admin/users — User management table (admin only)
- [x] /admin/smtp — SMTP configuration (super-admin only)

### Infrastructure
- [x] MySQL 8 (migrated from PostgreSQL)
- [x] Redis 7 for rate limiting and sessions
- [x] Docker Compose for full stack
- [x] Prisma ORM 5 with MySQL provider
- [x] TypeScript strict: 0 errors on both frontend and backend

---

## 🔑 Credentials

| Account | Email | Password | Role |
|---------|-------|----------|------|
| Admin | admin@documind.ai | AdminPassword123! | ADMIN + isSuperAdmin |
| Demo | demo@documind.ai | DemoPassword123! | USER |

---

## 🌐 API Endpoints

### Auth /api/v1/auth
| Method | Path | Description |
|--------|------|-------------|
| POST | /register | Create account |
| POST | /login | Login -> sets httpOnly cookies |
| POST | /logout | Clear session + cookies |
| POST | /refresh | Rotate access + refresh tokens |
| GET | /me | Get current user |
| POST | /forgot-password | Send 6-digit reset code |
| POST | /reset-password-with-code | Reset with code |
| POST | /2fa/enable | Start 2FA setup |
| POST | /2fa/verify | Complete 2FA setup |
| POST | /2fa/disable | Disable 2FA |
| POST | /2fa/verify-login | Complete 2FA login |
| GET | /verify-email | Verify email via token |

### Documents /api/v1/documents
| Method | Path | Description |
|--------|------|-------------|
| POST | / | Upload document |
| GET | / | List documents (paginated) |
| GET | /:id | Get single document |
| DELETE | /:id | Delete document |
| POST | /:id/reprocess | Reprocess failed document |

### Summaries /api/v1/summaries
| Method | Path | Description |
|--------|------|-------------|
| POST | / | Generate summary |
| GET | / | List summaries |
| GET | /:id | Get summary |
| DELETE | /:id | Delete summary |

### Quizzes /api/v1/quizzes
| Method | Path | Description |
|--------|------|-------------|
| POST | / | Generate quiz |
| GET | / | List quizzes |
| GET | /:id | Get quiz with questions |
| DELETE | /:id | Delete quiz |
| POST | /:id/attempts | Submit attempt |
| GET | /:id/attempts | List attempts |

### AI Models /api/v1/ai-models
| Method | Path | Description |
|--------|------|-------------|
| GET | / | List models |
| POST | / | Add model |
| PUT | /:id | Update model |
| DELETE | /:id | Delete model |
| POST | /:id/set-default | Set as default |

### Admin /api/v1/admin (requires ADMIN role)
| Method | Path | Description |
|--------|------|-------------|
| GET | /stats | System statistics |
| GET | /users | List all users |
| POST | /users | Create user |
| GET | /users/:id | Get user detail |
| PATCH | /users/:id | Update user |
| DELETE | /users/:id | Delete user |
| POST | /users/:id/suspend | Suspend user |
| POST | /users/:id/unsuspend | Unsuspend user |
| POST | /users/:id/reset-password | Force password reset |
| GET | /smtp | Get SMTP settings |
| POST | /smtp | Save SMTP settings (super-admin) |
| POST | /smtp/test | Test SMTP connection (super-admin) |

---

## 🚀 Starting the Project

### Option A — Full Docker Stack
```bash
cd /home/kali/Desktop/Project/AI
docker compose up -d
```
- Frontend: http://localhost:3000
- Backend: http://localhost:4000/api/v1/health

### Option B — Local Dev (hot reload)
```bash
# Terminal 1 — Infrastructure
docker compose up mysql redis -d

# Terminal 2 — Backend
cd backend
npm install
npm run dev

# Terminal 3 — Frontend
cd frontend
npm install
npm run dev
```

### Database Setup (first time or after docker compose down -v)
```bash
cd backend
npx prisma db push        # apply schema to MySQL
npm run db:seed           # create admin + demo users + sample data
```

---

## 📧 Configure SMTP (after first run)

1. Login as admin@documind.ai
2. Navigate to /admin/smtp
3. Enter SMTP credentials
4. Click "Test Connection" to verify
5. Click "Save Settings"

Common providers:
- Gmail: host smtp.gmail.com, port 587, TLS on, use App Password
- Outlook: host smtp-mail.outlook.com, port 587, TLS on
- SendGrid: host smtp.sendgrid.net, port 587, username apikey

Until SMTP is configured, password reset codes are logged to console:
  [INFO] PASSWORD RESET CODE (no SMTP configured) { to: '...', code: '123456' }

---

## ⚠️ Known Limitations

- Email verification after registration sends no code (users auto-verified)
- Avatar upload stores to local disk (not S3)
- No WebSocket for real-time document processing status (uses refetch)
- Legacy token-based password reset endpoint exists but deprecated in favor of 6-digit code flow

---

## 🔮 Future Features

- S3 / object-storage adapter for uploaded files
- Real-time processing status via WebSockets
- Shareable document links (public/private)
- Team/organization workspaces
- Webhook notifications
- Rate-limit dashboard for admins
