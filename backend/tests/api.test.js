import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { loadEnv } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Post } from '../src/models/Post.js';

// Minimal valid 1x1 PNG buffer (real PNG magic bytes + header)
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc000000301010018dd8db00000000049454e44ae426082',
  'hex'
);

async function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function startTempMongod() {
  const port = await getFreePort();
  const baseTempDir =
    process.env.TEST_MONGO_TMPDIR ||
    path.join(path.dirname(fileURLToPath(import.meta.url)), '.tmp-mongo');
  await fs.mkdir(baseTempDir, { recursive: true });
  const dbPath = await fs.mkdtemp(path.join(baseTempDir, 'run-'));
  const mongodCandidates = [
    process.env.MONGOD_PATH,
    'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe',
    'mongod',
  ].filter(Boolean);

  let mongodBin = 'mongod';
  for (const candidate of mongodCandidates) {
    if (candidate === 'mongod') {
      mongodBin = candidate;
      break;
    }
    try {
      await fs.access(candidate);
      mongodBin = candidate;
      break;
    } catch {
      // try next
    }
  }

  const proc = spawn(
    mongodBin,
    [
      '--dbpath',
      dbPath,
      '--port',
      String(port),
      '--bind_ip',
      '127.0.0.1',
      '--wiredTigerCacheSizeGB',
      '0.25',
      '--quiet',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Timed out waiting for temporary mongod to start.'));
    }, 20_000);

    const checkReady = (chunk) => {
      const text = chunk.toString();
      if (text.includes('Waiting for connections')) {
        clearTimeout(timeout);
        resolve();
      }
    };

    proc.stdout.on('data', checkReady);
    proc.stderr.on('data', checkReady);
    proc.once('error', (err) => {
      clearTimeout(timeout);
      reject(err);
    });
    proc.once('exit', (code) => {
      clearTimeout(timeout);
      reject(new Error(`mongod exited early with code ${code}`));
    });
  });

  return {
    uri: `mongodb://127.0.0.1:${port}/vibepost_test`,
    async stop() {
      await new Promise((resolve) => {
        if (proc.exitCode !== null) return resolve();
        proc.once('exit', resolve);
        proc.kill('SIGTERM');
        setTimeout(() => {
          if (proc.exitCode === null) proc.kill('SIGKILL');
        }, 5_000).unref();
      });
      await fs.rm(dbPath, { recursive: true, force: true }).catch(() => {});
      await fs.rmdir(baseTempDir).catch(() => {});
    },
  };
}

function extractCookies(response) {
  const raw = response.headers.getSetCookie?.() || [];
  const jar = {};
  for (const line of raw) {
    const [pair] = line.split(';');
    const eq = pair.indexOf('=');
    if (eq > 0) {
      jar[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
    }
  }
  return jar;
}

function cookieHeader(jar) {
  return Object.entries(jar)
    .filter(([, v]) => Boolean(v))
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

async function apiRequest(baseUrl, urlPath, { method = 'GET', body, token, cookies, headers = {} } = {}) {
  const reqHeaders = { ...headers };
  if (token) reqHeaders.Authorization = `Bearer ${token}`;
  if (cookies) reqHeaders.Cookie = cookieHeader(cookies);

  let payload = body;
  if (body && !(body instanceof FormData) && typeof body === 'object') {
    reqHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers: reqHeaders,
    body: payload,
  });

  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }

  return {
    status: res.status,
    headers: res.headers,
    cookies: extractCookies(res),
    json,
  };
}

