import express from 'express';
import { createAdminToken, getAdminCredentials, readToken, safeEqual, verifyAdminToken } from '../auth/adminAuth.js';

const router = express.Router();

// Limitation simple des tentatives de connexion : 10 essais / 15 min par adresse IP
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attempts = new Map<string, { count: number; reset: number }>();

router.post('/login', (req, res) => {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const entry = attempts.get(ip);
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
    return res.json({ success: true, token: createAdminToken() });
  }

  const current = entry && entry.reset > now ? entry : { count: 0, reset: now + WINDOW_MS };
  current.count += 1;
  attempts.set(ip, current);
  res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
});

// Permet au dashboard de vérifier qu'une session est toujours valide
router.get('/verify', (req, res) => {
  res.json({ valid: verifyAdminToken(readToken(req)) });
});

export default router;
