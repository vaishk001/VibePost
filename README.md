# VibePost

A clean, modern, full-stack **MERN** social post platform built for the **3W – Full Stack Internship Assignment (Task 1: Mini Social Post Application)**, inspired by TaskPlanet's social feed and designed as a calm, full-width social dashboard with zero visual clutter.

## Live Links

| Resource | URL |
| --- | --- |
| **Live Web App (Vercel)** | https://vibe-post-hazel.vercel.app |
| **Live Backend API (Render)** | https://vibepost-api-pugr.onrender.com/api/v1 |
| **API Health Check** | https://vibepost-api-pugr.onrender.com/api/v1/health |
| **Public GitHub Repo** | https://github.com/vaishk001/VibePost |

> **Stack Note:** Built with **React 19, Vite 6, Material UI v7, Custom CSS, TanStack Query v5, Node.js, Express 4, MongoDB Atlas, and Cloudinary** — **strictly no TailwindCSS**. Uses **strictly two MongoDB collections** (`users` and `posts`).

---

## Table of Contents

- [Live Links](#live-links)
- [Features](#features)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Database Schema & Indexes](#database-schema--indexes)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [Security & Best Practices](#security--best-practices)
- [Local Setup](#local-setup)
- [Environment Variables](#environment-variables)
- [Deployment Architecture](#deployment-architecture)
- [Verification & Test Results](#verification--test-results)
- [Assignment & Bonus Criteria Checklist](#assignment--bonus-criteria-checklist)
- [License](#license)

---

## Features

### Authentication & Session Management
- Signup and login with **email or username** and `bcrypt`-hashed passwords.
- Stateless dual-token JWT authentication (`accessToken` + `refreshToken`) issued both as `httpOnly` cookies and JSON fields for Bearer clients.
- Single-flight silent token refresh on `401` with request deduplication (prevents refresh stampedes).
- Session persistence across refreshes, password-change revocation, and **`logout-all`** powered by `tokenVersion` on the `users` document — zero extra session collections.
- Inline password strength checklist and field-level error handling (`EMAIL_TAKEN`, `USERNAME_TAKEN`, Zod validation details).

### Posts (All 3 Post Types)
- Create **text-only**, **image-only**, or **combined text + image** posts (up to **4 images** per post, JPEG/PNG/WebP/GIF, max **5 MB** each).
- Empty and whitespace-only posts are strictly rejected at both the Zod validator and Mongoose schema (`pre('validate')`) levels.
- Modern composer with drag-and-drop image previews (file-only detection), custom searchable **Emoji Picker** (162 unique categorized emojis with persisted recents), character progress ring, and real Axios `onUploadProgress` tracking.
- Owner-only **edit** (update text, add new images, remove specific images, or clear images) and **delete** controls with automatic Cloudinary cleanup and rollback on DB failure.
- Responsive 1–4 image gallery grid with a full-screen zoomable **Image Lightbox**.

### Public Feed, Likes & Comments
- Public feed accessible to guests and signed-in users showing author avatar, display name, `@username`, semantic `<time>` relative timestamp, content (with safe clickable URLs and `@mentions`), image grid, and total like/comment counts.
- **Instant optimistic UI updates** across all active TanStack Query caches (`feed`, `explore`, `profile`, `popular now`, and `post detail`) for like/unlike, comment add/edit/delete, and post delete — with **exact snapshot rollback** and draft restoration on failure.
- **Atomic duplicate-like prevention** via conditional single-document `$push`/`$inc` (`likes.userId: { $ne: userId }`), verified under concurrent requests.
- Paginated **Liked-by List** dialog displaying saved liker usernames and timestamps.
- Threaded **Comments** (`inline` preview on feed rows + full paginated thread on `/posts/:postId`) storing `{ userId, username, text, createdAt, updatedAt }` inside each `posts` document, with inline editing (`edited` indicator) and owner/post-owner deletion permissions.
- Username updates atomically sync across `author.username`, `likes[].username`, and `comments[].username` across all posts.

### Search, Sorting & Pagination
- **Global Navbar Search** with live debounced quick-results dropdown for both **People** and **Posts**, accessible anywhere via `/` or `Ctrl+K`.
- **Explore Page** with URL-synced search (`?q=&tab=&sort=`) for Posts (`Best Match` / `Most Liked` / `Latest` / `Most Commented`) and People.
- Keyset **cursor-based pagination** backed by compound indexes with `IntersectionObserver` infinite scrolling and manual load-more fallbacks.
- Database-side feed aggregation projection slices embedded `likes` (`-10`) and `comments` (`-3`) while accurately computing `isLikedByMe` against the full `likes.userId` array.

### Subtle Full-Width Dashboard UI, Themes & Accessibility
- **Full-width open three-pane desktop dashboard** (`>= 1200px`, expanding gracefully at `>= 1536px`) with a sticky `TopNavbar`, border-separated `LeftSidebar` (`Workspace` & `Account`), hairline-divided open center stream (eliminating stacked card clutter), and a continuous `RightSidebar` (`Popular now`, `People`, live `System status` from `/api/v1/health`, and `Shortcuts`).
- **Tablet (`768px–1199px`):** Compact icon rail with hover tooltips and fluid center pane.
- **Mobile (`< 768px`):** Compact top bar with search trigger, full-width stream, and fixed safe-area bottom navigation (`Feed`, `Explore`, `Create`, `Profile`).
- **Persistent Light & Dark Themes** using Material UI v7 + custom CSS tokens (`localStorage` + `prefers-color-scheme`, zero FOUC).
- Skip-to-content link, semantic landmarks (`header`, `nav`, `aside`, `main`, `article`, `time`), full `aria-label`/`aria-pressed` coverage, React `ErrorBoundary`, skeleton loaders, toast notifications, and honest empty/offline/error states.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `/` or `Ctrl + K` | Focus global navbar search |
| `Ctrl + Enter` | Submit post or comment edit |
| `ArrowLeft` / `ArrowRight` | Navigate images in lightbox viewer |
| `Escape` | Close search dropdown, lightbox, or active dialog |

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, Vite 6, React Router v7, TanStack Query v5, Axios |
| **UI & Styling** | Material UI (MUI v7), Emotion, **Custom CSS tokens** (*strictly no TailwindCSS*) |
| **Typography** | `Plus Jakarta Sans` & `Inter` (with clean system fallbacks) |
| **Backend** | Node.js (≥ 20), Express 4, Zod, Helmet, CORS, Express Rate Limit, Morgan |
| **Database** | MongoDB Atlas + Mongoose 8 (**strictly `users` & `posts`**) |
| **Media Uploads** | Multer (memory storage + magic-byte MIME validation) + Cloudinary |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcrypt`, `httpOnly` cookies, NoSQL operator sanitization |
| **Deployment** | Vercel (Frontend), Render Blueprint (Backend), MongoDB Atlas, Cloudinary |

---

## Architecture

```text
┌──────────────────────────────────┐       HTTPS (JSON / Multipart)       ┌──────────────────────────────────┐
│  React + Vite SPA (Vercel)       │ ───────────────────────────────────► │  Express REST API (Render)       │
│  MUI v7 + Custom CSS             │ ◄─────────────────────────────────── │  JWT · Zod · Multer · Helmet     │
│  TanStack Query (Optimistic UI)  │  httpOnly cookies + Bearer tokens    │  Rate Limiter · CORS Allowlist   │
└──────────────────────────────────┘                                      └───────────┬──────────┬───────────┘
                                                                                      │          │
                                                                    Mongoose + Indexes│          │upload_stream / destroy
                                                                                      ▼          ▼
                                                                      ┌──────────────────┐  ┌───────────────┐
                                                                      │  MongoDB Atlas   │  │  Cloudinary   │
                                                                      │  users & posts   │  │   Media CDN   │
                                                                      └──────────────────┘  └───────────────┘
```

### Core Data Flows
- **API URL Safety:** `frontend/src/config/env.js` automatically appends `/api/v1` if `VITE_API_BASE_URL` is provided as a bare origin (preventing `/posts` 404 misconfigurations).
- **Optimistic Mutations:** `usePostMutations.js` cancels conflicting queries, captures multi-cache snapshots, applies immediate updates across feed/explore/profile/widget/detail caches, and rolls back verbatim on API error while restoring comment drafts.
- **Health Deduplication:** `TopNavbar` and `RightSidebar` share TanStack Query key `['health']` so the live status pill and System Status panel share one cached request.

---

## Database Schema & Indexes

Strictly **two MongoDB collections** exist in the `vibepost` database:

### 1. `users`
- Fields: `username` (unique, lowercase, 3–30 chars), `email` (unique, lowercase), `passwordHash` (`select: false`), `displayName`, `bio`, `avatar` (Cloudinary metadata or `null`), `tokenVersion` (`select: false`), `createdAt`, `updatedAt`.
- Indexes (5 including `_id_`): `users_email_unique`, `users_username_unique`, `users_created_desc`, `users_search_text`.

### 2. `posts`
- Fields: `author` (`{ userId, username }`), `text` (max 2000 chars), `images[]` (`{ url, publicId, width, height, format, bytes }`), embedded `likes[]` (`{ userId, username, createdAt }`) + `likeCount`, embedded `comments[]` (`{ _id, userId, username, text, createdAt, updatedAt }`) + `commentCount`, `createdAt`, `updatedAt`.
- Schema `pre('validate')` rejects empty posts (no text and no images).
- Indexes (11 including `_id_`):
  - Feed sorts: `posts_created_desc`, `posts_created_asc`, `posts_popular_desc`, `posts_commented_desc`
  - Profile sorts: `posts_author_created_desc`, `posts_author_popular_desc`, `posts_author_commented_desc`
  - Embedded lookups & sync: `posts_likes_user`, `posts_comments_user`
  - Full-text search: `posts_search_text` (`text`, `author.username`, `comments.text`)

---

## Project Structure

```text
VibePost/
├── backend/                       # Express + Mongoose REST API
│   ├── src/
│   │   ├── config/                # env.js, db.js, cloudinary.js, cors.js
│   │   ├── controllers/           # authController, userController, postController
│   │   ├── middleware/            # auth, upload, validate, rateLimiter, errorHandler, notFound
│   │   ├── models/                # User.js (users), Post.js (posts)
│   │   ├── routes/                # index, health, auth, users, posts
│   │   ├── services/              # tokenService, cloudinaryService, usernameSyncService
│   │   ├── utils/                 # AppError, asyncHandler, cursor (strict 24-hex ObjectId)
│   │   ├── validators/            # Strict Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/api.test.js          # End-to-end integration test suite
│   ├── .env.example
│   ├── package.json
│   └── README.md
├── frontend/                      # React + Vite + MUI v7 + Custom CSS client
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── api/                   # client.js (refresh lock), authApi, postApi, userApi
│   │   ├── components/
│   │   │   ├── auth/              # AuthShell
│   │   │   ├── common/            # BrandLogo, UserAvatar, EmojiPickerPopover, ImageLightbox, RichText, EmptyState, ConfirmDialog, ErrorBoundary
│   │   │   ├── layout/            # AppShell, TopNavbar, LeftSidebar, RightSidebar, MobileBottomNav
│   │   │   ├── post/              # PostComposer, PostComposerDialog, EditPostDialog, PostCard, PostCardSkeleton, PostImageGrid, LikedByDialog, CommentSection, CommentItem
│   │   │   └── profile/           # EditProfileDialog, AccountSettingsDialog
│   │   ├── config/env.js          # Env config + /api/v1 URL normalization
│   │   ├── context/               # ThemeContext, ToastContext, AuthContext, ComposerContext
│   │   ├── data/emojis.js         # 162 categorized emojis
│   │   ├── hooks/                 # usePostMutations, useInfiniteScroll, useDebouncedValue, useRelativeTime
│   │   ├── pages/                 # FeedPage, ExplorePage, ProfilePage, PostDetailPage, LoginPage, SignupPage, NotFoundPage
│   │   ├── styles/                # tokens.css, global.css, animations.css, layout.css
│   │   ├── theme/createAppTheme.js
│   │   └── utils/                 # queryCacheHelpers, formatUtils, fileUtils, textUtils, errorUtils
│   ├── vercel.json                # SPA rewrite + security & asset cache headers
│   ├── .env.example
│   ├── package.json
│   └── README.md
├── render.yaml                    # Render Infrastructure-as-Code Blueprint (rootDir: backend)
├── .gitignore
└── README.md
```

---

## API Documentation

Base URL: `https://vibepost-api-pugr.onrender.com/api/v1` (local dev: `http://localhost:5000/api/v1`).

| Domain | Method | Endpoint | Auth | Description |
| --- | --- | --- | --- | --- |
| **Health** | `GET` | `/health` | Public | Liveness, DB state, Cloudinary config status |
| **Auth** | `POST` | `/auth/signup` | Public | Register account, hash password, issue JWT cookies + tokens |
| | `POST` | `/auth/login` | Public | Login via `email`, `username`, or `identifier` |
| | `POST` | `/auth/refresh` | Refresh cookie/body | Rotate access & refresh tokens (checks `tokenVersion`) |
| | `POST` | `/auth/logout` | Public | Clear auth cookies |
| | `POST` | `/auth/logout-all` | Required | Increment `tokenVersion` to revoke all active sessions |
| | `GET` | `/auth/me` | Required | Get current authenticated user |
| **Users** | `GET` | `/users?q=&cursor=&limit=` | Public | Search or list users (cursor-paginated) |
| | `GET` | `/users/:username` | Public | Public profile + `postCount` |
| | `GET` | `/users/:username/posts?sort=&cursor=&limit=` | Optional | Cursor-paginated posts authored by user |
| | `PATCH` | `/users/me` | Required | Update `username`, `displayName`, `bio` (syncs across posts) |
| | `PATCH` | `/users/me/avatar` | Required | Upload avatar (`multipart/form-data`, field `avatar`) |
| | `DELETE` | `/users/me/avatar` | Required | Delete avatar from Cloudinary & profile |
| | `PATCH` | `/users/me/password` | Required | Change password, revoke old sessions, issue new tokens |
| | `DELETE` | `/users/me` | Required | Delete account (password required), posts, media & interactions |
| **Posts** | `GET` | `/posts?q=&author=&sort=&cursor=&limit=` | Optional | Public feed (`newest`, `oldest`, `popular`, `most_commented`, `relevance`) |
| | `POST` | `/posts` | Required | Create text-only, image-only, or combined post (`image` / `images`) |
| | `GET` | `/posts/:postId` | Optional | Get single post with full likes & comments |
| | `PATCH` | `/posts/:postId` | Owner | Update text, add images, `removeImagePublicIds`, or `clearImages` |
| | `DELETE` | `/posts/:postId` | Owner | Delete post & Cloudinary images |
| | `GET` | `/posts/:postId/likes?offset=&limit=` | Public | Paginated likes list (`userId`, `username`, `createdAt`) |
| | `POST` | `/posts/:postId/like` | Required | Atomic idempotent like |
| | `DELETE` | `/posts/:postId/like` | Required | Atomic idempotent unlike |
| | `GET` | `/posts/:postId/comments?sort=&cursor=&limit=` | Public | Cursor-paginated comments (`oldest` / `newest`) |
| | `POST` | `/posts/:postId/comments` | Required | Add embedded comment |
| | `PATCH` | `/posts/:postId/comments/:commentId` | Comment owner | Edit embedded comment |
| | `DELETE` | `/posts/:postId/comments/:commentId` | Comment or post owner | Delete embedded comment |

### Sample Responses

`GET /api/v1/health`
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "vibepost-backend",
    "environment": "production",
    "database": { "status": "connected", "readyState": 1, "name": "vibepost" },
    "cloudinaryConfigured": true
  }
}
```

Error shape (consistent across all endpoints):
```json
{
  "success": false,
  "error": {
    "code": "EMPTY_POST",
    "message": "Post cannot be empty. Provide text, at least one image, or both."
  }
}
```

---

## Security & Best Practices

- **Strict input validation:** Zod schemas with `.strict()` on auth/profile/comment payloads reject unexpected fields (prevents mass assignment).
- **Strict ID validation:** 24-hex ObjectId regex (`/^[0-9a-fA-F]{24}$/`) prevents Mongoose `CastError` bypasses from 12-char strings.
- **NoSQL injection protection:** Custom request key sanitizer rejects `$` operators, `.` keys, and prototype-pollution keys (`__proto__`, `constructor`, `prototype`).
- **Safe uploads:** Multer memory storage + magic-byte signature validation (JPEG, PNG, WebP, GIF) + file size/count caps + automatic Cloudinary rollback on DB errors.
- **Auth hardening:** Separate `JWT_SECRET` and `JWT_REFRESH_SECRET`, `bcrypt` password hashing, `httpOnly` + `SameSite=None; Secure` cookies in production, `tokenVersion` revocation, and `passwordHash` excluded by default (`select: false`).
- **HTTP hardening:** Helmet security headers, strict CORS allowlist with credentials, `TRUST_PROXY=1` on Render, tiered rate limiters (`apiLimiter`, `authLimiter`, `writeLimiter`), and `vercel.json` response headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`).
- **Safe rendering:** Post/comment rich text parses URLs and `@mentions` into React elements without `dangerouslySetInnerHTML`.
- **Secret hygiene:** `.gitignore` excludes all `.env*` files (except `.env.example`), `node_modules/`, `dist/`, `.vercel/`, and temp test DBs. Zero secrets are committed.

---

## Local Setup

### Prerequisites
- **Node.js 20+** and npm
- **MongoDB Atlas** cluster (or local MongoDB 8)
- **Cloudinary** account (required for image & avatar uploads)

### 1. Clone & Install Backend
```bash
git clone https://github.com/vaishk001/VibePost.git
cd VibePost/backend
npm install
cp .env.example .env
# Add MONGODB_URI, JWT_SECRET, JWT_REFRESH_SECRET, and Cloudinary credentials
npm run dev
```
Backend starts on `http://localhost:5000`.

### 2. Install & Run Frontend
```bash
cd ../frontend
npm install
cp .env.example .env
npm run dev
```
Frontend starts on `http://localhost:5173` and proxies `/api` to `http://localhost:5000` (same-origin cookies in dev).

### 3. Run Tests & Production Build
```bash
# Backend syntax & integration suite (auto-launches temp mongod if available)
cd backend
npm run check
npm test

# Frontend production build
cd ../frontend
npm run build
```

---

## Environment Variables

### Backend (`backend/.env` — never commit)
| Variable | Purpose / Production Setting |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | `10000` on Render (`5000` locally) |
| `TRUST_PROXY` | `1` on Render for accurate rate-limit IPs |
| `MONGODB_URI` | MongoDB Atlas SRV string (URL-encode special password characters) |
| `MONGODB_DB_NAME` | `vibepost` |
| `JWT_SECRET` | Random secret (≥ 32 chars) |
| `JWT_REFRESH_SECRET` | Distinct random secret (≥ 32 chars) |
| `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | `15m` / `7d` |
| `COOKIE_SAME_SITE` | `none` for cross-site Vercel ↔ Render (`lax` locally) |
| `COOKIE_SECURE` | `true` on HTTPS (`false` locally) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Required in production |
| `CLOUDINARY_FOLDER` / `CLOUDINARY_FOLDER_MODE` | `vibepost` / `dynamic` (or `fixed` for legacy clouds) |
| `MAX_IMAGE_SIZE_MB` / `MAX_IMAGES_PER_POST` | `5` / `4` |
| `CORS_ORIGINS` | Exact deployed frontend origin(s), e.g. `https://vibe-post-hazel.vercel.app` |

### Frontend (`frontend/.env` — never commit)
| Variable | Purpose / Production Setting |
| --- | --- |
| `VITE_API_BASE_URL` | `https://vibepost-api-pugr.onrender.com/api/v1` (`/api/v1` locally) |
| `VITE_API_PROXY_TARGET` | Dev-only proxy target (`http://localhost:5000`) |
| `VITE_MAX_IMAGE_SIZE_MB` / `VITE_MAX_IMAGES_PER_POST` | `5` / `4` (mirrors backend) |

---

## Deployment Architecture

### Backend — Render Blueprint (`render.yaml`)
The backend is deployed via [`render.yaml`](./render.yaml) (Infrastructure-as-Code) so the exact build, start, health check, proxy, cookie, and folder-mode settings stay reproducible without committing any secrets (`sync: false`).

- **Service:** `vibepost-api` (Node, `free` plan, `rootDir: backend`, `buildCommand: npm ci`, `startCommand: npm start`, `healthCheckPath: /api/v1/health`, `autoDeploy: true`).
- **Atlas Setup:** Database user credentials in **Database Access** + `0.0.0.0/0` in **Network Access**.
- **Note:** Render's free tier spins down after inactivity; the first request after idle may take ~30–50 seconds to wake up.

### Frontend — Vercel (`frontend/vercel.json`)
- **Root Directory:** `frontend`, **Preset:** `Vite`, **Auto-deploy:** enabled on `main`.
- [`frontend/vercel.json`](./frontend/vercel.json) configures SPA client-side route rewrites (`/(.*) -> /index.html`), security headers, and immutable caching for `/assets/*`.
- **CORS Alignment:** Render's `CORS_ORIGINS` is locked to `https://vibe-post-hazel.vercel.app` (no trailing slash).

---

## Verification & Test Results

- **Live Production Endpoint Smoke Test (`22/22 passed`):**
  Verified against `https://vibepost-api-pugr.onrender.com/api/v1` with `Origin: https://vibe-post-hazel.vercel.app` — covering `GET /health` + exact CORS headers + Atlas `connected` + Cloudinary `configured`, signup/login/me/refresh rotation, empty post rejection (`400`), **text-only**, **image-only (real Cloudinary)**, and **combined (real Cloudinary)** posts, public feed, sorting (`newest`, `popular`, `most_commented`), relevance search, post edit/delete + ownership (`403`), **5× concurrent duplicate-like prevention** (`likeCount: 1`), liked-by list saving usernames, comments CRUD & ownership, avatar upload/delete via Cloudinary, username rename cross-post sync, password change session revocation, `logout`, `logout-all`, and full cascade cleanup of both temporary test accounts (`200`).
- **Backend Syntax & Integration Suite:** `npm run check` passed; `npm test` **9/9 passed** (including 10-way concurrent likes, NoSQL sanitization, spoofed/oversized file rejection, honest `503` without Cloudinary, account deletion cleanup, and `429` rate limiting).
- **Targeted Audit Script:** Verified strict 24-hex ObjectId validation, 162 unique emojis, `isLikedByMe` accuracy beyond `$slice: -10` (tested with 12 likers), **11 post indexes** + **5 user indexes**, and **strictly 2 MongoDB collections** (`posts`, `users`).
- **Frontend Production Build:** `npm --prefix frontend run build` passed cleanly (`1,151` modules, `15.42 kB` custom CSS / `3.99 kB` gzip).
- **Live Vercel Checks:** Verified `HTTP 200` on all SPA routes (`/`, `/explore`, `/login`, `/signup`, `/u/:username`, `/posts/:postId`) and confirmed live production asset hashes (`index-r722YJXN.js`, `index-M-FOqYBh.css`).
- **Zero TailwindCSS:** Scanned `frontend/` and `backend/` — confirmed zero Tailwind packages, configs, or utility classes.

---

## Assignment & Bonus Criteria Checklist

### Core Requirements (3W Full Stack Internship Assignment — Task 1)
- [x] Signup and login with email & password stored in MongoDB
- [x] Create posts with text only, image only, or both (neither mandatory, either sufficient; empty rejected)
- [x] Public feed displaying username, content, likes count, and comments count
- [x] Like and comment on any post; save usernames of likers and commenters
- [x] React.js + Node.js/Express + MongoDB + Material UI + Custom CSS (**no TailwindCSS**)
- [x] **Only two MongoDB collections** (`users` and `posts`)
- [x] Complete auth flow (`signup → login → create post → view feed`)
- [x] Instant like and comment updates (optimistic UI with rollback on failure)
- [x] Public GitHub repository with separate `frontend/` and `backend/` folders
- [x] Deployed on Vercel (frontend), Render (backend), MongoDB Atlas (database), and Cloudinary (media)

### Bonus Criteria
- [x] **Clean and modern UI** — Subtle, full-width matte dashboard inspired by TaskPlanet's social feed, light/dark themes, lightbox viewer, skeletons, and toasts.
- [x] **Responsive and optimized layout** — Three-pane desktop, tablet icon rail, mobile bottom navigation, code-split Vite chunks, immutable asset caching, and DB-side `$slice` projections.
- [x] **Efficient pagination logic** — Compound-indexed keyset cursor pagination with `IntersectionObserver` infinite scroll.
- [x] **Well-structured and reusable code** — Modular MVC/services/validators backend and reusable hooks/contexts/cache helpers/components frontend.
- [x] **Code comments and best practices** — Strict Zod schemas, magic-byte file checks, Helmet, CORS allowlist, rate limiting, error boundary, IaC `render.yaml`, and zero exposed secrets.

---

## License

MIT
