# Quincaillerie Aldjana

Boutique en ligne de quincaillerie : catalogue, panier, commandes, messages de contact et espace d'administration.

| Partie | Dossier | Technologies | Hébergement |
|---|---|---|---|
| Frontend | `/` (`src/`) | React 18, Vite 6, TypeScript, Tailwind CSS 4, React Router 7 | Cloudflare Workers (ou Vercel) |
| Backend | `backend/` | Node.js, Express, Mongoose (MongoDB Atlas), Cloudinary | Render |

## Architecture

```
src/
├── main.jsx                 # Point d'entrée : boutique + /admin chargé à la demande
├── app/
│   ├── App.tsx              # Boutique : layout + routes (pages chargées à la demande)
│   ├── AdminApp.tsx         # Session admin (jeton vérifié auprès du serveur)
│   ├── admin/               # Onglets Commandes et Messages de l'admin
│   ├── components/          # Header, Footer, sections de l'accueil, ui/ (ProductCard, OrderModal…)
│   ├── context/             # Panier (sauvegardé dans le navigateur)
│   ├── hooks/               # usePageTitle (titres et SEO)
│   └── pages/               # Produits, fiche produit, panier, contact, confidentialité, admin…
├── config/
│   ├── api.ts               # Client HTTP (produits, commandes, messages)
│   ├── emailjs.ts           # Identifiants EmailJS
│   ├── shopMessages.ts      # Envoi des messages (contact, newsletter)
│   └── metaPixel.ts         # Meta Pixel
├── services/orders.ts       # Commande : enregistrement serveur + email EmailJS + Purchase
└── utils/categories.ts      # Catégories réelles à partir des produits

backend/src/
├── index.ts                 # Serveur Express
├── auth/adminAuth.ts        # Jetons admin signés (HMAC) + requireAdmin
├── middleware/              # rateLimit (anti-spam), requireDatabase
├── routes/                  # products, orders, messages, auth, upload
├── models/                  # Product, Order, Message (Mongoose)
└── store/fileStore.ts       # Stockage de secours des produits si MongoDB est indisponible
```

### API

| Méthode | Route | Accès |
|---|---|---|
| GET | `/api/products`, `/api/products/:id` | Public (produits actifs uniquement) |
| GET | `/api/products/admin/all` | Admin (produits masqués compris) |
| POST / PUT / DELETE | `/api/products[/:id]` | Admin (cookie de session sécurisé) |
| POST | `/api/upload/single`, `/api/upload/multiple` | Admin |
| POST | `/api/orders` | Public (20 / 15 min) — prix relus en base |
| GET / PATCH / DELETE | `/api/orders[/:id]` | Admin |
| POST | `/api/messages` | Public (5 / 15 min) |
| GET / PATCH / DELETE | `/api/messages[/:id]` | Admin |
| POST | `/api/auth/login` | Public (10 essais / 15 min) |
| GET | `/api/auth/verify` | Admin |

### Parcours d'une commande

1. Le client valide sa commande (panier ou fiche produit) : elle est envoyée à `POST /api/orders`. Le serveur relit les prix en base et attribue un numéro `CMD-AAMMJJ-XXXXXX`.
2. Un email de notification part via EmailJS.
3. L'admin retrouve la commande dans l'onglet **Commandes** et la fait passer de *Nouvelle* à *Confirmée*, *En livraison*, *Livrée* ou *Annulée*.

Si le serveur est injoignable, l'email sert de secours : aucune commande n'est perdue.
Les commandes et messages nécessitent MongoDB (pas de stockage de secours sur fichier).

## Démarrage en local

```bash
# Backend
cd backend
cp .env.example .env   # puis renseignez vos valeurs
npm install
npm run dev            # http://localhost:4000

# Frontend (autre terminal, à la racine)
npm install
npm run dev            # http://localhost:5173 — admin : /admin
```

Vérifications : `npx tsc --noEmit -p .` et `npm run build` (racine), `npx tsc --noEmit` (backend).

## Variables d'environnement

**Frontend (variables de compilation)**

- `VITE_API_URL` : URL du backend Render
- `VITE_META_PIXEL_ID` : identifiant Meta Pixel

**Backend (Render)**

- `MONGO_URI` : chaîne de connexion MongoDB
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` : identifiants de l'espace admin — **obligatoires** (sans eux, la connexion admin est refusée)
- `ADMIN_TOKEN_SECRET` (ou `JWT_SECRET`) : secret aléatoire d'au moins 32 caractères, obligatoire pour signer les sessions admin. Le navigateur conserve la session dans un cookie `HttpOnly`.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` : stockage des images
- `CORS_ORIGINS` : origines du frontend autorisées, séparées par des virgules (à définir en production)

Ne mettez jamais de vraies valeurs dans un fichier versionné : renseignez-les dans les tableaux de bord Cloudflare / Vercel et Render.

## Déploiement

Déployez le frontend et le backend ensemble : le frontend utilise des routes du backend (commandes, messages, liste admin).

1. **Backend (Render)** : `.render.yaml` configure le service (`rootDir: backend`). Pour éviter la mise en veille, voir [KEEP_ALIVE_SETUP.md](KEEP_ALIVE_SETUP.md).
2. **Frontend (Cloudflare Workers)** : projet connecté au dépôt GitHub (branche `main`).
   - Build command : `npm run build` — Deploy command : `npx wrangler deploy`
   - `wrangler.jsonc` publie le dossier `dist` et renvoie `index.html` pour toutes les adresses (navigation React)
   - Variables de compilation (*Settings → Build → Variables and secrets*) : `VITE_API_URL`, `VITE_META_PIXEL_ID`. Après une modification, relancer un déploiement.
   - `public/_headers` gère le cache et les en-têtes de sécurité, `.nvmrc` fixe la version de Node.

   `vercel.json` reste disponible si le site est hébergé sur Vercel.

## Guides complémentaires

- [GUIDE_EMAILJS.md](GUIDE_EMAILJS.md) : réception des commandes par email
- [META_PIXEL_SETUP.md](META_PIXEL_SETUP.md) : suivi publicitaire Meta
- [KEEP_ALIVE_SETUP.md](KEEP_ALIVE_SETUP.md) : éviter la mise en veille du backend Render
