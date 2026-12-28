# VibePost Backend

Modular, production-deployed REST API built with **Node.js, Express, Mongoose, MongoDB Atlas, Cloudinary, JWT, and bcrypt**.

- **Live API Base (Render):** https://vibepost-api-pugr.onrender.com/api/v1
- **Health Endpoint:** https://vibepost-api-pugr.onrender.com/api/v1/health
- **Blueprint Config:** [`../render.yaml`](../render.yaml)

## Architecture

- **Strictly two MongoDB collections**: `users` and `posts` (no extra session, token, like, or comment collections).
- **Embedded interactions**: `posts.likes` and `posts.comments` store `{ userId, username, ... }` directly inside each post document, with atomic `$push`/`$pull`/`$inc` updates maintaining `likeCount` and `commentCount`.
- **Stateless JWT + session revocation without extra collections**: `tokenVersion` lives on each `users` document. Issuing short-lived access tokens and refresh tokens (both as `httpOnly` cookies and JSON fields for Bearer clients) supports session persistence, password-change invalidation, and `logout-all`.
- **Real Cloudinary image uploads**: Uses `multer` memory storage + magic-byte MIME validation + Cloudinary `upload_stream`, with automatic rollback on DB failure and cleanup on image replacement/post deletion/account deletion.
- **Zero mocks**: Missing Cloudinary credentials return `503 CLOUDINARY_NOT_CONFIGURED` honestly in development and fail fast at startup in production.
- **Strict ID & feed efficiency**: Validates IDs with a strict 24-hex ObjectId regex (rejects arbitrary 12-char strings cleanly) and slices `likes` (`-10`) / `comments` (`-3`) inside MongoDB aggregation while accurately computing `isLikedByMe` against the full `likes` array.

## Folder Structure

```text
backend/
├── .env.example
├── package.json
├── src/
│   ├── app.js                     # Express app factory (security, CORS, routes, errors)
│   ├── server.js                  # Entrypoint with graceful shutdown & Atlas index init
│   ├── config/                    # env, db, cloudinary, cors
│   ├── models/                    # User (users) & Post (posts)
│   ├── middleware/                # auth, rateLimiter, upload, validate, errorHandler, notFound
│   ├── validators/                # Zod schemas for auth, users, posts, comments, queries
│   ├── services/                  # tokenService, cloudinaryService, usernameSyncService
│   ├── controllers/               # authController, userController, postController
│   ├── routes/                    # health, auth, users, posts
│   └── utils/                     # AppError, asyncHandler, cursor
└── tests/
    └── api.test.js                # End-to-end integration test suite against real MongoDB
```

## Database Collections & Indexes

### `users`
- `username` (unique, lowercase, 3–30 chars), `email` (unique, lowercase), `passwordHash` (`select: false`), `displayName`, `bio`, `avatar` (Cloudinary metadata or `null`), `tokenVersion` (`select: false`), `createdAt`, `updatedAt`.
- Indexes:
  - `users_email_unique`: `{ email: 1 }` unique
  - `users_username_unique`: `{ username: 1 }` unique
  - `users_created_desc`: `{ createdAt: -1, _id: -1 }`
  - `users_search_text`: `{ username: 'text', displayName: 'text' }`

### `posts`
- `author`: `{ userId, username }`
- `text`: string (max 2000 chars)
- `images`: `[{ url, publicId, width, height, format, bytes }]`
- `likes`: `[{ userId, username, createdAt }]` + `likeCount`
- `comments`: `[{ _id, userId, username, text, createdAt, updatedAt }]` + `commentCount`
- Schema `pre('validate')` rejects empty posts (neither text nor image).
- Indexes:
  - `posts_created_desc`: `{ createdAt: -1, _id: -1 }`
  - `posts_created_asc`: `{ createdAt: 1, _id: 1 }`
  - `posts_popular_desc`: `{ likeCount: -1, _id: -1 }`
  - `posts_commented_desc`: `{ commentCount: -1, _id: -1 }`
  - `posts_author_created_desc`: `{ 'author.userId': 1, createdAt: -1, _id: -1 }`
  - `posts_author_popular_desc`: `{ 'author.userId': 1, likeCount: -1, _id: -1 }`
  - `posts_author_commented_desc`: `{ 'author.userId': 1, commentCount: -1, _id: -1 }`
  - `posts_likes_user`: `{ 'likes.userId': 1 }`
  - `posts_comments_user`: `{ 'comments.userId': 1 }`
  - `posts_search_text`: `{ text: 'text', 'author.username': 'text', 'comments.text': 'text' }`

