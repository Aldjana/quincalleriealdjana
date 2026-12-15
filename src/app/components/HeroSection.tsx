import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ShoppingCart,
  Shield,
  Truck,
  Check,
  Percent,
  Boxes,
  HardHat,
  Wrench,
} from 'lucide-react';
import { type Product } from '../../config/api';
import { getProductMainImage } from '../../utils/productImages';
import { useCart } from '../context/CartContext';
import { Price, Stars, Toast } from './ui/primitives';

const STORE_IMAGE = 'https://etablissements-debibie.fr/wp-content/uploads/2023/06/Quincaillerie.jpg';

const SERVICES = [
  { icon: Boxes, title: 'Vente en gros', text: 'Large gamme de produits' },
  { icon: HardHat, title: 'Conseil technique', text: "L'excellence dans chaque produit" },
  { icon: Truck, title: 'Livraison sur site', text: '24h Express sur tout le pays' },
  { icon: Wrench, title: 'Service après-vente', text: 'Support client 24/7' },
];

type Slide = { kind: 'brand' } | { kind: 'product'; product: Product };

interface HeroSectionProps {
  products?: Product[];
}

export const HeroSection = ({ products = [] }: HeroSectionProps) => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showCartToast, setShowCartToast] = useState(false);
  const touchX = useRef<number | null>(null);

  // Diapositives : la vitrine du magasin, puis jusqu'à 3 produits réels (vedettes en priorité)
  const slides = useMemo<Slide[]>(() => {
    const ranked = [...products].sort((a, b) => Number(!!b.featured) - Number(!!a.featured)).slice(0, 3);
    return [{ kind: 'brand' }, ...ranked.map((product) => ({ kind: 'product' as const, product }))];
  }, [products]);

  const count = slides.length;
  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  useEffect(() => {
    if (paused || count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setTimeout(() => go(index + 1), 6000);
    return () => window.clearTimeout(t);
  }, [index, paused, count, go]);

  const handleAddToCart = (product: Product) => {
    addToCart(product);
    setShowCartToast(true);
    setTimeout(() => setShowCartToast(false), 2000);
  };

  const viewProduct = (product: Product) => navigate(`/product/${product._id || product.id}`);

  return (
    <section className="bg-paper pt-4 pb-10 sm:pt-6 sm:pb-14">
      <div className="mx-auto grid max-w-7xl gap-4 px-4 sm:px-6 lg:grid-cols-12 lg:gap-5">
        {/* Carrousel */}
        <div
          className="relative h-[440px] overflow-hidden rounded-3xl bg-ink shadow-[0_30px_60px_-30px_rgb(18_24_38/0.55)] sm:h-[460px] lg:col-span-8 lg:h-[480px]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
            touchX.current = null;
          }}
          aria-roledescription="carrousel"
        >
          {slides.map((slide, i) => {
            const active = i === index;
            return (
              <div
                key={slide.kind === 'brand' ? 'brand' : slide.product._id || slide.product.id}
                aria-hidden={!active}
                className={`absolute inset-0 transition-all duration-700 ease-out ${
                  active ? 'visible translate-x-0 opacity-100' : `invisible opacity-0 ${i < index ? '-translate-x-6' : 'translate-x-6'}`
                }`}
              >
                {slide.kind === 'brand' ? (
                  <BrandSlide navigate={navigate} active={active} />
                ) : (
                  <ProductSlide
                    product={slide.product}
                    active={active}
                    onAdd={() => handleAddToCart(slide.product)}
                    onView={() => viewProduct(slide.product)}
                  />
                )}
              </div>
            );
          })}

          {count > 1 && (
            <div className="absolute right-4 bottom-4 z-10 flex items-center gap-2 sm:right-5 sm:bottom-5">
              <button
                type="button"
                onClick={() => go(index - 1)}
                aria-label="Diapositive précédente"
                className="hidden h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-lg backdrop-blur transition hover:scale-105 hover:bg-white sm:flex"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-2 shadow-md backdrop-blur">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`Aller à la diapositive ${i + 1}`}
                    aria-current={i === index}
                    className={`h-2 rounded-full transition-all duration-300 ${i === index ? 'w-6 bg-brand' : 'w-2 bg-slate-300 hover:bg-slate-400'}`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => go(index + 1)}
                aria-label="Diapositive suivante"
                className="hidden h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-lg backdrop-blur transition hover:scale-105 hover:bg-white sm:flex"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>

        {/* Cartes promo latérales */}
        <div className="grid grid-cols-2 gap-4 lg:col-span-4 lg:grid-cols-1 lg:gap-5">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="group relative overflow-hidden rounded-3xl bg-brand p-5 text-left text-white shadow-[0_20px_40px_-24px_rgb(39_73_111/0.8)] sm:p-7"
          >
            <Truck
              className="absolute -right-6 -bottom-6 h-32 w-32 text-white/10 transition-transform duration-500 group-hover:-translate-x-2 sm:h-40 sm:w-40"
              strokeWidth={1.25}
            />
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <Truck className="h-5 w-5" />
            </span>
            <p className="mt-5 text-lg leading-tight font-extrabold sm:text-2xl">Livraison 24h Express</p>
            <p className="mt-1.5 text-xs text-white/90 sm:text-sm">Sur tout le pays</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">
              Commander <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/products')}
            className="group relative overflow-hidden rounded-3xl border border-line bg-white p-5 text-left shadow-sm transition-shadow hover:shadow-lg sm:p-7"
          >
            <span className="absolute -top-10 -right-10 h-36 w-36 rounded-full bg-amber-100" />
            <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-ink">
              <Shield className="h-5 w-5" />
            </span>
            <p className="relative mt-5 text-lg leading-tight font-extrabold text-ink sm:text-2xl">Garantie 2 ans</p>
            <p className="relative mt-1.5 text-xs text-slate-500 sm:text-sm">Produits certifiés et garantis</p>
            <span className="relative mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
              Voir les produits <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </button>
        </div>
      </div>

      {/* Services */}
      <div className="mx-auto mt-4 max-w-7xl px-4 sm:mt-5 sm:px-6">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line shadow-sm lg:grid-cols-4">
          {SERVICES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="group flex items-center gap-3 bg-white p-4 transition-colors hover:bg-brand-tint/50 sm:gap-4 sm:p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-tint text-brand transition-colors group-hover:bg-brand group-hover:text-white sm:h-12 sm:w-12">
                <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] leading-tight font-bold text-ink sm:text-[15px]">{title}</p>
                <p className="mt-0.5 text-[11px] text-slate-500 sm:text-[13px]">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showCartToast && (
        <Toast
          position="bottom"
          icon={<Check className="h-5 w-5" strokeWidth={2.5} />}
          title="Ajouté au panier"
          description="Vous pouvez finaliser depuis le panier."
        />
      )}
    </section>
  );
};

