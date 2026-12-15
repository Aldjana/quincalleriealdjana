import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShoppingCart, X, Menu, Phone, Clock, MapPin, Search, Truck, Percent, ChevronRight, Home, Package, MessageSquare } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { BrandMark } from './ui/BrandMark';

const NAV_ITEMS = [
  { label: 'Accueil', path: '/', icon: Home },
  { label: 'Produits', path: '/products', icon: Package },
  { label: 'Contact', path: '/contact', icon: MessageSquare },
];

export const Header = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { getTotalItems } = useCart();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState('');
  const totalItems = getTotalItems();

  const isActive = (path: string) =>
    path === '/' ? pathname === '/' : pathname.startsWith(path) || (path === '/products' && pathname.startsWith('/product/'));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsMobileMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [isMobileMenuOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)]">
      {/* Bandeau promo */}
      <div
        className={`overflow-hidden bg-brand-deep text-white transition-[max-height,opacity] duration-300 ${
          scrolled ? 'max-h-0 opacity-0' : 'max-h-9 opacity-100'
        }`}
      >
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-center gap-6 px-4 text-[12px] font-medium sm:h-9 sm:justify-between sm:px-6 sm:text-[13px]">
          <span className="flex items-center gap-2">
            <span className="flex h-5 items-center gap-1 rounded-full bg-amber-400 px-2 text-[11px] font-bold text-ink">
              <Percent className="h-3 w-3" strokeWidth={3} />
              Promo
            </span>
            Promotion spéciale
          </span>
          <span className="hidden items-center gap-2 md:flex">
            <Truck className="h-4 w-4" /> Livraison 24h Express
          </span>
          <span className="hidden items-center gap-5 sm:flex">
            <span className="hidden items-center gap-1.5 lg:flex">
              <Clock className="h-3.5 w-3.5" /> Lun-Sam : 8h-18h
            </span>
            <span className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5" /> 77 698 14 53
            </span>
          </span>
        </div>
      </div>

      {/* Barre principale */}
      <div
        className={`border-b border-line bg-white/95 backdrop-blur-xl transition-shadow duration-300 ${
          scrolled ? 'shadow-[0_8px_30px_-12px_rgb(18_24_38/0.18)]' : ''
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:h-[4.5rem] sm:gap-6 sm:px-6">
          <button type="button" onClick={() => navigate('/')} className="min-w-0 shrink-0 text-left" aria-label="Quincaillerie Aldjana — Accueil">
            <BrandMark tone="light" />
          </button>

          {/* Recherche — desktop */}
          <form onSubmit={submitSearch} className="relative hidden flex-1 md:block lg:max-w-md" role="search">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un produit…"
              aria-label="Rechercher un produit"
              className="h-11 w-full rounded-full border border-line bg-paper pr-28 pl-11 text-[15px] text-ink transition placeholder:text-slate-400 focus:border-brand focus:bg-white focus:shadow-[0_0_0_4px_rgb(59_110_168/0.15)] focus:outline-none"
            />
            <button
              type="submit"
              className="absolute top-1 right-1 bottom-1 rounded-full bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand-strong"
            >
              Chercher
            </button>
          </form>

          <nav className="ml-auto hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.path);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-full px-4 py-2 text-[15px] font-semibold transition-colors ${
                    active ? 'bg-brand-tint text-brand-deep' : 'text-slate-600 hover:bg-paper hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:ml-0">
            <button
              type="button"
              onClick={() => navigate('/products')}
              aria-label="Rechercher un produit"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition hover:bg-paper md:hidden"
            >
              <Search className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/cart')}
              aria-label={`Ouvrir le panier${totalItems > 0 ? ` (${totalItems} article${totalItems > 1 ? 's' : ''})` : ''}`}
              className={`relative flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-white transition-colors sm:px-4 ${
                pathname === '/cart' ? 'bg-brand' : 'bg-ink hover:bg-ink-soft'
              }`}
            >
              <ShoppingCart className="h-5 w-5" />
              <span className="hidden sm:inline">Panier</span>
              {totalItems > 0 && (
                <span
                  key={totalItems}
                  className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 animate-pop items-center justify-center rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-ink ring-2 ring-white"
                >
                  {totalItems}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-expanded={isMobileMenuOpen}
              aria-label="Ouvrir le menu"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-paper lg:hidden"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Tiroir mobile */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setIsMobileMenuOpen(false)}
            className="absolute inset-0 animate-fade bg-ink/50 backdrop-blur-[2px]"
          />
          <div className="absolute inset-y-0 right-0 flex w-[86%] max-w-sm animate-drawer flex-col bg-white pt-[env(safe-area-inset-top)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <BrandMark tone="light" size="sm" showTagline={false} />
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-paper text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitSearch} className="px-5 pt-5" role="search">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher un produit…"
                  aria-label="Rechercher un produit"
                  className="h-12 w-full rounded-full border border-line bg-paper pr-4 pl-11 text-base text-ink focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>
            </form>

            <nav className="flex flex-col gap-1 px-3 pt-4" aria-label="Navigation mobile">
              {NAV_ITEMS.map(({ label, path, icon: Icon }) => {
                const active = isActive(path);
                return (
                  <button
                    key={path}
                    type="button"
                    onClick={() => {
                      navigate(path);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-4 rounded-2xl px-3 py-3.5 text-left text-base font-semibold transition-colors ${
                      active ? 'bg-brand-tint text-brand-deep' : 'text-ink hover:bg-paper'
                    }`}
                  >
                    <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${active ? 'bg-brand text-white' : 'bg-paper text-brand'}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="flex-1">{label}</span>
                    <ChevronRight className="h-5 w-5 text-slate-300" />
                  </button>
                );
              })}
            </nav>

            <div className="mx-5 mt-auto mb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3 rounded-2xl bg-brand p-5 text-sm text-white">
              <p className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-brand-light" /> <span className="font-semibold">77 698 14 53</span>
              </p>
              <p className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-brand-light" /> Lun-Sam : 8h-18h
              </p>
              <p className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-brand-light" /> Dakar, Sénégal
              </p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