When a user changes their username, `usernameSyncService` atomically updates `author.username`, `likes.$[].username`, and `comments.$[].username` across `posts`. When a user deletes their account, their posts and Cloudinary images are deleted and their likes/comments are removed atomically with recalculated counts via aggregation pipeline updates.

## API Endpoints (`/api/v1`)

### Health
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | Public | Server liveness, DB status, Cloudinary config status |

### Auth
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/signup` | Public | Register account, hash password with bcrypt, issue JWT cookies + tokens |
| POST | `/auth/login` | Public | Login via email, username, or `identifier` |
| POST | `/auth/refresh` | Refresh cookie/body | Rotate access & refresh tokens (checks `tokenVersion`) |
| POST | `/auth/logout` | Public | Clear auth cookies |
| POST | `/auth/logout-all` | Required | Increment `tokenVersion` to revoke all active sessions |
| GET | `/auth/me` | Required | Current authenticated user profile |

### Users & Profiles
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/users?q=&cursor=&limit=` | Public | Search or list users (cursor-paginated) |
| GET | `/users/:username` | Public | Public user profile + `postCount` |
| GET | `/users/:username/posts?sort=&cursor=&limit=` | Optional | Cursor-paginated posts by user |
| PATCH | `/users/me` | Required | Update `username`, `displayName`, `bio` (syncs embedded usernames) |
| PATCH | `/users/me/avatar` | Required | Upload avatar (`multipart/form-data`, field `avatar`) to Cloudinary |
| DELETE | `/users/me/avatar` | Required | Remove avatar from Cloudinary and user profile |
| PATCH | `/users/me/password` | Required | Change password, revoke old sessions, issue fresh tokens |
| DELETE | `/users/me` | Required | Delete account (requires `password`), posts, Cloudinary assets, and interactions |

### Posts, Likes & Comments
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/posts?q=&author=&sort=&cursor=&limit=` | Optional | Public feed (`newest`, `oldest`, `popular`, `most_commented`, `relevance`) |
| POST | `/posts` | Required | Create text-only, image-only, or combined post (`image` or `images` field); rejects empty |
| GET | `/posts/:postId` | Optional | Get single post with full embedded likes & comments |
| PATCH | `/posts/:postId` | Owner | Update post text, add images, `removeImagePublicIds`, or `clearImages` |
| DELETE | `/posts/:postId` | Owner | Delete post and its Cloudinary images |
| GET | `/posts/:postId/likes?offset=&limit=` | Public | Paginated likes list (`userId`, `username`, `createdAt`) |
| POST | `/posts/:postId/like` | Required | Atomic idempotent like |
| DELETE | `/posts/:postId/like` | Required | Atomic idempotent unlike |
| GET | `/posts/:postId/comments?sort=&cursor=&limit=` | Public | Cursor-paginated embedded comments (`newest` / `oldest`) |
| POST | `/posts/:postId/comments` | Required | Add embedded comment (atomic `$push` + `$inc`) |
| PATCH | `/posts/:postId/comments/:commentId` | Comment owner | Edit embedded comment |
| DELETE | `/posts/:postId/comments/:commentId` | Comment or post owner | Delete embedded comment (atomic `$pull` + `$inc`) |

## Running Tests

The integration test suite runs against a real MongoDB instance:

```bash
# If local mongod is available, api.test.js will automatically launch an isolated temp mongod
# OR provide TEST_MONGODB_URI to run against MongoDB Atlas / an existing instance
npm test
```

## Deployment Checklist

1. Set `NODE_ENV=production`, strong `JWT_SECRET` (32+ chars) and distinct `JWT_REFRESH_SECRET`.
2. Set `MONGODB_URI` to your MongoDB Atlas SRV connection string and `MONGODB_DB_NAME`.
3. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `CLOUDINARY_FOLDER_MODE` (`dynamic` for newer Cloudinary accounts, `fixed` for legacy accounts).
4. Set `CORS_ORIGINS` to your deployed frontend origin(s) (comma-separated, no trailing slash).
5. Set `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=none` (for cross-site frontend/API domains over HTTPS).
6. Set `TRUST_PROXY=1` when running behind Render, Railway, Fly.io, Heroku, or NGINX so rate limiting uses the real client IP.
7. Deploy effortlessly with the root [`../render.yaml`](../render.yaml) Render Blueprint, or start manually with `npm start` (verifies indexes on boot for both collections).

