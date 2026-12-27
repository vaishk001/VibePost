# VibePost

A clean, modern, full-stack **MERN** social post platform built for the **3W – Full Stack Internship Assignment (Task 1: Mini Social Post Application)**, inspired by TaskPlanet's social feed and engineered with a refined, clutter-free user experience.

- **Repository:** https://github.com/vaishk001/VibePost
- **Live Frontend (Vercel):** https://vibe-post-hazel.vercel.app
- **Live Backend API (Render):** https://vibepost-api-pugr.onrender.com/api/v1 *(Health: `/health`)*
- **Database:** MongoDB Atlas (**strictly two collections**: `users` and `posts`)
- **Media Storage:** Cloudinary (real multipart uploads with automatic rollback & cleanup)

---

## Highlights & Features

- **Authentication & Session Persistence**
  - Signup and login with email or username and bcrypt-hashed passwords.
  - Dual-token stateless JWT authentication (`accessToken` + `refreshToken`) issued via `httpOnly` cookies **and** JSON fields for Bearer clients.
  - Single-flight silent token refresh on `401`, session revocation via `tokenVersion` on password change and `logout-all`, and zero extra session collections.
- **Create, Edit & Delete Posts (All 3 Post Types)**
  - Supports **text-only**, **image-only**, and **combined text + image** posts (up to 4 images per post, JPEG/PNG/WebP/GIF, max 5 MB each).
  - Strictly rejects empty or whitespace-only posts at both validator and Mongoose schema levels.
  - Modern post composer with drag-and-drop previews, custom categorized emoji picker (162 emojis with search & persisted recents), character progress ring, and real Axios `onUploadProgress` tracking.
  - Owner-only edit (text, add/remove/clear images) and delete controls with automatic Cloudinary asset cleanup.
- **Public Feed, Likes & Comments**
  - Public feed accessible to guests and authenticated users displaying author avatar, display name, `@username`, relative timestamp (`<time>`), content, image gallery, and total like/comment counts.
  - Full-screen zoomable **Image Lightbox** with keyboard navigation (`ArrowLeft`, `ArrowRight`, `Escape`).
  - **Instant optimistic updates** for likes, comments (add/edit/delete), and post deletion across all active TanStack Query caches with **exact snapshot rollback** and toast feedback on failure.
  - **Atomic duplicate-like prevention** via single-document conditional `$push`/`$inc` (`likes.userId: { $ne: userId }`), verified under 10-way concurrent requests.
  - Paginated **Liked-by List** dialog and embedded comment threads storing `{ userId, username, ... }` directly inside each `posts` document.
  - Username changes atomically sync across `author.username`, `likes[].username`, and `comments[].username`.
- **Search, Sorting & Efficient Pagination**
  - Feed & profile sorting: `Latest` (`newest`), `Most Liked` (`popular`), and `Most Commented` (`most_commented`).
  - Explore page with URL-synced debounced full-text search across **Posts** (`relevance` / `popular` / `newest` / `most_commented`) and **People**.
  - Keyset **cursor-based pagination** backed by compound indexes and `IntersectionObserver` infinite scrolling — zero duplicate or skipped items across pages.
  - Database-side feed aggregation projection slices embedded `likes` (`-10`) and `comments` (`-3`) while accurately computing `isLikedByMe` against the full array.
- **Responsive Design, Themes & Accessibility**
  - Three-column desktop layout (`>= 1200px`), compact icon-rail tablet layout (`768px–1199px`), and seamless mobile header + fixed bottom navigation (`< 768px`).
  - Persistent **Light & Dark themes** (zero FOUC initialization, `prefers-color-scheme` fallback) built with **Material UI v7 + Custom CSS** (**strictly no TailwindCSS**).
  - Skip-to-content link, semantic landmarks, `aria-label`/`aria-pressed` coverage, keyboard-friendly dialogs, error boundary, skeleton loaders, toast notifications, and clean empty/error states.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, Vite 6, React Router v7, TanStack Query v5, Axios |
