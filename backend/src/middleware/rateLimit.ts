import type { NextFunction, Request, Response } from 'express';

function clientKey(req: Request): string {
  // req.ip utilise trust proxy configuré par l'application. Ne pas faire confiance
  // directement à un en-tête client comme CF-Connecting-IP (facile à falsifier).
  return req.ip ?? 'unknown';
}

interface Bucket {
  count: number;
  resetAt: number;
}

// Limiteur en mémoire, suffisant pour une seule instance (Render free).
export function rateLimit({ windowMs, max }: { windowMs: number; max: number }) {
  const buckets = new Map<string, Bucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = clientKey(req);
    let bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      if (bucket) buckets.delete(key);
      // Garde une borne mémoire stricte sans parcourir toute la table à chaque requête.
      while (buckets.size >= 5000) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey === undefined) break;
        buckets.delete(oldestKey);
      }
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;

    if (bucket.count > max) {
      res.setHeader('Retry-After', Math.ceil((bucket.resetAt - now) / 1000));
      return res.status(429).json({
        success: false,
        message: 'Trop de tentatives. Réessayez dans quelques minutes.',
      });
    }
    next();
  };
}
