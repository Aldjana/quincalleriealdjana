import { useEffect } from 'react';

const SITE_NAME = 'Quincaillerie Aldjana';
const DEFAULT_DESCRIPTION = 'Quincaillerie Aldjana - Tout pour vos travaux et projets de construction';

function setMeta(selector: string, attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

/**
 * Titre d'onglet (et description) propres à chaque page — utile pour Google et le partage.
 * `title` vide = titre du site seul.
 */
export function usePageTitle(title?: string, description?: string) {
  useEffect(() => {
    const full = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — Outillage et matériaux de construction`;
    document.title = full;
    const desc = description || DEFAULT_DESCRIPTION;
    setMeta('meta[name="description"]', 'name', 'description', desc);
    setMeta('meta[property="og:title"]', 'property', 'og:title', full);
    setMeta('meta[property="og:description"]', 'property', 'og:description', desc);
  }, [title, description]);
}
