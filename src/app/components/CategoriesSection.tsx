import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { type Product } from '../../config/api';
import { getCategories } from '../../utils/categories';

// Nombre maximum de catégories affichées sur l'accueil (les autres restent accessibles via « Tout voir »)
const MAX_HOME_CATEGORIES = 9;

// Couleurs des vignettes sans photo (initiale de la catégorie)
const TINTS = [
  'bg-brand-tint text-brand',
  'bg-amber-100 text-amber-800',
  'bg-emerald-100 text-emerald-800',
  'bg-violet-100 text-violet-800',
  'bg-sky-100 text-sky-800',
  'bg-rose-100 text-rose-800',
];

const ITEM = 'group flex w-[104px] shrink-0 snap-start flex-col items-center text-center sm:w-36 lg:w-44';

interface CategoriesSectionProps {
  products?: Product[];
  /** Produits encore en cours de chargement : affiche des emplacements vides */
  isLoading?: boolean;
}

export const CategoriesSection = ({ products = [], isLoading = false }: CategoriesSectionProps) => {
  const navigate = useNavigate();
  const [brokenImages, setBrokenImages] = useState<Set<string>>(() => new Set());

  // Catégories réelles saisies par l'admin, avec la photo d'un de leurs produits et leur nombre de produits
  const categories = useMemo(() => getCategories(products), [products]);
  const shown = categories.slice(0, MAX_HOME_CATEGORIES);

  if (categories.length === 0 && !isLoading) return null;

  return (
    <section className="bg-white py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col items-center text-center">
          <span className="rounded-full bg-brand-tint px-4 py-1.5 text-xs font-bold tracking-wide text-brand uppercase">Catégories populaires</span>
          <h2 className="display mt-4 text-[2rem] text-ink sm:text-[2.6rem]">Découvrez nos catégories</h2>
          <p className="mt-3 max-w-2xl text-[15px] text-slate-500 sm:text-base">
            Explorez notre large gamme de produits professionnels pour tous vos projets de construction et rénovation
          </p>
        </div>

        <div className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:mt-12 sm:flex-wrap sm:justify-center sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 lg:gap-x-8">
          {categories.length === 0 &&
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={ITEM} aria-hidden="true">
                <span className="skeleton aspect-square w-full rounded-full" />
                <span className="skeleton mt-4 h-4 w-3/4 rounded" />
                <span className="skeleton mt-2 h-3 w-1/2 rounded" />
              </div>
            ))}
          {shown.map(({ name, count, image }, i) => (
            <button
              key={name}
              type="button"
              onClick={() => navigate(`/products?categorie=${encodeURIComponent(name)}`)}
              aria-label={`Voir les produits : ${name}`}
              className={ITEM}
            >
              <span
                className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-full ${TINTS[i % TINTS.length]} ring-4 ring-white shadow-[0_14px_30px_-16px_rgb(18_24_38/0.45)] transition-all duration-300 group-hover:-translate-y-1 group-hover:ring-brand/40 group-hover:shadow-[0_22px_40px_-18px_rgb(39_73_111/0.6)]`}
              >
                {image && !brokenImages.has(image) ? (
                  <img
                    src={image}
                    alt=""
                    loading="lazy"
                    onError={() => setBrokenImages((prev) => new Set(prev).add(image))}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                ) : (
                  <span aria-hidden="true" className="display text-[2.6rem] transition-transform duration-300 group-hover:scale-110 sm:text-[3.6rem]">
                    {name.charAt(0).toUpperCase()}
                  </span>
                )}
              </span>
              <span className="mt-3 text-[15px] leading-tight font-bold text-ink transition-colors group-hover:text-brand sm:mt-4 sm:text-lg">{name}</span>
              <span className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                {count} produit{count > 1 ? 's' : ''}
              </span>
            </button>
          ))}

          <button type="button" onClick={() => navigate('/products')} className={ITEM}>
            <span className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-full bg-brand text-white ring-4 ring-white shadow-[0_14px_30px_-16px_rgb(39_73_111/0.7)] transition-all duration-300 group-hover:-translate-y-1">
              <span className="display text-[2rem] leading-none sm:text-[3rem]">{products.length}</span>
              <span className="text-[11px] font-semibold text-white sm:text-sm">produit{products.length > 1 ? 's' : ''}</span>
            </span>
            <span className="mt-3 inline-flex items-center gap-1 text-[15px] font-bold text-brand sm:mt-4 sm:text-lg">
              Tout voir <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
            <span className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              {categories.length} catégorie{categories.length > 1 ? 's' : ''}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
