export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

/** En-tête d'authentification admin (jeton reçu à la connexion). */
export const authHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('adminToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/** Session admin expirée ou invalide : on prévient l'application pour revenir à l'écran de connexion. */
export const ADMIN_UNAUTHORIZED_EVENT = 'admin:unauthorized';
const checkAuth = (response: Response) => {
  if (response.status === 401) {
    window.dispatchEvent(new Event(ADMIN_UNAUTHORIZED_EVENT));
    throw new Error('Votre session a expiré. Veuillez vous reconnecter.');
  }
};

/** Produit supprimé ou désactivé par l'admin (réponse 404). */
export class ProductNotFoundError extends Error {
  constructor() {
    super('Produit introuvable');
    this.name = 'ProductNotFoundError';
  }
}

export interface Product {
  _id?: string;
  id?: number;
  name: string;
  price: number;
  image: string;
  images?: string[];
  category: string;
  description?: string;
  rating: number;
  stock?: number;
  featured?: boolean;
  /** false = produit désactivé, masqué de la boutique ; absent = actif */
  active?: boolean;
}

export const productsAPI = {
  getAll: async (): Promise<Product[]> => {
    const response = await fetch(`${API_BASE_URL}/api/products`);
    if (!response.ok) throw new Error('Erreur lors de la récupération des produits');
    return response.json();
  },

  /** Catalogue complet pour l'admin, produits désactivés compris. */
  getAllAdmin: async (): Promise<Product[]> => {
    const response = await fetch(`${API_BASE_URL}/api/products/admin/all`, {
      headers: authHeaders(),
      cache: 'no-store',
    });
    checkAuth(response);
    // Ancien serveur sans cette route : on se rabat sur la liste publique
    if (response.status === 404) return productsAPI.getAll();
    if (!response.ok) throw new Error('Erreur lors de la récupération des produits');
    return response.json();
  },

  getById: async (id: string): Promise<Product> => {
    const response = await fetch(`${API_BASE_URL}/api/products/${encodeURIComponent(id)}`);
    if (response.status === 404) throw new ProductNotFoundError();
    if (!response.ok) throw new Error('Produit introuvable');
    return response.json();
  },

  create: async (product: Omit<Product, '_id' | 'id'>): Promise<Product> => {
    const response = await fetch(`${API_BASE_URL}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(product),
    });
    checkAuth(response);
    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.error || errorData?.message || 'Erreur lors de la création du produit');
    }
    return response.json();
  },

  update: async (id: string, product: Partial<Product>): Promise<Product> => {
    const response = await fetch(`${API_BASE_URL}/api/products/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(product),
    });
    checkAuth(response);
    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.error || errorData?.message || 'Erreur lors de la mise à jour du produit');
    }
    return response.json();
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/api/products/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    checkAuth(response);
    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.error || errorData?.message || 'Erreur lors de la suppression du produit');
    }
  },
};
