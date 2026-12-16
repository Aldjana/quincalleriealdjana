import express from 'express';
import { createAdminToken, getAdminCredentials, readToken, safeEqual, verifyAdminToken, SESSION_COOKIE, isAllowedOrigin } from '../auth/adminAuth.js';

const router = express.Router();

// Limitation simple des tentatives de connexion : 10 essais / 15 min par adresse IP
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attempts = new Map<string, { count: number; reset: number }>();

function rejectUntrustedOrigin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const origin = req.get('Origin');
  if (origin && !isAllowedOrigin(origin)) {
    return res.status(403).json({ success: false, message: 'Origine non autorisée' });
  }
  next();
}

router.post('/login', rejectUntrustedOrigin, (req, res) => {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const entry = attempts.get(ip);
  // Nettoyage périodique pour que les IPs expirées ne restent pas en mémoire.
  if (attempts.size > 1000) {
    for (const [key, value] of attempts) {
      if (value.reset <= now) attempts.delete(key);
    }
    while (attempts.size > 5000) {
      const oldestKey = attempts.keys().next().value;
      if (oldestKey === undefined) break;
      attempts.delete(oldestKey);
    }
  }
  if (entry && entry.reset > now && entry.count >= MAX_ATTEMPTS) {
    return res.status(429).json({ success: false, message: 'Trop de tentatives. Réessayez dans quelques minutes.' });
  }

  const creds = getAdminCredentials();
  if (!creds) {
    // Plus aucun identifiant par défaut dans le code : ils doivent être définis sur le serveur
    console.error('ADMIN_EMAIL / ADMIN_PASSWORD ne sont pas définis : connexion admin désactivée.');
    return res.status(503).json({ success: false, message: "L'accès administrateur n'est pas configuré sur le serveur." });
  }

  const { email, password } = req.body ?? {};
  const ok =
    typeof email === 'string' &&
    typeof password === 'string' &&
    safeEqual(email.trim().toLowerCase(), creds.email.trim().toLowerCase()) &&
    safeEqual(password, creds.password);

  if (ok) {
    attempts.delete(ip);
    const token = createAdminToken();
    if (!token) return res.status(503).json({ success: false, message: 'Session admin indisponible.' });
    const secure = req.secure;
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure,
      sameSite: secure ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
    return res.json({ success: true });
  }

  const current = entry && entry.reset > now ? entry : { count: 0, reset: now + WINDOW_MS };
  current.count += 1;
  attempts.set(ip, current);
  res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
});

// Permet au dashboard de vérifier qu'une session est toujours valide
router.get('/verify', (req, res) => {
  res.set('Cache-Control', 'no-store').json({ valid: verifyAdminToken(readToken(req)) });
});

router.post('/logout', rejectUntrustedOrigin, (req, res) => {
  const secure = req.secure;
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    path: '/',
  });
  res.set('Cache-Control', 'no-store').json({ success: true });
});

export default router;
