import { type Product } from '../config/api';

export interface Discount {
  /** Ancien prix, affiché barré */
  oldPrice: number;
  /** Réduction arrondie, ex. 20 pour « -20 % » */
  percent: number;
  /** Économie en FCFA */
  saving: number;
}

/** Promotion du produit, si l'admin a saisi un ancien prix supérieur au prix actuel. */
export function getDiscount(product: Pick<Product, 'price' | 'oldPrice'>): Discount | null {
  const oldPrice = Number(product.oldPrice) || 0;
  if (oldPrice <= product.price || product.price <= 0) return null;
  const saving = oldPrice - product.price;
  return { oldPrice, saving, percent: Math.max(1, Math.round((saving / oldPrice) * 100)) };
}
