import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, ShoppingBag, X, Check, SearchX, Truck, Shield } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { EMAILJS_CONFIG } from '../../config/emailjs';
import { productsAPI, type Product } from '../../config/api';
import { ProductCard } from '../components/ui/ProductCard';
import { OrderModal } from '../components/ui/OrderModal';
import { Price, ProductGridSkeleton, Toast } from '../components/ui/primitives';
import { useCart } from '../context/CartContext';
import { Pagination, usePagination } from '../components/ui/Pagination';
import { getCategories, isInCategory, sameCategory } from '../../utils/categories';
import { usePageTitle } from '../hooks/usePageTitle';

const PRODUCTS_PER_PAGE = 12;

export const ProductsPage = () => {
  usePageTitle('Tous les produits', 'Catalogue complet de la Quincaillerie Aldjana : outils électriques, outils manuels et matériaux. Commande en ligne et livraison 24h.');
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showNotification, setShowNotification] = useState(false);
  const [showCartNotification, setShowCartNotification] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [sort, setSort] = useState<'default' | 'price-asc' | 'price-desc' | 'rating'>('default');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  // Catégorie (réelle, saisie dans l'admin) — gardée dans l'adresse : /products?categorie=…
  const category = searchParams.get('categorie') ?? '';

  // Recherche lancée depuis la barre du header
  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setSearchTerm(q);
  }, [searchParams]);

  const setCategory = (name: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (name) next.set('categorie', name);
        else next.delete('categorie');
        return next;
      },
      { replace: true }
    );
  };
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    customerAddress: '',
  });

  useEffect(() => {
    const loadProducts = async () => {
      // 1. Charger d'abord le cache immédiatement
      const cachedProducts = localStorage.getItem('cached_products');
      if (cachedProducts) {
        try {
          const parsed = JSON.parse(cachedProducts);
          setAllProducts(parsed);
          setIsLoading(false);
        } catch (e) {
          console.error('Erreur lecture cache:', e);
        }
      }

      // 2. Charger les données fraîches en arrière-plan
      try {
        const data = await productsAPI.getAll();
        setAllProducts(data);
        localStorage.setItem('cached_products', JSON.stringify(data));
        setIsLoading(false);
      } catch (error) {
        console.error('Erreur au chargement des produits :', error);
        if (!cachedProducts) {
          setIsLoading(false);
        }
      }
    };

    loadProducts();
  }, []);

  const viewProductDetail = (product: Product) => {
    const productId = product._id || product.id;
    navigate(`/product/${productId}`);
  };

  const categories = useMemo(() => getCategories(allProducts), [allProducts]);
  const activeFilterCount = (category ? 1 : 0) + (sort !== 'default' ? 1 : 0) + (inStockOnly ? 1 : 0);

  const filteredProducts = useMemo(() => {
    const list = allProducts.filter(
      (product) =>
        (product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()))) &&
        (!category || isInCategory(product, category)) &&
        (!inStockOnly || (product.stock ?? 0) > 0)
    );
    if (sort === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sort === 'rating') return [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    return list;
  }, [allProducts, searchTerm, category, sort, inStockOnly]);

  const resetFilters = () => {
    setSearchTerm('');
    setCategory('');
    setSort('default');
    setInStockOnly(false);
    setCategory('');
  };

  // Pagination (côté navigateur) — revient à la page 1 à chaque nouvelle recherche
  const gridTopRef = useRef<HTMLDivElement>(null);
  const pagination = usePagination(filteredProducts, PRODUCTS_PER_PAGE, `${searchTerm}|${category}|${sort}|${inStockOnly}`);
  const goToPage = (p: number) => {
    pagination.setPage(p);
    gridTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAddToCart = (product: Product) => {
    addToCart(product);
    setShowCartNotification(true);
    setTimeout(() => setShowCartNotification(false), 2000);
  };

  const handleOrderClick = (product: Product) => {
    setSelectedProduct(product);
    setShowOrderForm(true);
    setOrderError('');
    setFormData({ customerName: '', customerPhone: '', customerAddress: '' });
  };

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setIsSubmitting(true);
    setOrderError('');

    try {
      const orderDetails = `${selectedProduct.name} - Prix unitaire: ${selectedProduct.price.toLocaleString()} FCFA`;

      await emailjs.send(
        EMAILJS_CONFIG.SERVICE_ID,
        EMAILJS_CONFIG.TEMPLATE_ID,
        {
          customer_name: formData.customerName,
          customer_phone: formData.customerPhone,
          customer_address: formData.customerAddress,
          order_details: orderDetails,
          total_amount: selectedProduct.price.toLocaleString(),
          order_date: new Date().toLocaleDateString('fr-FR'),
          to_email: EMAILJS_CONFIG.TO_EMAIL,
        },
        EMAILJS_CONFIG.PUBLIC_KEY
      );

      setShowOrderForm(false);
      setShowNotification(true);
      setSelectedProduct(null);
      setFormData({ customerName: '', customerPhone: '', customerAddress: '' });
      setTimeout(() => setShowNotification(false), 3000);
    } catch (error) {
      console.error("Erreur lors de l'envoi de l'email:", error);
      setOrderError("Erreur lors de l'envoi de la commande. Veuillez réessayer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const header = (
    <section className="mx-auto max-w-7xl bg-paper px-4 pt-4 sm:px-6 sm:pt-6">
      <div className="relative overflow-hidden rounded-3xl bg-brand-deep px-6 py-10 text-white sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] [background-size:20px_20px]" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold tracking-wide uppercase backdrop-blur">Catalogue</span>
            <h1 className="display mt-4 text-[2.4rem] sm:text-[3.4rem]">Tous les produits</h1>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">
              Outils et équipements sélectionnés pour les professionnels et les particuliers exigeants.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-2 text-sm font-medium backdrop-blur">
              <Truck className="h-4 w-4 text-amber-300" /> Livraison 24h Express
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-2 text-sm font-medium backdrop-blur">
              <Shield className="h-4 w-4 text-amber-300" /> Garantie 2 ans
            </span>
          </div>
        </div>
      </div>
    </section>
  );

  if (isLoading && allProducts.length === 0) {
    return (
      <div className="w-full min-w-0 flex-1 pb-16" role="status" aria-label="Chargement des produits...">
        {header}
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
          <span className="sr-only">Chargement des produits...</span>
          <ProductGridSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 flex-1 pb-16 sm:pb-24">
      {header}

      {/* Barre d'outils collante */}
      <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-30 bg-paper/90 backdrop-blur-xl sm:top-[4.5rem]">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6">
          <div className="relative min-w-0 flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Rechercher un produit…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Rechercher un produit"
              className="field h-11 rounded-full py-0 pr-10 pl-10"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Effacer la recherche"
                className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-sand hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-controls="catalogue-filtres"
            aria-label={`Filtres${activeFilterCount ? ` (${activeFilterCount} actif${activeFilterCount > 1 ? 's' : ''})` : ''}`}
            className={`btn h-11 shrink-0 px-3.5 sm:px-4 ${showFilters || activeFilterCount ? 'btn-primary' : 'btn-outline'}`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filtres</span>
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[11px] font-bold text-ink">{activeFilterCount}</span>
            )}
          </button>
          <p className="ml-auto hidden shrink-0 font-mono text-xs tracking-wide text-slate-500 uppercase md:block">
            <span className="text-ink">{filteredProducts.length}</span> produit{filteredProducts.length > 1 ? 's' : ''}
          </p>
        </div>
      </div>

        {showFilters && (
          <div id="catalogue-filtres" className="mx-auto max-w-7xl animate-rise px-4 pt-4 sm:px-6">
            <div className="rounded-2xl border border-line bg-white p-4 shadow-[0_18px_40px_-30px_rgb(18_24_38/0.45)] sm:p-5">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-8">
                <fieldset className="min-w-0 flex-1">
                  <legend className="text-xs font-bold tracking-wide text-slate-600 uppercase">Catégorie</legend>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {[{ name: '', count: allProducts.length }, ...categories].map(({ name, count }) => {
                      const active = name ? sameCategory(category, name) : !category;
                      return (
                        <button
                          key={name || 'all'}
                          type="button"
                          onClick={() => setCategory(name)}
                          aria-pressed={active}
                          className={`min-h-10 rounded-full px-4 text-sm font-semibold transition ${
                            active ? 'bg-brand text-white' : 'border border-line bg-paper text-ink hover:border-brand hover:text-brand'
                          }`}
                        >
                          {name || 'Toutes'} <span className={active ? 'text-white/80' : 'text-slate-500'}>({count})</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="flex flex-wrap items-end gap-4">
                  <div>
                    <label htmlFor="catalogue-tri" className="text-xs font-bold tracking-wide text-slate-600 uppercase">
                      Trier par
                    </label>
                    <select
                      id="catalogue-tri"
                      value={sort}
                      onChange={(e) => setSort(e.target.value as typeof sort)}
                      className="field mt-2.5 h-10 rounded-full py-0 pr-8 text-sm"
                    >
                      <option value="default">Pertinence</option>
                      <option value="price-asc">Prix croissant</option>
                      <option value="price-desc">Prix décroissant</option>
                      <option value="rating">Meilleures notes</option>
                    </select>
                  </div>
                  <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                      className="h-5 w-5 rounded accent-brand"
                    />
                    En stock uniquement
                  </label>
                  {activeFilterCount > 0 && (
                    <button type="button" onClick={() => { setCategory(''); setSort('default'); setInStockOnly(false); }} className="min-h-10 text-sm font-semibold text-brand underline-offset-4 hover:underline">
                      Effacer les filtres
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10">
        {category && (
          <div className="mb-5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span>Catégorie :</span>
            <button
              type="button"
              onClick={() => setCategory('')}
              aria-label={`Retirer le filtre ${category}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-amber-400 px-3.5 font-semibold text-ink transition hover:bg-amber-300"
            >
              {category}
              <X className="h-3.5 w-3.5" />
            </button>
            <span className="text-slate-500">
              {filteredProducts.length} produit{filteredProducts.length > 1 ? 's' : ''}
            </span>
          </div>
        )}
        {searchTerm && (
          <p className="mb-5 text-sm text-slate-600 md:hidden">
            <span className="font-semibold text-ink">{filteredProducts.length}</span> résultat{filteredProducts.length > 1 ? 's' : ''} pour « {searchTerm} »
          </p>
        )}

        {filteredProducts.length === 0 ? (
          <div className="flex animate-rise flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand">
              <SearchX className="h-7 w-7 text-slate-500" strokeWidth={1.75} />
            </span>
            <p className="mt-5 text-lg font-semibold text-ink">Aucun produit ne correspond à votre recherche.</p>
            <p className="mt-1 text-sm text-slate-500">Essayez un autre mot-clé ou une catégorie.</p>
            <button type="button" onClick={resetFilters} className="btn btn-ink mt-6">
              Réinitialiser la recherche
            </button>
          </div>
        ) : (
          <>
          <div ref={gridTopRef} className="scroll-mt-40 grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
            {pagination.pageItems.map((product, i) => (
              <ProductCard
                key={product._id || product.id}
                product={product}
                headingLevel="h2"
                onView={viewProductDetail}
                onAddToCart={handleAddToCart}
                onOrder={handleOrderClick}
                style={{ animationDelay: `${Math.min(i, 11) * 40}ms` }}
              />
            ))}
          </div>
          <Pagination
            page={pagination.page}
            pageCount={pagination.pageCount}
            onChange={goToPage}
            from={pagination.from}
            to={pagination.to}
            total={pagination.total}
            className="mt-10 border-t border-line pt-8"
          />
          </>
        )}
      </div>

      {showOrderForm && selectedProduct && (
        <OrderModal
          title={`Commander : ${selectedProduct.name}`}
          summary={
            <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-3">
              <img src={selectedProduct.image} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-sand object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{selectedProduct.name}</p>
                <p className="eyebrow mt-1 text-[10px] text-slate-500">{selectedProduct.category}</p>
              </div>
              <Price value={selectedProduct.price} className="wide text-base font-bold text-ink" currencyClassName="text-slate-500" />
            </div>
          }
          values={formData}
          onChange={handleInputChange}
          onSubmit={handleOrderSubmit}
          onClose={() => setShowOrderForm(false)}
          isSubmitting={isSubmitting}
          submitLabel="Confirmer"
          submitIcon={<Check className="h-[18px] w-[18px]" />}
          error={orderError}
        />
      )}

      {showNotification && (
        <Toast icon={<ShoppingBag className="h-5 w-5" />} title="Commande envoyée" description="Nous vous recontactons très bientôt." />
      )}

      {showCartNotification && (
        <Toast tone="brand" icon={<Check className="h-5 w-5" strokeWidth={2.5} />} title="Ajouté au panier" description="Ouvrez le panier pour finaliser." />
      )}
    </div>
  );
};