| **Styling & UI** | Material UI (MUI v7), Emotion, **Custom CSS design tokens** (*strictly no TailwindCSS*) |
| **Backend** | Node.js (≥ 20), Express 4, Zod validation, Helmet, CORS, Express Rate Limit, Morgan |
| **Database** | MongoDB Atlas + Mongoose 8 (strictly `users` & `posts` collections) |
| **Media** | Multer (memory storage + magic-byte validation) + Cloudinary |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcrypt`, `httpOnly` cookies, NoSQL operator key sanitization |
| **Hosting** | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database), Cloudinary (Media) |

---

## Architecture

```text
┌─────────────────────────────┐         HTTPS / JSON + Multipart         ┌──────────────────────────────┐
│  React + Vite SPA (Vercel)  │ ───────────────────────────────────────► │  Express REST API (Render)   │
│  MUI v7 + Custom CSS        │ ◄─────────────────────────────────────── │  JWT + Zod + Multer + Helmet │
│  TanStack Query (Optimistic)│   httpOnly cookies + Bearer access token │  Rate Limiter + CORS         │
└─────────────────────────────┘                                          └──────────┬─────────┬─────────┘
                                                                                    │         │
                                                                 Mongoose + Indexes │         │ upload_stream / destroy
                                                                                    ▼         ▼
                                                                    ┌──────────────────┐   ┌──────────────┐
                                                                    │  MongoDB Atlas   │   │  Cloudinary  │
                                                                    │  users & posts   │   │  Media CDN   │
                                                                    └──────────────────┘   └──────────────┘
```

### Strictly Two MongoDB Collections

1. **`users`** — Profile, bcrypt `passwordHash` (`select: false`), `avatar` metadata, `tokenVersion` (`select: false`), timestamps.
   - Indexes: `users_email_unique`, `users_username_unique`, `users_created_desc`, `users_search_text`
2. **`posts`** — `author` snapshot (`{ userId, username }`), `text`, `images[]`, embedded `likes[]` (`{ userId, username, createdAt }`) + `likeCount`, embedded `comments[]` (`{ _id, userId, username, text, createdAt, updatedAt }`) + `commentCount`, timestamps.
   - Indexes: `posts_created_desc`, `posts_created_asc`, `posts_popular_desc`, `posts_commented_desc`, `posts_author_created_desc`, `posts_author_popular_desc`, `posts_author_commented_desc`, `posts_likes_user`, `posts_comments_user`, `posts_search_text`

---

## Folder Structure

```text
VibePost/
├── backend/                   # Express + Mongoose REST API
│   ├── src/
│   │   ├── config/            # env, db, cloudinary, cors
│   │   ├── controllers/       # authController, userController, postController
│   │   ├── middleware/        # auth, upload, validate, rateLimiter, errorHandler, notFound
│   │   ├── models/            # User (users) & Post (posts)
│   │   ├── routes/            # health, auth, users, posts
│   │   ├── services/          # tokenService, cloudinaryService, usernameSyncService
│   │   ├── utils/             # AppError, asyncHandler, cursor
│   │   ├── validators/        # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/api.test.js      # End-to-end integration test suite
│   ├── .env.example
│   └── package.json
├── frontend/                  # React + Vite + MUI + Custom CSS client
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── api/               # Axios client (refresh lock) + auth/post/user APIs
│   │   ├── components/        # common, layout, auth, post, profile
│   │   ├── config/env.js
│   │   ├── context/           # Theme, Toast, Auth, Composer contexts
│   │   ├── data/emojis.js
│   │   ├── hooks/             # usePostMutations (optimistic), useInfiniteScroll, etc.
│   │   ├── pages/             # Feed, Explore, Profile, PostDetail, Login, Signup, NotFound
│   │   ├── styles/            # tokens.css, global.css, animations.css, layout.css
│   │   ├── theme/             # MUI light/dark theme factory
│   │   └── utils/             # queryCacheHelpers, formatUtils, fileUtils, textUtils, errorUtils
│   ├── vercel.json            # SPA rewrite + security & cache headers
│   ├── .env.example
│   └── package.json
├── render.yaml                # Render Web Service blueprint (rootDir: backend)
├── .gitignore
└── README.md
```

---

## API Reference (`/api/v1`)

| Domain | Method | Endpoint | Auth | Description |
| --- | --- | --- | --- | --- |
| **Health** | `GET` | `/health` | Public | Server liveness, DB ready state, Cloudinary status |
| **Auth** | `POST` | `/auth/signup` | Public | Create account, issue JWT cookies + tokens |
| | `POST` | `/auth/login` | Public | Login via email, username, or `identifier` |
| | `POST` | `/auth/refresh` | Refresh cookie/body | Rotate access & refresh tokens |
| | `POST` | `/auth/logout` | Public | Clear auth cookies |
| | `POST` | `/auth/logout-all` | Required | Increment `tokenVersion` to revoke all sessions |
| | `GET` | `/auth/me` | Required | Get authenticated user profile |
| **Users** | `GET` | `/users?q=&cursor=&limit=` | Public | Search or list users (cursor-paginated) |
| | `GET` | `/users/:username` | Public | Public profile + `postCount` |
| | `GET` | `/users/:username/posts` | Optional | Cursor-paginated posts by user |
| | `PATCH` | `/users/me` | Required | Update `username`, `displayName`, `bio` (syncs posts) |
| | `PATCH` | `/users/me/avatar` | Required | Upload avatar (`multipart/form-data`, field `avatar`) |
| | `DELETE` | `/users/me/avatar` | Required | Remove avatar from Cloudinary & profile |
| | `PATCH` | `/users/me/password` | Required | Change password & revoke other sessions |
| | `DELETE` | `/users/me` | Required | Delete account, posts, Cloudinary assets & interactions |
| **Posts** | `GET` | `/posts?q=&author=&sort=&cursor=&limit=` | Optional | Public feed (`newest`, `oldest`, `popular`, `most_commented`, `relevance`) |
| | `POST` | `/posts` | Required | Create text/image/combined post (`image` or `images`) |
| | `GET` | `/posts/:postId` | Optional | Get single post with full likes & comments |
| | `PATCH` | `/posts/:postId` | Owner | Update text, add/remove/clear images |
| | `DELETE` | `/posts/:postId` | Owner | Delete post & Cloudinary images |
| | `GET` | `/posts/:postId/likes?offset=&limit=` | Public | Paginated likes list (`userId`, `username`, `createdAt`) |
| | `POST` | `/posts/:postId/like` | Required | Atomic idempotent like |
| | `DELETE` | `/posts/:postId/like` | Required | Atomic idempotent unlike |
| | `GET` | `/posts/:postId/comments?sort=&cursor=&limit=` | Public | Cursor-paginated comments |
| | `POST` | `/posts/:postId/comments` | Required | Add embedded comment |
| | `PATCH` | `/posts/:postId/comments/:commentId` | Comment owner | Edit comment |
| | `DELETE` | `/posts/:postId/comments/:commentId` | Comment/Post owner | Delete comment |

See [backend/README.md](./backend/README.md) and [frontend/README.md](./frontend/README.md) for deeper module notes.

---

## Local Setup

### Prerequisites
- Node.js **20+** and npm
- MongoDB Atlas cluster (or local MongoDB 8)
- Cloudinary account (required for real image/avatar uploads)

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Fill in MONGODB_URI, JWT_SECRET, JWT_REFRESH_SECRET, and Cloudinary credentials
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173`. In development, Vite proxies `/api` requests to `http://localhost:5000` (same-origin cookies).

