import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const parseInteger = (value, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`Invalid integer value for environment variable: ${value}`);
  }
  return parsed;
};

const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  return fallback;
};

const parseOrigins = (value) => {
  if (!value || !value.trim()) {
    return ['http://localhost:5173', 'http://localhost:3000'];
  }
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const parseTrustProxy = (value) => {
  if (value === undefined || value === null || value === '') return 0;
  if (value === 'true') return true;
  if (value === 'false') return false;
  const num = Number.parseInt(value, 10);
  return Number.isNaN(num) ? value : num;
};

export function loadEnv(overrides = {}) {
  const source = { ...process.env, ...overrides };
  const nodeEnv = source.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';

  const mongodbUri = source.MONGODB_URI?.trim() || '';
  const jwtSecret = source.JWT_SECRET?.trim() || '';

  const errors = [];
  if (!mongodbUri) {
    errors.push('MONGODB_URI is required.');
  }
  if (!jwtSecret) {
    errors.push('JWT_SECRET is required.');
  } else if (isProduction && jwtSecret.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters in production.');
  }

  const cloudinaryCloudName = source.CLOUDINARY_CLOUD_NAME?.trim() || '';
  const cloudinaryApiKey = source.CLOUDINARY_API_KEY?.trim() || '';
  const cloudinaryApiSecret = source.CLOUDINARY_API_SECRET?.trim() || '';
  const hasCloudinary = Boolean(
    cloudinaryCloudName && cloudinaryApiKey && cloudinaryApiSecret
  );

  if (isProduction && !hasCloudinary) {
    errors.push(
      'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are required in production.'
    );
  }

  if (errors.length > 0) {
    throw new Error(`Environment configuration error:\n- ${errors.join('\n- ')}`);
  }

  const jwtRefreshSecret =
    source.JWT_REFRESH_SECRET?.trim() ||
    crypto
      .createHmac('sha256', jwtSecret)
      .update('vibepost:refresh-token-key')
      .digest('hex');

  const sameSiteRaw = (source.COOKIE_SAME_SITE || 'lax').toLowerCase();
  const cookieSameSite = ['lax', 'strict', 'none'].includes(sameSiteRaw)
    ? sameSiteRaw
    : 'lax';
  const cookieSecure = parseBoolean(
    source.COOKIE_SECURE,
    isProduction || cookieSameSite === 'none'
  );

  return Object.freeze({
    nodeEnv,
    isProduction,
    isTest: nodeEnv === 'test',
    port: parseInteger(source.PORT, 5000),
    trustProxy: parseTrustProxy(source.TRUST_PROXY),
    mongodbUri,
    mongodbDbName: source.MONGODB_DB_NAME?.trim() || undefined,
    jwt: Object.freeze({
      accessSecret: jwtSecret,
      refreshSecret: jwtRefreshSecret,
      accessExpiresIn: source.JWT_ACCESS_EXPIRES_IN?.trim() || '15m',
      refreshExpiresIn: source.JWT_REFRESH_EXPIRES_IN?.trim() || '7d',
      issuer: source.JWT_ISSUER?.trim() || 'vibepost-api',
      audience: source.JWT_AUDIENCE?.trim() || 'vibepost-client',
    }),
    bcryptSaltRounds: Math.min(Math.max(parseInteger(source.BCRYPT_SALT_ROUNDS, 12), 4), 15),
    cookie: Object.freeze({
      domain: source.COOKIE_DOMAIN?.trim() || undefined,
      sameSite: cookieSameSite,
      secure: cookieSecure,
      accessName: 'vp_access_token',
      refreshName: 'vp_refresh_token',
    }),
    cloudinary: Object.freeze({
      configured: hasCloudinary,
      cloudName: cloudinaryCloudName,
      apiKey: cloudinaryApiKey,
      apiSecret: cloudinaryApiSecret,
      folder: source.CLOUDINARY_FOLDER?.trim() || 'vibepost',
      folderMode:
        source.CLOUDINARY_FOLDER_MODE?.trim().toLowerCase() === 'fixed'
          ? 'fixed'
          : 'dynamic',
    }),
    uploads: Object.freeze({
      maxImageSizeMb: parseInteger(source.MAX_IMAGE_SIZE_MB, 5),
      maxImageSizeBytes: parseInteger(source.MAX_IMAGE_SIZE_MB, 5) * 1024 * 1024,
      maxImagesPerPost: Math.min(Math.max(parseInteger(source.MAX_IMAGES_PER_POST, 4), 1), 10),
    }),
    corsOrigins: parseOrigins(source.CORS_ORIGINS),
    rateLimit: Object.freeze({
      windowMs: parseInteger(source.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
      max: parseInteger(source.RATE_LIMIT_MAX, 200),
      authMax: parseInteger(source.AUTH_RATE_LIMIT_MAX, 20),
      writeMax: parseInteger(source.WRITE_RATE_LIMIT_MAX, 60),
    }),
  });
}

let cachedEnv = null;

export function getEnv() {
  if (!cachedEnv) {
    cachedEnv = loadEnv();
  }
  return cachedEnv;
}

export function setEnvForInstance(envConfig) {
  cachedEnv = envConfig;
  return cachedEnv;
}

