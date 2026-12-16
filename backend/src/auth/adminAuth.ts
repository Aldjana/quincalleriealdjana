import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';

/**
 * Authentification admin.
 * - Les identifiants viennent UNIQUEMENT des variables d'environnement ADMIN_EMAIL / ADMIN_PASSWORD.
 * - Le jeton signé (HMAC-SHA256) est transporté dans un cookie HttpOnly et expire après 7 jours.
 */

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

export function getAdminCredentials() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return null;
  return { email, password };
}

function getSecret(): string | null {
  // ADMIN_TOKEN_SECRET, ou JWT_SECRET (nom utilisé par l'ancienne configuration Render)
  const configured = process.env.ADMIN_TOKEN_SECRET || process.env.JWT_SECRET;
  return configured && configured.length >= 32 ? configured : null;
}

const b64url = (buf: Buffer | string) => Buffer.from(buf).toString('base64url');

function sign(payload: string, secret: string) {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

/** Comparaison en temps constant (évite de deviner une valeur caractère par caractère). */
export function safeEqual(a: string, b: string) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function createAdminToken(): string | null {
  const secret = getSecret();
  if (!secret) return null;
  const payload = b64url(JSON.stringify({ role: 'admin', exp: Date.now() + TOKEN_TTL_MS }));
  return `${payload}.${sign(payload, secret)}`;
}

export function verifyAdminToken(token: string | undefined | null): boolean {
  const secret = getSecret();
  if (!secret || !token) return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  if (!safeEqual(signature, sign(payload, secret))) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.role === 'admin' && typeof data.exp === 'number' && data.exp > Date.now();
  } catch {
    return false;
  }
}

const SESSION_COOKIE = 'admin_session';

function readToken(req: Request) {
  const cookieHeader = req.headers.cookie ?? '';
  const cookie = cookieHeader.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return cookie ? cookie.slice(SESSION_COOKIE.length + 1) : null;
}

function isAllowedOrigin(origin: string): boolean {
  const configured = (process.env.CORS_ORIGINS ?? '')
    .split(',').map((value) => value.trim()).filter(Boolean);
  const allowed = configured.length
    ? configured
    : ['http://localhost:5173', 'http://localhost:4173'];
  return allowed.includes(origin);
}

/** Middleware : bloque la requête si le jeton admin est absent, invalide ou expiré. */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const origin = req.get('Origin');
  if (origin && !isAllowedOrigin(origin)) {
    return res.status(403).json({ success: false, message: 'Origine non autorisée' });
  }
  if (verifyAdminToken(readToken(req))) return next();
  res.status(401).json({ success: false, message: 'Authentification requise' });
}

export { readToken, SESSION_COOKIE, isAllowedOrigin };
