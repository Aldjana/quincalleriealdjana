export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

/** Les sessions admin sont envoyées automatiquement via un cookie HttpOnly. */
export const authHeaders = (): Record<string, string> => ({});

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
  /** Ancien prix affiché barré (promotion) ; 0 ou absent = pas de promotion */
  oldPrice?: number;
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
      credentials: 'include',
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
    const response = await fetch(`${API_BASE_URL}/api/products/${encodeURIComponent(id)}`, { credentials: 'include' });
    if (response.status === 404) throw new ProductNotFoundError();
    if (!response.ok) throw new Error('Produit introuvable');
    return response.json();
  },

  create: async (product: Omit<Product, '_id' | 'id'>): Promise<Product> => {
    const response = await fetch(`${API_BASE_URL}/api/products`, {
      method: 'POST',
      credentials: 'include',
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
      credentials: 'include',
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
      credentials: 'include',
      headers: authHeaders(),
    });
    checkAuth(response);
    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.error || errorData?.message || 'Erreur lors de la suppression du produit');
    }
  },
};

/* ------------------------------------------------------------------ Commandes & messages */

/** Erreur renvoyée par le serveur, avec son code HTTP (400 = données refusées, 503 = base indisponible…). */
export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init: RequestInit & { auth?: boolean } = {}, fallback = 'Erreur réseau'): Promise<T> {
  const { auth, headers, ...rest } = init;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    credentials: 'include',
    headers: {
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(auth ? authHeaders() : {}),
      ...headers,
    },
  });
  if (auth) checkAuth(response);
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(data?.error || data?.message || fallback, response.status);
  }
  return (response.status === 204 ? undefined : await response.json().catch(() => undefined)) as T;
}

export type OrderStatus = 'nouvelle' | 'confirmee' | 'en_livraison' | 'livree' | 'annulee';

export interface OrderItem {
  product: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  items: OrderItem[];
  customer: { name: string; phone: string; address: string; note?: string };
  total: number;
  status: OrderStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewOrder {
  customer: { name: string; phone: string; address: string; note?: string };
  items: { productId: string; quantity: number }[];
}

export const ordersAPI = {
  /** Commande publique : le serveur relit les prix en base, jamais ceux du navigateur. */
  create: (order: NewOrder) =>
    request<Pick<Order, '_id' | 'orderNumber' | 'items' | 'total' | 'createdAt'>>(
      '/api/orders',
      { method: 'POST', body: JSON.stringify(order) },
      "Impossible d'enregistrer la commande"
    ),
  list: () => request<Order[]>('/api/orders', { auth: true, cache: 'no-store' }, 'Impossible de charger les commandes'),
  update: (id: string, data: { status?: OrderStatus; adminNote?: string }) =>
    request<Order>(
      `/api/orders/${encodeURIComponent(id)}`,
      { method: 'PATCH', auth: true, body: JSON.stringify(data) },
      'Mise à jour impossible'
    ),
  remove: (id: string) =>
    request<void>(`/api/orders/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }, 'Suppression impossible'),
};

export interface ContactMessage {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  subject?: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export type NewContactMessage = Pick<ContactMessage, 'name' | 'phone' | 'email' | 'subject' | 'message'>;

export const messagesAPI = {
  send: (message: NewContactMessage) =>
    request<{ success: boolean }>('/api/messages', { method: 'POST', body: JSON.stringify(message) }, "Impossible d'envoyer le message"),
  list: () =>
    request<ContactMessage[]>('/api/messages', { auth: true, cache: 'no-store' }, 'Impossible de charger les messages'),
  markRead: (id: string, read: boolean) =>
    request<ContactMessage>(
      `/api/messages/${encodeURIComponent(id)}`,
      { method: 'PATCH', auth: true, body: JSON.stringify({ read }) },
      'Mise à jour impossible'
    ),
  remove: (id: string) =>
    request<void>(`/api/messages/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }, 'Suppression impossible'),
};