/* ------------------------------------------------------------------ Diapositives */

function BrandSlide({ navigate, active }: { navigate: (to: string) => void; active: boolean }) {
  return (
    <div className="relative h-full">
      <img
        src={STORE_IMAGE}
        alt="Magasin de quincaillerie et outillage"
        className={`absolute inset-0 h-full w-full object-cover transition-transform duration-[6000ms] ease-out ${active ? 'scale-105' : 'scale-100'}`}
        loading="eager"
        {...{ fetchpriority: "high" }}
        decoding="async"
      />
      <div className="absolute inset-0 bg-ink/70" />

      <div className="relative flex h-full max-w-xl flex-col justify-center px-6 pb-12 sm:px-14">
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-amber-400 py-1.5 pr-4 pl-1.5 text-sm font-bold text-ink shadow-lg">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-amber-400">
            <Percent className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
          Promotion spéciale
        </span>

        <h1 className="display mt-5 text-[2.5rem] text-white sm:text-[3.4rem] lg:text-[3.8rem]">
          Quincaillerie <span className="text-brand-light">Aldjana</span>
        </h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-white/80 sm:text-lg">
          L'excellence dans l'outillage professionnel pour tous vos projets
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
          <button type="button" onClick={() => navigate('/products')} tabIndex={active ? 0 : -1} className="btn btn-primary btn-lg group rounded-full">
            <ShoppingCart className="h-[18px] w-[18px]" />
            Voir les produits
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/products')}
            tabIndex={active ? 0 : -1}
            className="btn btn-lg rounded-full bg-white text-ink hover:bg-brand-tint"
          >
            <CreditCard className="h-[18px] w-[18px]" />
            Commander
          </button>
        </div>

        <span className="mt-7 hidden w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur sm:inline-flex">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500">
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
          En stock · Disponible
        </span>
      </div>
    </div>
  );
}

function ProductSlide({ product, active, onAdd, onView }: { product: Product; active: boolean; onAdd: () => void; onView: () => void }) {
  const inStock = product.stock === undefined || product.stock > 0;
  return (
    <div className="relative h-full overflow-hidden bg-brand-tint">
      <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-brand/10" />

      <div className="relative grid h-full grid-cols-1 content-center items-center gap-4 px-6 pb-14 sm:grid-cols-[1.1fr_1fr] sm:px-14 sm:pb-6">
        <div className="order-2 min-w-0 sm:order-1">
          <div className="flex flex-wrap items-center gap-2">
            {product.featured && <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-ink">Top vente</span>}
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand shadow-sm">{product.category}</span>
          </div>
          <h2 className="display mt-3 line-clamp-2 text-[1.6rem] text-ink sm:mt-4 sm:text-[2.4rem] lg:text-[2.7rem]">{product.name}</h2>
          <div className="mt-2 flex items-center gap-2 sm:mt-3">
            <Stars rating={product.rating} size="sm" />
            <span className="text-sm text-slate-500">({product.rating.toFixed(1)})</span>
          </div>
          <Price value={product.price} className="mt-2 block text-3xl font-extrabold text-brand sm:mt-4 sm:text-4xl" currencyClassName="text-slate-500" />
          <div className="mt-4 flex flex-wrap gap-2 sm:mt-6 sm:gap-3">
            <button type="button" onClick={onAdd} disabled={!inStock} tabIndex={active ? 0 : -1} className="btn btn-primary rounded-full px-5">
              <ShoppingCart className="h-[18px] w-[18px]" />
              {inStock ? 'Ajouter au panier' : 'Rupture'}
            </button>
            <button type="button" onClick={onView} tabIndex={active ? 0 : -1} className="btn btn-outline rounded-full px-5">
              Voir le produit
            </button>
          </div>
        </div>

        <button type="button" onClick={onView} tabIndex={-1} aria-hidden="true" className="relative order-1 mx-auto flex items-center justify-center sm:order-2">
          <span className="absolute inset-0 m-auto h-[85%] w-[85%] rounded-full bg-white shadow-[0_30px_60px_-20px_rgb(39_73_111/0.45)]" />
          <img
            src={getProductMainImage(product)}
            alt=""
            className={`relative h-32 w-32 rounded-full object-cover ring-8 ring-white transition-all duration-700 sm:h-64 sm:w-64 lg:h-72 lg:w-72 ${
              active ? 'scale-100 rotate-0 opacity-100' : 'scale-90 -rotate-6 opacity-0'
            }`}
          />
        </button>
      </div>
    </div>
  );
}
