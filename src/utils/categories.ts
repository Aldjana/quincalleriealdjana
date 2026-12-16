import { type Product } from '../config/api';

/** Clé de comparaison : « Outils électriques », « outils electriques » et « Outils électriques » = même catégorie. */
export const categoryKey = (name: string | null | undefined) =>
  (name ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();

export const sameCategory = (a: string | null | undefined, b: string | null | undefined) => categoryKey(a) === categoryKey(b);

/**
 * Catégories ajoutées en plus de celles de l'admin : elles regroupent les produits
 * dont le nom contient un mot-clé, quelle que soit leur catégorie d'origine.
 * Ex. : le produit « Mixeur » (catégorie Outils) apparaît aussi dans « Mixeur ».
 */
const KEYWORD_CATEGORIES: { name: string; keywords: RegExp }[] = [{ name: 'Mixeur', keywords: /\bmixeurs?\b|\bblender/ }];

const keywordMatch = (product: Product, keywords: RegExp) => keywords.test(categoryKey(product.name));

/** Le produit appartient-il à cette catégorie (catégorie de l'admin ou catégorie par mot-clé) ? */
export function isInCategory(product: Product, name: string) {
  if (sameCategory(product.category, name)) return true;
  const extra = KEYWORD_CATEGORIES.find((c) => sameCategory(c.name, name));
  return !!extra && keywordMatch(product, extra.keywords);
}

export interface CategoryInfo {
  name: string;
  count: number;
  image: string | null;
}

/**
 * Catégories réelles, telles que saisies par l'admin sur les produits.
 * Triées par nombre de produits (puis par nom) ; la photo est celle d'un produit de la catégorie
 * (produit vedette en priorité).
 */
export function getCategories(products: Product[]): CategoryInfo[] {
  const map = new Map<string, { name: string; items: Product[] }>();
  for (const p of products) {
    const key = categoryKey(p.category);
    if (!key) continue;
    const entry = map.get(key) ?? { name: p.category.trim(), items: [] };
    entry.items.push(p);
    map.set(key, entry);
  }
  // Catégories par mot-clé : ajoutées (ou complétées) si au moins un produit correspond
  for (const { name, keywords } of KEYWORD_CATEGORIES) {
    const matches = products.filter((p) => keywordMatch(p, keywords));
    if (matches.length === 0) continue;
    const key = categoryKey(name);
    const entry = map.get(key) ?? { name, items: [] };
    for (const p of matches) if (!entry.items.includes(p)) entry.items.push(p);
    map.set(key, entry);
  }
  return [...map.values()]
    .map(({ name, items }) => {
      // Uniquement une vraie photo de produit (pas l'image par défaut) ; produit vedette en priorité
      const realImage = (p: Product) => p.images?.find(Boolean) || p.image || '';
      const withImage = [...items].sort((a, b) => Number(!!b.featured) - Number(!!a.featured)).find((p) => realImage(p));
      return { name, count: items.length, image: withImage ? realImage(withImage) : null };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'fr'));
}
