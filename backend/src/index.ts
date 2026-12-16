import express from 'express';
import multer from 'multer';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import productsRouter from './routes/products.js';
import authRouter from './routes/auth.js';
import uploadRouter from './routes/upload.js';
import ordersRouter from './routes/orders.js';
import messagesRouter from './routes/messages.js';
import { connectDatabase, getStorageMode } from './db/connection.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ?? 4000;
const MONGO_URI =
  process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/ma-boutique';

// En production, définir CORS_ORIGINS avec les origines exactes du frontend.
const allowedOrigins = (process.env.CORS_ORIGINS ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(
  cors(
    allowedOrigins.length
      ? {
          origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
          credentials: true,
        }
      : {
          origin: (origin, cb) =>
            cb(null, !origin || ['http://localhost:5173', 'http://localhost:4173'].includes(origin)),
          credentials: true,
        }
  )
);
// Les images passent par /api/upload (multer) : le JSON n'a besoin que de quelques Ko
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

// Servir les fichiers statiques (images)
app.use('/images', express.static(path.join(__dirname, '../public/images')));

app.use('/api/products', productsRouter);
app.use('/api/auth', authRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/messages', messagesRouter);

// Réponses API uniformes pour les erreurs de parsing et les limites Multer.
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof multer.MulterError) {
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    return res.status(status).json({ error: status === 413 ? 'Image trop volumineuse (5 Mo maximum).' : 'Fichier envoyé invalide.' });
  }
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ error: 'Corps de requête JSON invalide.' });
  }
  if (typeof error === 'object' && error !== null && 'status' in error &&
      typeof error.status === 'number' && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: 'Requête invalide ou trop volumineuse.' });
  }
  if (error instanceof Error && error.message === 'Seuls les fichiers image sont autorisés') {
    return res.status(400).json({ error: error.message });
  }
  console.error('Erreur API inattendue', error);
  return res.status(500).json({ error: 'Erreur interne du serveur.' });
});

app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'Backend Ma Boutique fonctionne',
    storage: getStorageMode(),
  });
});

connectDatabase(MONGO_URI).then(() => {
  app.listen(PORT, () => {
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
    console.log(`Stockage : ${getStorageMode() === 'mongodb' ? 'MongoDB' : 'fichier local'}`);
  });
});
