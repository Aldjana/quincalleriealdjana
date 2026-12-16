import { Router } from 'express';
import mongoose from 'mongoose';
import Product, { type ProductDocument } from '../models/Product.js';
import { isUsingFileStore } from '../db/connection.js';
import { fileStore, type StoredProduct } from '../store/fileStore.js';
import { requireAdmin } from '../auth/adminAuth.js';

const router = Router();

// Les produits désactivés (active: false) sont masqués de la boutique.
// Les anciens produits sans le champ `active` restent visibles.
const isActive = (product: { active?: boolean } | null | undefined) => !!product && product.active !== false;

async function listProducts() {
  return isUsingFileStore() ? fileStore.getAll() : Product.find().sort({ createdAt: -1 }).lean();
}

router.get('/', async (_req, res) => {
  try {
    res.json((await listProducts()).filter(isActive));
  } catch (error) {
    console.error('Erreur GET /api/products', error);
    res.status(500).json({ error: 'Impossible de récupérer les produits.' });
  }
});

// Catalogue complet pour l'admin, produits désactivés compris
router.get('/admin/all', requireAdmin, async (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store').json(await listProducts());
  } catch (error) {
    console.error('Erreur GET /api/products/admin/all', error);
    res.status(500).json({ error: 'Impossible de récupérer les produits.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    if (!isUsingFileStore() && !mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Produit introuvable.' });
    }
    const product = isUsingFileStore()
      ? await fileStore.getById(req.params.id)
      : await Product.findById(req.params.id).lean();
    if (!isActive(product)) {
      return res.status(404).json({ error: 'Produit introuvable.' });
    }
    res.json(product);
  } catch (error) {
    console.error('Erreur GET /api/products/:id', error);
    res.status(500).json({ error: 'Impossible de récupérer le produit.' });
  }
});

function isImageUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048) return false;
  if (value.startsWith('/images/')) return true;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function buildProductPayload(body: unknown, partial = false): Record<string, unknown> | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const input = body as Record<string, unknown>;
  const output: Record<string, unknown> = {};
  const has = (key: string) => Object.prototype.hasOwnProperty.call(input, key);
  const text = (key: string, max: number, required = false) => {
    if (!has(key)) return !partial && required ? null : undefined;
    if (typeof input[key] !== 'string') return null;
    const value = input[key].trim();
    return value.length > 0 && value.length <= max ? value : null;
  };
  const number = (key: string, min: number, max: number, integer = false) => {
    if (!has(key)) return undefined;
    const value = input[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) return null;
    return value;
  };

  for (const key of ['name', 'category'] as const) {
    const value = text(key, key === 'name' ? 150 : 100, true);
    if (value === null) return null;
    if (value !== undefined) output[key] = value;
  }
  for (const [key, min, max, integer] of [
    ['price', 0, 1_000_000_000, false],
    ['oldPrice', 0, 1_000_000_000, false],
    ['stock', 0, 1_000_000, true],
    ['rating', 0, 5, false],
  ] as const) {
    const value = number(key, min, max, integer);
    if (value === null || (!partial && key === 'price' && value === undefined)) return null;
    if (value !== undefined) output[key] = value;
  }
  for (const key of ['featured', 'active'] as const) {
    if (!has(key)) continue;
    if (typeof input[key] !== 'boolean') return null;
    output[key] = input[key];
  }
  if (has('description')) {
    if (typeof input.description !== 'string' || input.description.length > 5000) return null;
    output.description = input.description.trim();
  } else if (!partial) output.description = '';

  if (has('image') || has('images') || !partial) {
    const source = Array.isArray(input.images) && input.images.length > 0
      ? input.images
      : has('image') ? [input.image] : [];
    if (!Array.isArray(source) || source.length > 10 || source.some((url) => !isImageUrl(url))) return null;
    const images = source as string[];
    if (images.length > 0) {
      output.image = images[0];
      output.images = images;
    } else if (!partial) {
      return null;
    }
  }
  return output;
}

router.post('/', requireAdmin, async (req, res) => {
  try {
    const payload = buildProductPayload(req.body);
    if (!payload) return res.status(400).json({ error: 'Données produit invalides.' });
    if (typeof payload.oldPrice === 'number' && typeof payload.price === 'number' && payload.oldPrice <= payload.price) {
      payload.oldPrice = 0;
    }

    if (isUsingFileStore()) {
      const saved = await fileStore.create(payload as unknown as Omit<StoredProduct, '_id' | 'createdAt' | 'updatedAt'>);
      return res.status(201).json(saved);
    }

    const newProduct = new Product(payload as unknown as Partial<ProductDocument>);
    const savedProduct = await newProduct.save();
    res.status(201).json(savedProduct);
  } catch (error) {
    console.error('Erreur POST /api/products', error);
    res.status(500).json({ error: 'Impossible de créer le produit.' });
  }
});

router.put('/:id', requireAdmin, async (req, res) => {
  try {
    if (!isUsingFileStore() && !mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Produit introuvable.' });
    }
    const payload = buildProductPayload(req.body, true);
    if (!payload || Object.keys(payload).length === 0) {
      return res.status(400).json({ error: 'Données produit invalides.' });
    }
    if (typeof payload.oldPrice === 'number' && typeof payload.price === 'number' && payload.oldPrice <= payload.price) {
      payload.oldPrice = 0;
    }
    if (isUsingFileStore()) {
      const updated = await fileStore.update(
        req.params.id,
        payload as unknown as Partial<Omit<StoredProduct, '_id' | 'createdAt'>>
      );
      if (!updated) return res.status(404).json({ error: 'Produit introuvable.' });
      return res.json(updated);
    }

    const updatedProduct = await Product.findByIdAndUpdate(req.params.id, payload as unknown as Partial<ProductDocument>, {
      new: true,
      runValidators: true,
    });

    if (!updatedProduct) {
      return res.status(404).json({ error: 'Produit introuvable.' });
    }
    res.json(updatedProduct);
  } catch (error) {
    console.error('Erreur PUT /api/products/:id', error);
    res.status(500).json({ error: 'Impossible de mettre à jour le produit.' });
  }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    if (!isUsingFileStore() && !mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Produit introuvable.' });
    }
    if (isUsingFileStore()) {
      const deleted = await fileStore.delete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Produit introuvable.' });
      return res.json({ message: 'Produit supprimé.' });
    }

    const deletedProduct = await Product.findByIdAndDelete(req.params.id);
    if (!deletedProduct) {
      return res.status(404).json({ error: 'Produit introuvable.' });
    }
    res.json({ message: 'Produit supprimé.' });
  } catch (error) {
    console.error('Erreur DELETE /api/products/:id', error);
    res.status(500).json({ error: 'Impossible de supprimer le produit.' });
  }
});

export default router;
