import { Router } from 'express';
import Product from '../models/Product.js';
import { isUsingFileStore } from '../db/connection.js';
import { fileStore } from '../store/fileStore.js';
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

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1581093616143-1b29f99148d6?auto=format&fit=crop&w=800&q=85';

function normalizeProductImages(body: { image?: string; images?: string[] }) {
  const images = (body.images?.length ? body.images : body.image ? [body.image] : [])
    .map((url) => url?.trim())
    .filter(Boolean) as string[];

  const resolved = images.length > 0 ? images : [DEFAULT_IMAGE];
  return { image: resolved[0], images: resolved };
}

router.post('/', requireAdmin, async (req, res) => {
  try {
    const { name, category, price, oldPrice, stock, rating, description, featured, active } = req.body;
    if (!name?.trim() || !category?.trim() || price == null || Number.isNaN(price)) {
      return res.status(400).json({ error: 'name, category et price sont obligatoires.' });
    }

    const { image, images } = normalizeProductImages(req.body);

    const payload = {
      name,
      category,
      price,
      // Ancien prix barré : seulement s'il est supérieur au prix actuel
      oldPrice: Number(oldPrice) > Number(price) ? Number(oldPrice) : 0,
      stock: stock ?? 0,
      rating: rating ?? 4.5,
      image,
      images,
      description: description || '',
      featured: featured ?? false,
      active: active !== false,
    };

    if (isUsingFileStore()) {
      const saved = await fileStore.create(payload);
      return res.status(201).json(saved);
    }

    const newProduct = new Product(payload);
    const savedProduct = await newProduct.save();
    res.status(201).json(savedProduct);
  } catch (error) {
    console.error('Erreur POST /api/products', error);
    res.status(500).json({ error: 'Impossible de créer le produit.' });
  }
});

router.put('/:id', requireAdmin, async (req, res) => {
  try {
    if (isUsingFileStore()) {
      const updated = await fileStore.update(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: 'Produit introuvable.' });
      return res.json(updated);
    }

    const updatedProduct = await Product.findByIdAndUpdate(req.params.id, req.body, {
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