describe('VibePost Backend End-to-End API Tests', () => {
  let mongoHandle = null;
  let server = null;
  let baseUrl = '';
  let env = null;

  let alice = null;
  let bob = null;
  let charlie = null;

  before(async () => {
    let mongoUri = process.env.TEST_MONGODB_URI;
    if (!mongoUri) {
      mongoHandle = await startTempMongod();
      mongoUri = mongoHandle.uri;
    }

    env = loadEnv({
      NODE_ENV: 'test',
      PORT: '0',
      MONGODB_URI: mongoUri,
      MONGODB_DB_NAME: 'vibepost_test',
      JWT_SECRET: 'test-jwt-secret-key-with-plenty-of-length-123456',
      JWT_REFRESH_SECRET: 'test-refresh-secret-key-distinct-and-long-987654',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
      BCRYPT_SALT_ROUNDS: '4',
      CORS_ORIGINS: 'http://localhost:5173',
      CLOUDINARY_CLOUD_NAME: '',
      CLOUDINARY_API_KEY: '',
      CLOUDINARY_API_SECRET: '',
      MAX_IMAGE_SIZE_MB: '1',
      MAX_IMAGES_PER_POST: '3',
      RATE_LIMIT_MAX: '500',
      AUTH_RATE_LIMIT_MAX: '200',
      WRITE_RATE_LIMIT_MAX: '300',
    });

    await connectDatabase(env);
    await User.init();
    await Post.init();

    const app = createApp(env);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
    if (mongoHandle) {
      await mongoHandle.stop();
    }
  });

  it('validates environment config strictly', () => {
    assert.throws(() => loadEnv({ MONGODB_URI: '', JWT_SECRET: 'x' }), /MONGODB_URI/);
    assert.throws(() => loadEnv({ MONGODB_URI: 'mongodb://x', JWT_SECRET: '' }), /JWT_SECRET/);
    assert.throws(
      () =>
        loadEnv({
          NODE_ENV: 'production',
          MONGODB_URI: 'mongodb://x',
          JWT_SECRET: 'short',
          CLOUDINARY_CLOUD_NAME: '',
          CLOUDINARY_API_KEY: '',
          CLOUDINARY_API_SECRET: '',
        }),
      /CLOUDINARY_CLOUD_NAME/
    );
    const defaultModeEnv = loadEnv({
      MONGODB_URI: 'mongodb://x',
      JWT_SECRET: 'a'.repeat(32),
      CLOUDINARY_FOLDER_MODE: '',
    });
    assert.equal(defaultModeEnv.cloudinary.folderMode, 'dynamic');
    const fixedModeEnv = loadEnv({
      MONGODB_URI: 'mongodb://x',
      JWT_SECRET: 'a'.repeat(32),
      CLOUDINARY_FOLDER_MODE: 'fixed',
    });
    assert.equal(fixedModeEnv.cloudinary.folderMode, 'fixed');
  });

  it('exposes health, root, 404, CORS, and NoSQL key sanitization', async () => {
    const root = await apiRequest(baseUrl, '/');
    assert.equal(root.status, 200);
    assert.equal(root.json.success, true);

    const health = await apiRequest(baseUrl, '/api/v1/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.data.database.status, 'connected');
    assert.equal(health.json.data.cloudinaryConfigured, false);

    const notFound = await apiRequest(baseUrl, '/api/v1/does-not-exist');
    assert.equal(notFound.status, 404);
    assert.equal(notFound.json.error.code, 'ROUTE_NOT_FOUND');

    const allowedCors = await apiRequest(baseUrl, '/api/v1/health', {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(allowedCors.status, 200);
    assert.equal(allowedCors.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.equal(allowedCors.headers.get('access-control-allow-credentials'), 'true');

    const blockedCors = await apiRequest(baseUrl, '/api/v1/health', {
      headers: { Origin: 'https://evil.example.com' },
    });
    assert.equal(blockedCors.status, 403);
    assert.equal(blockedCors.json.error.code, 'CORS_BLOCKED');

    const injection = await apiRequest(baseUrl, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: { $ne: '' }, password: 'Password1' },
    });
    assert.equal(injection.status, 400);
    assert.equal(injection.json.error.code, 'INVALID_REQUEST_KEYS');
  });

  it('creates strictly two collections (users and posts) with required indexes', async () => {
    const collections = await mongoose.connection.db.listCollections().toArray();
    const names = collections.map((c) => c.name).sort();
    assert.deepEqual(names, ['posts', 'users']);

    const userIndexes = (await User.collection.indexes()).map((i) => i.name);
    assert.ok(userIndexes.includes('users_email_unique'));
    assert.ok(userIndexes.includes('users_username_unique'));
    assert.ok(userIndexes.includes('users_search_text'));

    const postIndexes = (await Post.collection.indexes()).map((i) => i.name);
    for (const idx of [
      'posts_created_desc',
      'posts_created_asc',
      'posts_popular_desc',
      'posts_commented_desc',
      'posts_author_created_desc',
      'posts_author_popular_desc',
      'posts_likes_user',
      'posts_comments_user',
      'posts_search_text',
    ]) {
      assert.ok(postIndexes.includes(idx), `Missing index ${idx}`);
    }
  });

  it('handles signup, login, validation, cookies, refresh, and logout-all revocation', async () => {
    const badSignup = await apiRequest(baseUrl, '/api/v1/auth/signup', {
      method: 'POST',
      body: { username: 'a', email: 'not-email', password: 'short' },
    });
    assert.equal(badSignup.status, 400);
    assert.equal(badSignup.json.error.code, 'VALIDATION_ERROR');

    const signupAlice = await apiRequest(baseUrl, '/api/v1/auth/signup', {
      method: 'POST',
      body: {
        username: 'alice_dev',
        email: 'alice@example.com',
        password: 'Password123',
        displayName: 'Alice Developer',
        bio: 'Building VibePost',
      },
    });
    assert.equal(signupAlice.status, 201);
    assert.equal(signupAlice.json.data.user.username, 'alice_dev');
    assert.equal(signupAlice.json.data.user.passwordHash, undefined);
    assert.equal(signupAlice.json.data.user.tokenVersion, undefined);
    assert.ok(signupAlice.cookies.vp_access_token);
    assert.ok(signupAlice.cookies.vp_refresh_token);

    alice = {
      id: signupAlice.json.data.user.id,
      username: 'alice_dev',
      token: signupAlice.json.data.accessToken,
      refreshToken: signupAlice.json.data.refreshToken,
      cookies: signupAlice.cookies,
    };

    const dupEmail = await apiRequest(baseUrl, '/api/v1/auth/signup', {
      method: 'POST',
      body: { username: 'alice2', email: 'alice@example.com', password: 'Password123' },
    });
    assert.equal(dupEmail.status, 409);
    assert.equal(dupEmail.json.error.code, 'EMAIL_TAKEN');

    const dupUser = await apiRequest(baseUrl, '/api/v1/auth/signup', {
      method: 'POST',
      body: { username: 'alice_dev', email: 'alice2@example.com', password: 'Password123' },
    });
    assert.equal(dupUser.status, 409);
    assert.equal(dupUser.json.error.code, 'USERNAME_TAKEN');

    const signupBob = await apiRequest(baseUrl, '/api/v1/auth/signup', {
      method: 'POST',
      body: { username: 'bob_builder', email: 'bob@example.com', password: 'Password123', displayName: 'Bob' },
    });
    assert.equal(signupBob.status, 201);
    bob = {
      id: signupBob.json.data.user.id,
      username: 'bob_builder',
      token: signupBob.json.data.accessToken,
      refreshToken: signupBob.json.data.refreshToken,
      cookies: signupBob.cookies,
    };

    const signupCharlie = await apiRequest(baseUrl, '/api/v1/auth/signup', {
      method: 'POST',
      body: { username: 'charlie_qa', email: 'charlie@example.com', password: 'Password123' },
    });
    assert.equal(signupCharlie.status, 201);
    charlie = {
      id: signupCharlie.json.data.user.id,
      username: 'charlie_qa',
      token: signupCharlie.json.data.accessToken,
      refreshToken: signupCharlie.json.data.refreshToken,
      cookies: signupCharlie.cookies,
    };

    // Wrong password
    const badLogin = await apiRequest(baseUrl, '/api/v1/auth/login', {
      method: 'POST',
      body: { identifier: 'alice@example.com', password: 'WrongPassword1' },
    });
    assert.equal(badLogin.status, 401);

    // Login by username
    const loginByUsername = await apiRequest(baseUrl, '/api/v1/auth/login', {
      method: 'POST',
      body: { username: 'alice_dev', password: 'Password123' },
    });
    assert.equal(loginByUsername.status, 200);
    const oldAccess = loginByUsername.json.data.accessToken;
    const oldRefresh = loginByUsername.json.data.refreshToken;

    // Session persistence via cookie and Bearer
    const meByCookie = await apiRequest(baseUrl, '/api/v1/auth/me', { cookies: alice.cookies });
    assert.equal(meByCookie.status, 200);
    assert.equal(meByCookie.json.data.user.email, 'alice@example.com');

    const meUnauth = await apiRequest(baseUrl, '/api/v1/auth/me');
    assert.equal(meUnauth.status, 401);

    // Refresh via cookie
    const refreshed = await apiRequest(baseUrl, '/api/v1/auth/refresh', {
      method: 'POST',
      cookies: alice.cookies,
    });
    assert.equal(refreshed.status, 200);
    assert.ok(refreshed.json.data.accessToken);

    // Logout clears cookies
    const logout = await apiRequest(baseUrl, '/api/v1/auth/logout', { method: 'POST' });
    assert.equal(logout.status, 200);

    // Logout-all revokes all previously issued tokens via tokenVersion bump
    const logoutAll = await apiRequest(baseUrl, '/api/v1/auth/logout-all', {
      method: 'POST',
      token: alice.token,
    });
    assert.equal(logoutAll.status, 200);

    const revokedMe = await apiRequest(baseUrl, '/api/v1/auth/me', { token: oldAccess });
    assert.equal(revokedMe.status, 401);
    assert.equal(revokedMe.json.error.code, 'SESSION_REVOKED');

    const revokedRefresh = await apiRequest(baseUrl, '/api/v1/auth/refresh', {
      method: 'POST',
      body: { refreshToken: oldRefresh },
    });
    assert.equal(revokedRefresh.status, 401);
    assert.equal(revokedRefresh.json.error.code, 'SESSION_REVOKED');

    // Log Alice back in cleanly
    const aliceReLogin = await apiRequest(baseUrl, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'alice@example.com', password: 'Password123' },
    });
    assert.equal(aliceReLogin.status, 200);
    alice.token = aliceReLogin.json.data.accessToken;
    alice.cookies = aliceReLogin.cookies;
  });

  it('rejects empty posts, spoofed files, oversized files, and returns 503 honestly when Cloudinary is unset', async () => {
    const emptyJson = await apiRequest(baseUrl, '/api/v1/posts', {
      method: 'POST',
      token: alice.token,
      body: { text: '   ' },
    });
    assert.equal(emptyJson.status, 400);
    assert.equal(emptyJson.json.error.code, 'EMPTY_POST');

    const emptyObject = await apiRequest(baseUrl, '/api/v1/posts', {
      method: 'POST',
      token: alice.token,
      body: {},
    });
    assert.equal(emptyObject.status, 400);
    assert.equal(emptyObject.json.error.code, 'EMPTY_POST');

    // Spoofed executable disguised as PNG
    const spoofForm = new FormData();
    spoofForm.append('image', new Blob([Buffer.from('not a real png file at all!!')], { type: 'image/png' }), 'fake.png');
    const spoofRes = await apiRequest(baseUrl, '/api/v1/posts', {
      method: 'POST',
      token: alice.token,
      body: spoofForm,
    });
    assert.equal(spoofRes.status, 400);
    assert.equal(spoofRes.json.error.code, 'INVALID_IMAGE_SIGNATURE');

    // Unsupported MIME type
    const badMimeForm = new FormData();
    badMimeForm.append('image', new Blob([Buffer.from('<script>alert(1)</script>')], { type: 'text/html' }), 'x.html');
    const badMimeRes = await apiRequest(baseUrl, '/api/v1/posts', {
      method: 'POST',
      token: alice.token,
      body: badMimeForm,
    });
    assert.equal(badMimeRes.status, 400);
    assert.equal(badMimeRes.json.error.code, 'INVALID_IMAGE_TYPE');

    // Oversized image (> 1 MB test limit)
    const bigBuf = Buffer.concat([VALID_PNG_BUFFER, Buffer.alloc(1.2 * 1024 * 1024)]);
    const bigForm = new FormData();
    bigForm.append('image', new Blob([bigBuf], { type: 'image/png' }), 'big.png');
    const bigRes = await apiRequest(baseUrl, '/api/v1/posts', {
      method: 'POST',
      token: alice.token,
      body: bigForm,
    });
    assert.equal(bigRes.status, 413);
    assert.equal(bigRes.json.error.code, 'FILE_TOO_LARGE');

    // Valid PNG image-only post fails cleanly with 503 (never mocks upload URL!)
    const validImageOnly = new FormData();
    validImageOnly.append('image', new Blob([VALID_PNG_BUFFER], { type: 'image/png' }), 'pixel.png');
    const imageOnlyRes = await apiRequest(baseUrl, '/api/v1/posts', {
      method: 'POST',
      token: alice.token,
      body: validImageOnly,
    });
    assert.equal(imageOnlyRes.status, 503);
    assert.equal(imageOnlyRes.json.error.code, 'CLOUDINARY_NOT_CONFIGURED');

    // Valid PNG + text combined post also fails cleanly with 503
    const combinedForm = new FormData();
    combinedForm.append('text', 'Combined photo post');
    combinedForm.append('image', new Blob([VALID_PNG_BUFFER], { type: 'image/png' }), 'pixel.png');
    const combinedRes = await apiRequest(baseUrl, '/api/v1/posts', {
      method: 'POST',
      token: alice.token,
      body: combinedForm,
    });
    assert.equal(combinedRes.status, 503);
    assert.equal(combinedRes.json.error.code, 'CLOUDINARY_NOT_CONFIGURED');

    // Avatar upload behaves identically
    const avatarForm = new FormData();
    avatarForm.append('avatar', new Blob([VALID_PNG_BUFFER], { type: 'image/png' }), 'avatar.png');
    const avatarRes = await apiRequest(baseUrl, '/api/v1/users/me/avatar', {
      method: 'PATCH',
      token: alice.token,
      body: avatarForm,
    });
    assert.equal(avatarRes.status, 503);
    assert.equal(avatarRes.json.error.code, 'CLOUDINARY_NOT_CONFIGURED');

    // No orphan posts created
    const count = await Post.countDocuments();
    assert.equal(count, 0);
  });

  it('supports post CRUD, ownership enforcement, atomic likes, and comment CRUD', async () => {
    const createRes = await apiRequest(baseUrl, '/api/v1/posts', {
      method: 'POST',
      token: alice.token,
      body: { text: 'Hello VibePost! Launching our new social platform with MongoDB.' },
    });
    assert.equal(createRes.status, 201);
    const postId = createRes.json.data.post.id;
    assert.equal(createRes.json.data.post.author.username, 'alice_dev');

    // Invalid ObjectId
    const invalidId = await apiRequest(baseUrl, '/api/v1/posts/not-an-id');
    assert.equal(invalidId.status, 400);

    // Public read works without auth
    const pubGet = await apiRequest(baseUrl, `/api/v1/posts/${postId}`);
    assert.equal(pubGet.status, 200);
    assert.equal(pubGet.json.data.post.isLikedByMe, false);

    // Ownership checks
    const bobEdit = await apiRequest(baseUrl, `/api/v1/posts/${postId}`, {
      method: 'PATCH',
      token: bob.token,
      body: { text: 'Hijacked!' },
    });
    assert.equal(bobEdit.status, 403);

    const bobDelete = await apiRequest(baseUrl, `/api/v1/posts/${postId}`, {
      method: 'DELETE',
      token: bob.token,
    });
    assert.equal(bobDelete.status, 403);

    // Owner cannot empty out a text-only post
    const emptyPatch = await apiRequest(baseUrl, `/api/v1/posts/${postId}`, {
      method: 'PATCH',
      token: alice.token,
      body: { text: '   ' },
    });
    assert.equal(emptyPatch.status, 400);
    assert.equal(emptyPatch.json.error.code, 'EMPTY_POST');

    // Owner updates text
    const aliceEdit = await apiRequest(baseUrl, `/api/v1/posts/${postId}`, {
      method: 'PATCH',
      token: alice.token,
      body: { text: 'Hello VibePost! Launching our modular MERN backend with MongoDB.' },
    });
    assert.equal(aliceEdit.status, 200);
    assert.match(aliceEdit.json.data.post.text, /modular MERN/);

    // Unauthenticated interactions blocked
    assert.equal(
      (await apiRequest(baseUrl, `/api/v1/posts/${postId}/like`, { method: 'POST' })).status,
      401
    );
    assert.equal(
      (
        await apiRequest(baseUrl, `/api/v1/posts/${postId}/comments`, {
          method: 'POST',
          body: { text: 'Anon comment' },
        })
      ).status,
      401
    );

    // Atomic concurrency test: 10 parallel likes from Bob produce exactly 1 like!
    const concurrentLikes = await Promise.all(
      Array.from({ length: 10 }, () =>
        apiRequest(baseUrl, `/api/v1/posts/${postId}/like`, {
          method: 'POST',
          token: bob.token,
        })
      )
    );
    assert.equal(concurrentLikes.filter((r) => r.json.data.changed === true).length, 1);
    assert.equal(concurrentLikes.every((r) => r.status === 200 && r.json.data.likeCount === 1), true);

    // Charlie likes too
    const charlieLike = await apiRequest(baseUrl, `/api/v1/posts/${postId}/like`, {
      method: 'POST',
      token: charlie.token,
    });
    assert.equal(charlieLike.status, 200);
    assert.equal(charlieLike.json.data.likeCount, 2);

    // Authenticated view reports isLikedByMe accurately
    const bobView = await apiRequest(baseUrl, `/api/v1/posts/${postId}`, { token: bob.token });
    assert.equal(bobView.json.data.post.isLikedByMe, true);
    const aliceView = await apiRequest(baseUrl, `/api/v1/posts/${postId}`, { token: alice.token });
    assert.equal(aliceView.json.data.post.isLikedByMe, false);

    // Likes endpoint contains userId + username
    const likesList = await apiRequest(baseUrl, `/api/v1/posts/${postId}/likes`);
    assert.equal(likesList.status, 200);
    assert.equal(likesList.json.data.likeCount, 2);
    assert.ok(likesList.json.data.likes.some((l) => l.userId === bob.id && l.username === 'bob_builder'));

    // Concurrent comments by Bob & Charlie
    const [c1, c2, c3] = await Promise.all([
      apiRequest(baseUrl, `/api/v1/posts/${postId}/comments`, {
        method: 'POST',
        token: bob.token,
        body: { text: 'First comment from Bob!' },
      }),
      apiRequest(baseUrl, `/api/v1/posts/${postId}/comments`, {
        method: 'POST',
        token: bob.token,
        body: { text: 'Second comment from Bob!' },
      }),
      apiRequest(baseUrl, `/api/v1/posts/${postId}/comments`, {
        method: 'POST',
        token: charlie.token,
        body: { text: 'Awesome launch!' },
      }),
    ]);
    assert.equal(c1.status, 201);
    assert.equal(c2.status, 201);
    assert.equal(c3.status, 201);

    const bobCommentId = c1.json.data.comment.id;
    const bobComment2Id = c2.json.data.comment.id;
    const charlieCommentId = c3.json.data.comment.id;

    // Verify embedded comment count
    const commentsPage1 = await apiRequest(baseUrl, `/api/v1/posts/${postId}/comments?sort=oldest&limit=2`);
    assert.equal(commentsPage1.status, 200);
    assert.equal(commentsPage1.json.data.commentCount, 3);
    assert.equal(commentsPage1.json.data.comments.length, 2);
    assert.equal(commentsPage1.json.data.pagination.hasMore, true);

    const commentsPage2 = await apiRequest(
      baseUrl,
      `/api/v1/posts/${postId}/comments?sort=oldest&limit=2&cursor=${commentsPage1.json.data.pagination.nextCursor}`
    );
    assert.equal(commentsPage2.status, 200);
    assert.equal(commentsPage2.json.data.comments.length, 1);
    assert.equal(commentsPage2.json.data.pagination.hasMore, false);

    // Comment edit ownership: Charlie & Alice (post owner) cannot edit Bob's comment
    assert.equal(
      (
        await apiRequest(baseUrl, `/api/v1/posts/${postId}/comments/${bobCommentId}`, {
          method: 'PATCH',
          token: charlie.token,
          body: { text: 'Nope' },
        })
      ).status,
      403
    );
    assert.equal(
      (
        await apiRequest(baseUrl, `/api/v1/posts/${postId}/comments/${bobCommentId}`, {
          method: 'PATCH',
          token: alice.token,
          body: { text: 'Nope' },
        })
      ).status,
      403
    );
    const bobCommentEdit = await apiRequest(baseUrl, `/api/v1/posts/${postId}/comments/${bobCommentId}`, {
      method: 'PATCH',
      token: bob.token,
      body: { text: 'Edited comment from Bob!' },
    });
    assert.equal(bobCommentEdit.status, 200);
    assert.equal(bobCommentEdit.json.data.comment.text, 'Edited comment from Bob!');

    // Comment delete ownership: Charlie cannot delete Bob's comment
    assert.equal(
      (
        await apiRequest(baseUrl, `/api/v1/posts/${postId}/comments/${bobCommentId}`, {
          method: 'DELETE',
          token: charlie.token,
        })
      ).status,
      403
    );

    // Post owner (Alice) can delete Charlie's comment on Alice's post
    const aliceDeletesCharlieComment = await apiRequest(
      baseUrl,
      `/api/v1/posts/${postId}/comments/${charlieCommentId}`,
      { method: 'DELETE', token: alice.token }
    );
    assert.equal(aliceDeletesCharlieComment.status, 200);
    assert.equal(aliceDeletesCharlieComment.json.data.commentCount, 2);

    // Double-delete returns 404 and keeps count at 2
    const doubleDel = await apiRequest(
      baseUrl,
      `/api/v1/posts/${postId}/comments/${charlieCommentId}`,
      { method: 'DELETE', token: alice.token }
    );
    assert.equal(doubleDel.status, 404);

    // Re-add Charlie's comment for account-deletion cleanup test later
    const cAgain = await apiRequest(baseUrl, `/api/v1/posts/${postId}/comments`, {
      method: 'POST',
      token: charlie.token,
      body: { text: 'Charlie comment 1 for cleanup' },
    });
    const cAgain2 = await apiRequest(baseUrl, `/api/v1/posts/${postId}/comments`, {
      method: 'POST',
      token: charlie.token,
      body: { text: 'Charlie comment 2 for cleanup' },
    });
    assert.equal(cAgain.status, 201);
    assert.equal(cAgain2.status, 201);

    // Profile username rename syncs author, likes, and comments in posts
    const renameBob = await apiRequest(baseUrl, '/api/v1/users/me', {
      method: 'PATCH',
      token: bob.token,
      body: { username: 'bob_renamed', displayName: 'Bob Renamed' },
    });
    assert.equal(renameBob.status, 200);
    bob.username = 'bob_renamed';

    const afterRename = await apiRequest(baseUrl, `/api/v1/posts/${postId}`);
    assert.ok(afterRename.json.data.post.likes.some((l) => l.userId === bob.id && l.username === 'bob_renamed'));
    const renamedComments = afterRename.json.data.post.comments.filter((c) => c.userId === bob.id);
    assert.equal(renamedComments.length, 2);
    assert.ok(renamedComments.every((c) => c.username === 'bob_renamed'));

    // Also keep bobCommentId & bobComment2Id checked via unlike idempotency
    const unlikeBob = await apiRequest(baseUrl, `/api/v1/posts/${postId}/like`, {
      method: 'DELETE',
      token: bob.token,
    });
    assert.equal(unlikeBob.status, 200);
    assert.equal(unlikeBob.json.data.changed, true);
    assert.equal(unlikeBob.json.data.likeCount, 1);

    const unlikeBobAgain = await apiRequest(baseUrl, `/api/v1/posts/${postId}/like`, {
      method: 'DELETE',
      token: bob.token,
    });
    assert.equal(unlikeBobAgain.status, 200);
    assert.equal(unlikeBobAgain.json.data.changed, false);

    assert.ok(bobComment2Id);
  });

  it('supports search, sorting, and cursor-based pagination without duplicates or gaps', async () => {
    const createdPosts = [];
    for (let i = 1; i <= 7; i += 1) {
      const author = i % 2 === 0 ? bob : alice;
      const res = await apiRequest(baseUrl, '/api/v1/posts', {
        method: 'POST',
        token: author.token,
        body: { text: `Atlas pagination test post number ${i} about javascript backend` },
      });
      assert.equal(res.status, 201);
      createdPosts.push(res.json.data.post);
      // Slight delay so createdAt timestamps vary deterministically
      await new Promise((r) => setTimeout(r, 10));
    }

    // Give likes so popular order differs from newest
    await apiRequest(baseUrl, `/api/v1/posts/${createdPosts[1].id}/like`, { method: 'POST', token: alice.token });
    await apiRequest(baseUrl, `/api/v1/posts/${createdPosts[1].id}/like`, { method: 'POST', token: bob.token });
    await apiRequest(baseUrl, `/api/v1/posts/${createdPosts[1].id}/like`, { method: 'POST', token: charlie.token });
    await apiRequest(baseUrl, `/api/v1/posts/${createdPosts[4].id}/like`, { method: 'POST', token: alice.token });
    await apiRequest(baseUrl, `/api/v1/posts/${createdPosts[4].id}/like`, { method: 'POST', token: charlie.token });

    // Walk full newest feed with page size 3
    const seenNewest = [];
    let cursor = null;
    do {
      const qs = new URLSearchParams({ sort: 'newest', limit: '3' });
      if (cursor) qs.set('cursor', cursor);
      const page = await apiRequest(baseUrl, `/api/v1/posts?${qs}`);
      assert.equal(page.status, 200);
      seenNewest.push(...page.json.data.posts.map((p) => p.id));
      cursor = page.json.data.pagination.hasMore ? page.json.data.pagination.nextCursor : null;
    } while (cursor);

    const totalPosts = await Post.countDocuments();
    assert.equal(seenNewest.length, totalPosts);
    assert.equal(new Set(seenNewest).size, totalPosts);

    // Popular sort
    const popular = await apiRequest(baseUrl, '/api/v1/posts?sort=popular&limit=3');
    assert.equal(popular.status, 200);
    assert.equal(popular.json.data.posts[0].id, createdPosts[1].id);
    assert.equal(popular.json.data.posts[0].likeCount, 3);
    assert.ok(popular.json.data.posts[0].likeCount >= popular.json.data.posts[1].likeCount);

    // Oldest sort
    const oldest = await apiRequest(baseUrl, '/api/v1/posts?sort=oldest&limit=3');
    assert.equal(oldest.status, 200);
    assert.ok(new Date(oldest.json.data.posts[0].createdAt) <= new Date(oldest.json.data.posts[1].createdAt));

    // Full-text search + relevance cursor pagination
    const seenSearch = [];
    let sCursor = null;
    do {
      const qs = new URLSearchParams({ q: 'javascript', sort: 'relevance', limit: '3' });
      if (sCursor) qs.set('cursor', sCursor);
      const page = await apiRequest(baseUrl, `/api/v1/posts?${qs}`);
      assert.equal(page.status, 200);
      seenSearch.push(...page.json.data.posts.map((p) => p.id));
      sCursor = page.json.data.pagination.hasMore ? page.json.data.pagination.nextCursor : null;
    } while (sCursor);
    assert.equal(seenSearch.length, 7);
    assert.equal(new Set(seenSearch).size, 7);

    // Author profile posts & search users
    const bobProfile = await apiRequest(baseUrl, '/api/v1/users/bob_renamed');
    assert.equal(bobProfile.status, 200);
    assert.equal(bobProfile.json.data.user.email, undefined);
    assert.equal(bobProfile.json.data.user.postCount, 3);

    const bobPosts = await apiRequest(baseUrl, '/api/v1/users/bob_renamed/posts?sort=popular&limit=5');
    assert.equal(bobPosts.status, 200);
    assert.equal(bobPosts.json.data.posts.length, 3);

    const userSearch = await apiRequest(baseUrl, '/api/v1/users?q=bob_renamed');
    assert.equal(userSearch.status, 200);
    assert.equal(userSearch.json.data.users.length, 1);

    // Invalid cursor / sort errors
    const badCursor = await apiRequest(baseUrl, '/api/v1/posts?cursor=not-valid-base64');
    assert.equal(badCursor.status, 400);
    assert.equal(badCursor.json.error.code, 'INVALID_CURSOR');

    const badRelevance = await apiRequest(baseUrl, '/api/v1/posts?sort=relevance');
    assert.equal(badRelevance.status, 400);
    assert.equal(badRelevance.json.error.code, 'INVALID_SORT');

    const mismatchCursor = await apiRequest(
      baseUrl,
      `/api/v1/posts?sort=oldest&cursor=${popular.json.data.pagination.nextCursor}`
    );
    assert.equal(mismatchCursor.status, 400);
    assert.equal(mismatchCursor.json.error.code, 'CURSOR_SORT_MISMATCH');
  });

  it('supports password change (with session revocation) and full account deletion cleanup', async () => {
    // Charlie creates a post
    const charliePost = await apiRequest(baseUrl, '/api/v1/posts', {
      method: 'POST',
      token: charlie.token,
      body: { text: 'Charlie temporary post to verify cascade delete' },
    });
    assert.equal(charliePost.status, 201);
    const charliePostId = charliePost.json.data.post.id;

    // Password change with wrong current password fails
    const badPw = await apiRequest(baseUrl, '/api/v1/users/me/password', {
      method: 'PATCH',
      token: charlie.token,
      body: { currentPassword: 'WrongPassword1', newPassword: 'NewPassword456' },
    });
    assert.equal(badPw.status, 401);

    // Valid password change revokes old token and returns fresh token
    const oldCharlieToken = charlie.token;
    const goodPw = await apiRequest(baseUrl, '/api/v1/users/me/password', {
      method: 'PATCH',
      token: charlie.token,
      body: { currentPassword: 'Password123', newPassword: 'NewPassword456' },
    });
    assert.equal(goodPw.status, 200);
    charlie.token = goodPw.json.data.accessToken;

    assert.equal((await apiRequest(baseUrl, '/api/v1/auth/me', { token: oldCharlieToken })).status, 401);
    assert.equal((await apiRequest(baseUrl, '/api/v1/auth/me', { token: charlie.token })).status, 200);

    // Delete account with wrong password fails
    const badDel = await apiRequest(baseUrl, '/api/v1/users/me', {
      method: 'DELETE',
      token: charlie.token,
      body: { password: 'WrongPassword1' },
    });
    assert.equal(badDel.status, 401);

    // Delete Charlie's account with correct password
    const goodDel = await apiRequest(baseUrl, '/api/v1/users/me', {
      method: 'DELETE',
      token: charlie.token,
      body: { password: 'NewPassword456' },
    });
    assert.equal(goodDel.status, 200);

    // Charlie's post is gone, and Charlie's likes & multiple comments are atomically stripped with exact counts
    assert.equal((await apiRequest(baseUrl, `/api/v1/posts/${charliePostId}`)).status, 404);
    const remainingPosts = await Post.find().lean();
    for (const post of remainingPosts) {
      assert.equal(post.likes.some((l) => l.userId.toString() === charlie.id), false);
      assert.equal(post.likeCount, post.likes.length);
      assert.equal(post.comments.some((c) => c.userId.toString() === charlie.id), false);
      assert.equal(post.commentCount, post.comments.length);
    }

    // Confirm still strictly two collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    assert.deepEqual(collections.map((c) => c.name).sort(), ['posts', 'users']);
  });

  it('enforces auth rate limiting with 429 responses', async () => {
    const strictEnv = loadEnv({
      NODE_ENV: 'test',
      PORT: '0',
      MONGODB_URI: env.mongodbUri,
      MONGODB_DB_NAME: 'vibepost_test',
      JWT_SECRET: env.jwt.accessSecret,
      BCRYPT_SALT_ROUNDS: '4',
      AUTH_RATE_LIMIT_MAX: '2',
      RATE_LIMIT_WINDOW_MS: '60000',
    });

    const strictApp = createApp(strictEnv);
    const strictServer = await new Promise((resolve) => {
      const s = strictApp.listen(0, '127.0.0.1', () => resolve(s));
    });
    const strictUrl = `http://127.0.0.1:${strictServer.address().port}`;

    try {
      const r1 = await apiRequest(strictUrl, '/api/v1/auth/login', {
        method: 'POST',
        body: { email: 'nobody@example.com', password: 'Password123' },
      });
      const r2 = await apiRequest(strictUrl, '/api/v1/auth/login', {
        method: 'POST',
        body: { email: 'nobody@example.com', password: 'Password123' },
      });
      const r3 = await apiRequest(strictUrl, '/api/v1/auth/login', {
        method: 'POST',
        body: { email: 'nobody@example.com', password: 'Password123' },
      });
      assert.equal(r1.status, 401);
      assert.equal(r2.status, 401);
      assert.equal(r3.status, 429);
      assert.equal(r3.json.error.code, 'AUTH_RATE_LIMIT_EXCEEDED');
    } finally {
      await new Promise((resolve) => strictServer.close(resolve));
    }
  });
});