---

## Environment Variables

### Backend (`backend/.env` — never commit)
| Variable | Production Value / Notes |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | `10000` (Render default) / `5000` locally |
| `TRUST_PROXY` | `1` on Render so rate limiting reads client IPs |
| `MONGODB_URI` | MongoDB Atlas SRV connection string (URL-encode special chars in password) |
| `MONGODB_DB_NAME` | `vibepost` |
| `JWT_SECRET` | Strong random secret (≥ 32 chars) |
| `JWT_REFRESH_SECRET` | Distinct strong random secret (≥ 32 chars) |
| `COOKIE_SAME_SITE` | `none` for cross-site Vercel ↔ Render (`lax` locally) |
| `COOKIE_SECURE` | `true` on HTTPS (`false` locally) |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Required in production |
| `CLOUDINARY_FOLDER_MODE` | `dynamic` (default on newer Cloudinary accounts) or `fixed` |
| `CORS_ORIGINS` | Exact deployed frontend origin(s), comma-separated (e.g. `https://your-app.vercel.app`) |

### Frontend (`frontend/.env` — never commit)
| Variable | Production Value / Notes |
| --- | --- |
| `VITE_API_BASE_URL` | `https://<your-render-service>.onrender.com/api/v1` (or `/api/v1` in dev) |
| `VITE_API_PROXY_TARGET` | Dev-only proxy target (`http://localhost:5000`) |
| `VITE_MAX_IMAGE_SIZE_MB` | `5` (mirrors backend) |
| `VITE_MAX_IMAGES_PER_POST` | `4` (mirrors backend) |

