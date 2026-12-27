# VibePost Frontend

Complete React + Vite + Material UI + Custom CSS + TanStack Query frontend for VibePost (strictly no Tailwind CSS).

## Features

- **Responsive three-column layout** on desktop, compact icon-rail layout on tablet (`768px–1199px`), and seamless mobile header + bottom navigation (`< 768px`).
- **Full backend integration** (`/api/v1`) with Axios credentials (`httpOnly` cookies + in-memory Bearer token), automatic silent token refresh with request deduplication, and real `onUploadProgress` media upload bars.
- **Pages**: Social Feed (`/`), Explore & Search (`/explore`), Public & Own Profiles (`/u/:username`, `/profile`), Individual Post (`/posts/:postId`), Login (`/login`), and Signup (`/signup`).
- **Post Composer & Cards**: Multi-image drag-and-drop previews (up to 4 images, JPEG/PNG/WebP/GIF), custom categorized Emoji Picker with search & recents, upload progress, responsive 1–4 photo grid, full-screen zoomable lightbox viewer, liked-by paginated list, and owner edit/delete controls.
- **Instant Optimistic UI**: Like/unlike, add comment, edit comment, delete comment, and delete post update immediately across all active query caches with exact snapshot rollback and toast feedback on failure.
- **Themes & Polish**: Persistent light/dark theme (zero FOUC), custom CSS design tokens, Plus Jakarta Sans & Inter typography, skeleton loaders, subtle micro-animations, toast notifications, and clean empty states.

## Quick Start

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The Vite dev server runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000` by default (configurable via `VITE_API_PROXY_TARGET`).

## Production Build

```bash
npm run build
npm run preview
```

For deployed cross-origin APIs, set `VITE_API_BASE_URL` (e.g. `https://api.example.com/api/v1`) and ensure the backend `CORS_ORIGINS` includes your frontend origin.
