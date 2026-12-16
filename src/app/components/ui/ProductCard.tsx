import { ShoppingCart, ShoppingBag, Eye, ArrowRight } from 'lucide-react';
import { type Product } from '../../../config/api';
import { ProductGallery } from '../ProductGallery';
import { OldPrice, Price, Stars } from './primitives';
import { getDiscount } from '../../../utils/pricing';

interface ProductCardProps {
  product: Product;
  onView: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onOrder: (product: Product) => void;
  /** Niveau de titre sémantique selon le contexte de la page */
  headingLevel?: 'h2' | 'h3';
  /** Libellé du badge de stock disponible */
  inStockLabel?: string;
  style?: React.CSSProperties;
}

export const ProductCard = ({
  product,
  onView,
  onAddToCart,
  onOrder,
  headingLevel = 'h3',
  inStockLabel = 'En stock',
  style,
}: ProductCardProps) => {
  const inStock = product.stock === undefined || product.stock > 0;
  const Heading = headingLevel;
  const discount = getDiscount(product);

  return (
    <article
      style={style}
      className="group relative flex h-full animate-rise flex-col overflow-hidden rounded-3xl border border-line/80 bg-white shadow-[0_2px_8px_-4px_rgb(18_24_38/0.12)] transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_28px_50px_-24px_rgb(39_73_111/0.45)]"
    >
      <div className="relative p-2 pb-0 sm:p-2.5 sm:pb-0">
        <button
          type="button"
          onClick={() => onView(product)}
          aria-label={`Voir ${product.name}`}
          className="relative block aspect-square w-full overflow-hidden rounded-[1.25rem] bg-paper text-left"
        >
          <ProductGallery product={product} variant="compact" />

          {/* Aperçu au survol */}
          <span className="pointer-events-none absolute inset-x-3 bottom-3 hidden translate-y-3 items-center justify-center gap-2 rounded-full bg-white/95 py-2.5 text-sm font-semibold text-ink opacity-0 shadow-lg backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:flex">
            <Eye className="h-4 w-4 text-brand" /> Aperçu rapide
          </span>
        </button>

        <span className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap items-start justify-between gap-1.5 sm:inset-x-5 sm:top-5">
          {discount ? (
            <span className="rounded-full bg-rose-600 px-2 py-1 text-[10px] font-bold whitespace-nowrap text-white tabular-nums shadow-sm sm:px-2.5 sm:text-[11px]">
              -{discount.percent} %
            </span>
          ) : (
            <span />
          )}
          <span
            className={`ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold whitespace-nowrap shadow-sm sm:text-[11px] ${
              inStock ? 'bg-emerald-700 text-white' : 'bg-rose-600 text-white'
            }`}
          >
            {inStock ? inStockLabel : 'Rupture'}
          </span>
        </span>
      </div>

      <div className="@container flex flex-1 flex-col p-3 sm:p-4">
        <p className="truncate text-[11px] font-bold tracking-wide text-brand uppercase">{product.category}</p>

        <Heading className="mt-1 line-clamp-2 min-h-[2.5rem] text-[14px] leading-snug font-bold text-ink sm:text-[15px]">
          <button type="button" onClick={() => onView(product)} className="text-left transition-colors hover:text-brand">
            {product.name}
          </button>
        </Heading>

        <div className="mt-1.5 flex items-center gap-1.5">
          <Stars rating={product.rating} size="xs" />
          <span className="text-[11px] font-medium text-slate-500 tabular-nums">({product.rating.toFixed(1)})</span>
        </div>

        {product.description && <p className="mt-2 hidden line-clamp-2 text-[13px] leading-relaxed text-slate-500 sm:block">{product.description}</p>}

        <div className="mt-auto pt-3 sm:pt-4">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <Price
              value={product.price}
              className={`text-lg font-extrabold sm:text-xl ${discount ? 'text-rose-700' : 'text-ink'}`}
              currencyClassName="text-slate-500"
            />
            {discount && <OldPrice value={discount.oldPrice} className="text-[12px] font-medium sm:text-[13px]" />}
          </div>

          {/* Petit bouton panier (icône) + Commander, sur une seule ligne */}
          <div className="mt-3 flex items-center gap-1.5 @[13rem]:gap-2">
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              disabled={!inStock}
              className="btn btn-primary h-11 w-11 shrink-0 rounded-full px-0 disabled:bg-slate-300 disabled:shadow-none @[18rem]:w-auto @[18rem]:px-4"
              aria-label={`Ajouter ${product.name} au panier`}
              title="Ajouter au panier"
            >
              <ShoppingCart className="h-[18px] w-[18px] shrink-0" />
              <span className="hidden @[18rem]:inline">Panier</span>
            </button>
            <button
              type="button"
              onClick={() => onOrder(product)}
              disabled={!inStock}
              className="btn h-11 min-w-0 flex-1 rounded-full bg-amber-400 px-2 text-[13px] text-ink hover:bg-amber-300 @[13rem]:px-3 @[13rem]:text-sm"
            >
              <ShoppingBag className="hidden h-4 w-4 shrink-0 @[11rem]:block" />
              Commander
            </button>
          </div>

          <button
            type="button"
            onClick={() => onView(product)}
            className="group/link mt-2.5 inline-flex w-full items-center justify-center gap-1 text-[12px] font-semibold text-slate-500 transition-colors hover:text-brand"
          >
            Voir la fiche détaillée
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/link:translate-x-0.5" />
          </button>
        </div>
      </div>
    </article>
  );
};
