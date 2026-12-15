import express from 'express';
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

// CORS : liste des sites autorisés via CORS_ORIGINS (séparés par des virgules).
// Sans configuration, on garde le comportement d'origine (tous les sites) : les routes
// d'écriture sont de toute façon protégées par le jeton admin.
const allowedOrigins = (process.env.CORS_ORIGINS ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(
  cors(
    allowedOrigins.length
      ? {
          origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
        }
      : undefined
  )
);
// Les images passent par /api/upload (multer) : le JSON n'a besoin que de quelques Ko
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.set('trust proxy', 1);

// Servir les fichiers statiques (images)
app.use('/images', express.static(path.join(__dirname, '../public/images')));

app.use('/api/products', productsRouter);
app.use('/api/auth', authRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/messages', messagesRouter);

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