---

## Deployment Guide

### Backend on Render
1. Go to [Render](https://render.com) → **New → Blueprint** and connect `https://github.com/vaishk001/VibePost`.
2. Render automatically reads [`render.yaml`](./render.yaml) (`rootDir: backend`, `buildCommand: npm ci`, `startCommand: npm start`, `healthCheckPath: /api/v1/health`).
3. Supply the `sync: false` secrets: `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `CORS_ORIGINS` (your Vercel URL).
4. Verify `GET https://<render-url>/api/v1/health` returns `200` with `database.status: "connected"` and `cloudinaryConfigured: true`.

### Frontend on Vercel
1. Go to [Vercel](https://vercel.com) → **Add New Project** → import `vaishk001/VibePost`.
2. Set **Root Directory** to `frontend`. (`frontend/vercel.json` handles SPA rewrites and security/caching headers.)
3. Set `VITE_API_BASE_URL` to `https://<render-url>/api/v1` and deploy.
4. Update Render's `CORS_ORIGINS` with the final `https://<project>.vercel.app` URL (no trailing slash).

---

## Verification & Assignment Compliance

### Verified Live & Locally
- **Live Production Smoke Test (Render + MongoDB Atlas + Cloudinary + Vercel CORS):** **22/22 passed** — health/CORS (`https://vibe-post-hazel.vercel.app`), signup/login/me/refresh rotation, empty post rejection (`400`), all 3 post types (text-only, image-only via Cloudinary, combined via Cloudinary), public feed, sorting (`newest`, `popular`, `most_commented`), relevance search, post edit/delete & ownership (`403`), 5x concurrent duplicate-like prevention (`likeCount: 1`), liked-by list saving usernames, comments CRUD & ownership, avatar upload/delete via Cloudinary, username rename cross-post sync, password change session revocation, `logout`, `logout-all`, and full test account cleanup (`200`).
- `npm --prefix backend run check` — passed.
- `npm --prefix backend test` — **9/9 integration tests passed**.
- Targeted audit script — verified strict 24-hex ObjectId validation, `isLikedByMe` accuracy beyond `$slice: -10`, 11 post indexes + 5 user indexes, and **strictly 2 MongoDB collections** (`posts`, `users`).
- `npm --prefix frontend run build` — passed cleanly (`1,151` modules, `14.53 kB` custom CSS / `3.87 kB` gzip).
- Zero TailwindCSS confirmed across `frontend/` and `backend/`.

### Assignment Checklist & Bonus Criteria
- [x] Signup/login with email & password stored in MongoDB
- [x] Create text-only, image-only, or combined posts (either field sufficient, empty rejected)
- [x] Public feed showing username, content, likes & comments counts
- [x] Like & comment on any post, saving usernames of likers/commenters
- [x] React.js + Node.js/Express + MongoDB + MUI + Custom CSS (**no TailwindCSS**)
- [x] Strictly two MongoDB collections (`users`, `posts`)
- [x] Instant optimistic like/comment updates with rollback on failure
- [x] Separate `frontend/` and `backend/` folders in GitHub repo
- [x] **Bonus 1 — Clean and modern UI:** Custom design tokens, light/dark themes, Plus Jakarta Sans & Inter typography, image lightbox, skeletons, toasts.
- [x] **Bonus 2 — Responsive and optimized layout:** Three-column desktop, compact tablet icon rail, mobile bottom navigation, code-split Vite chunks, DB-side `$slice` projections.
- [x] **Bonus 3 — Efficient pagination logic:** Keyset cursor pagination backed by compound indexes with `IntersectionObserver` infinite scrolling.
- [x] **Bonus 4 — Well-structured and reusable code:** Modular controllers/services/validators on backend; reusable hooks, cache helpers, contexts, and UI components on frontend.
- [x] **Bonus 5 — Code comments and best practices:** Strict Zod schemas, Helmet, CORS allowlist, magic-byte file checks, atomic updates, rate limiting, error boundary, zero committed secrets.
- [x] **Live Deployment:** Frontend on Vercel, Backend on Render, Database on MongoDB Atlas, Media on Cloudinary — all verified live.

---

## License

MIT
