# VibePost Frontend

React 19 + Vite 6 + Material UI v7 + Custom CSS + TanStack Query v5 frontend for VibePost (**strictly no TailwindCSS**).

- **Live App (Vercel):** https://vibe-post-hazel.vercel.app
- **Connected API (Render):** https://vibepost-api-pugr.onrender.com/api/v1

## Features & Layout

- **Full-width open three-pane dashboard** (`>= 1200px`, wider at `>= 1536px`) with sticky `TopNavbar` (global live search via `/` or `Ctrl+K`, API online status pill, theme toggle, `+ New Post`, account menu), border-separated `LeftSidebar` (`Workspace` & `Account`), hairline-divided open feed stream (no stacked card soup), and a continuous `RightSidebar` (`Popular now`, `People`, live `System status`, `Shortcuts`).
- **Responsive breakpoints:** Compact icon rail on tablet (`768px–1199px`) and seamless top bar + fixed safe-area bottom navigation on mobile (`< 768px`).
- **Pages:** Social Feed (`/`), Explore & Search (`/explore`), Public & Own Profiles (`/u/:username`, `/profile`), Individual Post (`/posts/:postId`), Login (`/login`), Signup (`/signup`), and 404.
- **Composer & Cards:** Drag-and-drop multi-image uploader (up to 4 images, JPEG/PNG/WebP/GIF, 5 MB each), custom categorized Emoji Picker (162 emojis with search & recents), character progress ring, real Axios `onUploadProgress`, responsive 1–4 photo grid, zoomable `ImageLightbox` with keyboard nav, paginated `LikedByDialog`, expandable inline comments, and owner edit/delete controls.
- **Optimistic UI with rollback:** Like/unlike, add/edit/delete comment, and delete post update immediately across all active query caches with exact snapshot rollback and draft restoration on failure.
- **API URL safety:** `src/config/env.js` automatically appends `/api/v1` when `VITE_API_BASE_URL` is provided as a bare origin.
- **Themes & accessibility:** Persistent light/dark theme (zero FOUC), skip-to-content link, semantic landmarks, `ErrorBoundary`, skeletons, toasts, and honest offline/error states.

## Quick Start

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000` by default (configurable via `VITE_API_PROXY_TARGET`).

## Production Build & Vercel

```bash
npm run build
npm run preview
```

Vercel configuration lives in [`vercel.json`](./vercel.json) (SPA route rewrites, security headers, immutable `/assets/*` caching). Set `VITE_API_BASE_URL` in Vercel to `https://<your-render-service>.onrender.com/api/v1` and add your Vercel origin to the backend's `CORS_ORIGINS`.
