import crypto from 'node:crypto';
import { getDb } from '../config/db.js';

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12;

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET?.trim();
  if (process.env.NODE_ENV === 'production') {
    if (!secret || secret.length < 32) {
      throw new Error('AUTH_SECRET must contain at least 32 characters in production.');
    }
    return secret;
  }
  return secret || 'rewild-dev-secret-change-in-prod';
}

export function validateAuthConfig() {
  getAuthSecret();
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createAuthToken(user) {
  const payload = {
    sub: String(user.id),
    email: user.email,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function requireAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const payload = verifyAuthToken(token);
    if (!payload || payload.role !== 'admin' || !payload.email) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const db = getDb();
    const admin = db
      .prepare('SELECT id, name, email, role FROM admin_users WHERE email = ?')
      .get(String(payload.email).toLowerCase());

    if (!admin) {
      return res.status(401).json({ error: 'Invalid administrator session.' });
    }

    req.admin = {
      id: String(admin.id),
      name: admin.name,
      email: admin.email,
      role: admin.role,
    };
    return next();
  } catch (error) {
    return next(error);
  }
}
