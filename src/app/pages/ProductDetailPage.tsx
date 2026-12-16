import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Check,
  ChevronRight,
  PackageX,
  Minus,
  Plus,
  Share2,
  PhoneCall,
  Clock,
  Tag,
  Boxes,
} from 'lucide-react';
import { productsAPI, ProductNotFoundError, type Product } from '../../config/api';
import { metaPixelEvents } from '../../config/metaPixel';
import { ProductGallery } from '../components/ProductGallery';
import { OrderModal } from '../components/ui/OrderModal';
import { ProductCard } from '../components/ui/ProductCard';
import { WhatsAppIcon } from '../components/ui/BrandIcons';
import { OldPrice, PageLoader, Price, Stars, Toast } from '../components/ui/primitives';
import { getDiscount } from '../../utils/pricing';
import { useCart } from '../context/CartContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { OrderRejectedError, submitOrder } from '../../services/orders';
import { getProductMainImage } from '../../utils/productImages';
import { sameCategory } from '../../utils/categories';

const WHATSAPP_NUMBER = '221776981453';
const PHONE_DISPLAY = '+221 77 698 14 53';
const LOW_STOCK_THRESHOLD = 5;
const MAX_RELATED = 4;

const productId = (p: Product) => String(p._id || p.id);

const readCachedProducts = (): Product[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem('cached_products') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const ProductDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [allProducts, setAllProducts] = useState<Product[]>(readCachedProducts);
  const [isLoading, setIsLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [cartToast, setCartToast] = useState(0);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    customerAddress: '',
  });

  usePageTitle(
    selectedProduct?.name ?? (isLoading ? 'Produit' : 'Produit introuvable'),
    selectedProduct
      ? `${selectedProduct.name} à ${selectedProduct.price.toLocaleString('fr-FR')} FCFA — ${selectedProduct.description || selectedProduct.category}. Commande en ligne à Dakar.`
      : undefined
  );

  // Données structurées (Google) : fiche produit avec prix et disponibilité
  useEffect(() => {
    if (!selectedProduct) return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'product-jsonld';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: selectedProduct.name,
      image: selectedProduct.images?.length ? selectedProduct.images : [selectedProduct.image],
      description: selectedProduct.description || selectedProduct.category,
      category: selectedProduct.category,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'XOF',
        price: selectedProduct.price,
        availability: (selectedProduct.stock ?? 0) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: window.location.href,
      },
    });
    document.getElementById('product-jsonld')?.remove();
    document.head.appendChild(script);
    return () => script.remove();
  }, [selectedProduct]);

  useEffect(() => {
    let cancelled = false;
    setQuantity(1);

    const loadProduct = async () => {
      if (!id) return;

      // 1. Charger d'abord le cache immédiatement
      const cached = readCachedProducts().find((p) => productId(p) === id);
      if (cached) {
        setSelectedProduct(cached);
        setIsLoading(false);
        metaPixelEvents.viewContent(cached.name, productId(cached), cached.price);
      } else {
        setIsLoading(true);
      }

      // 2. Charger les données fraîches en arrière-plan
      try {
        const data = await productsAPI.getById(id);
        if (cancelled) return;
        setSelectedProduct(data);
        setIsLoading(false);
        if (!cached) metaPixelEvents.viewContent(data.name, productId(data), data.price);
      } catch (error) {
        if (cancelled) return;
        // Produit supprimé ou masqué par l'admin : on n'affiche plus l'ancienne copie en cache
        if (error instanceof ProductNotFoundError) {
          try {
            localStorage.setItem('cached_products', JSON.stringify(readCachedProducts().filter((p) => productId(p) !== id)));
          } catch {
            /* cache inaccessible */
          }
          setSelectedProduct(null);
          setIsLoading(false);
          return;
        }
        console.error('Erreur au chargement du produit :', error);
        if (!cached) {
          setSelectedProduct(null);
          setIsLoading(false);
        }
      }
    };

    loadProduct();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Catalogue complet pour les produits similaires
  useEffect(() => {
    let cancelled = false;
    productsAPI
      .getAll()
      .then((data) => {
        if (!cancelled && Array.isArray(data)) setAllProducts(data);
      })
      .catch(() => {
        /* le cache suffit */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];
    const currentId = productId(selectedProduct);
    return allProducts
      .filter((p) => productId(p) !== currentId && sameCategory(p.category, selectedProduct.category))
      .sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false))
      .slice(0, MAX_RELATED);
  }, [allProducts, selectedProduct]);

  const maxQuantity = selectedProduct?.stock && selectedProduct.stock > 0 ? selectedProduct.stock : 99;
  const total = (selectedProduct?.price ?? 0) * quantity;
  const discount = selectedProduct ? getDiscount(selectedProduct) : null;

  const changeQuantity = (next: number) => {
    setQuantity(Math.min(maxQuantity, Math.max(1, Math.floor(next) || 1)));
  };

  const goToCategory = (category: string) => {
    navigate(`/products?categorie=${encodeURIComponent(category)}`);
  };

  const handleAddToCart = (product: Product = selectedProduct!, qty = quantity) => {
    if (!product) return;
    addToCart(product, qty);
    setCartToast(qty);
    window.setTimeout(() => setCartToast(0), 2200);
  };

  const handleOrderClick = () => {
    if (selectedProduct) metaPixelEvents.initiateCheckout(selectedProduct.price * quantity, quantity);
    setShowOrderForm(true);
    setOrderError('');
    setFormData({ customerName: '', customerPhone: '', customerAddress: '' });
  };

  const handleShare = async () => {
    if (!selectedProduct) return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: selectedProduct.name, text: `${selectedProduct.name} — Quincaillerie Aldjana`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2200);
    } catch {
      /* partage annulé */
    }
  };

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || isSubmitting) return;
    setIsSubmitting(true);
    setOrderError('');

    try {
      // Enregistrée sur le serveur (visible dans l'admin) + email à la boutique
      const order = await submitOrder(formData, [{ product: selectedProduct, quantity }]);
      setShowOrderForm(false);
      setShowNotification(true);
      setFormData({ customerName: '', customerPhone: '', customerAddress: '' });
      setTimeout(() => setShowNotification(false), 3000);
      navigate('/order-confirmation', { state: { order } });
    } catch (error) {
      console.error("Erreur lors de l'envoi de la commande :", error);
      setOrderError(
        error instanceof OrderRejectedError
          ? error.message
          : "Erreur lors de l'envoi de la commande. Veuillez réessayer, ou commandez sur WhatsApp."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (isLoading) {
    return <PageLoader label="Chargement du produit..." />;
  }

  if (!selectedProduct) {
    return (
      <div className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-6 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand">
          <PackageX className="h-7 w-7 text-slate-500" strokeWidth={1.75} />
        </span>
        <h1 className="wide mt-5 text-xl font-bold text-ink">Produit introuvable</h1>
        <p className="mt-2 text-sm text-slate-500">Ce produit n'est plus disponible ou le lien est incorrect.</p>
        <button type="button" onClick={() => navigate('/products')} className="btn btn-ink mt-6">
          <ArrowLeft className="h-4 w-4" />
          Retour aux produits
        </button>
      </div>
    );
  }

  const stock = selectedProduct.stock;
  const inStock = stock === undefined || stock > 0;
  const lowStock = stock !== undefined && stock > 0 && stock <= LOW_STOCK_THRESHOLD;
  const hasRating = (selectedProduct.rating ?? 0) > 0;

  const whatsappMessage = [
    'Bonjour Quincaillerie Aldjana,',
    inStock ? 'je souhaite commander :' : 'ce produit sera-t-il bientôt disponible ?',
    `• ${selectedProduct.name}`,
    inStock ? `• Quantité : ${quantity}` : '',
    `• Prix : ${selectedProduct.price.toLocaleString('fr-FR')} FCFA${inStock && quantity > 1 ? ` (total ${total.toLocaleString('fr-FR')} FCFA)` : ''}`,
    window.location.href,
  ]
    .filter(Boolean)
    .join('\n');
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMessage)}`;

  const details: { label: string; value: React.ReactNode; icon: typeof Tag }[] = [
    {
      label: 'Catégorie',
      icon: Tag,
      value: (
        <button type="button" onClick={() => goToCategory(selectedProduct.category)} className="font-semibold text-brand-deep underline-offset-4 hover:underline">
          {selectedProduct.category}
        </button>
      ),
    },
    {
      label: 'Disponibilité',
      icon: Boxes,
      value: inStock
        ? stock !== undefined
          ? `En stock (${stock} disponible${stock > 1 ? 's' : ''})`
          : 'En stock'
        : 'En rupture de stock',
    },
  ];

  return (
    <div className="w-full min-w-0 flex-1 pb-32 lg:pb-24">
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-8">
        {/* Fil d'Ariane */}
        <nav className="flex items-center justify-between gap-4" aria-label="Fil d'Ariane">
          <button
            type="button"
            onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate('/products'))}
            className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-brand-deep"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white transition-colors group-hover:border-brand">
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            </span>
            Retour
          </button>
          <ol className="hidden min-w-0 items-center gap-1.5 font-mono text-[11px] tracking-wide text-slate-500 uppercase md:flex">
            <li>
              <button type="button" onClick={() => navigate('/')} className="hover:text-ink">
                Accueil
              </button>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3 w-3 shrink-0" />
            </li>
            <li>
              <button type="button" onClick={() => navigate('/products')} className="hover:text-ink">
                Produits
              </button>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3 w-3 shrink-0" />
            </li>
            <li>
              <button type="button" onClick={() => goToCategory(selectedProduct.category)} className="max-w-[12rem] truncate hover:text-ink">
                {selectedProduct.category}
              </button>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3 w-3 shrink-0" />
            </li>
            <li aria-current="page" className="max-w-[16rem] truncate text-ink">{selectedProduct.name}</li>
          </ol>
        </nav>

        <div className="mt-5 grid gap-8 sm:mt-8 lg:grid-cols-12 lg:gap-14">
          <div className="animate-rise lg:sticky lg:top-28 lg:col-span-7 lg:self-start">
            <ProductGallery product={selectedProduct} />
          </div>

          <div className="min-w-0 animate-rise [animation-delay:100ms] lg:col-span-5 lg:pt-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => goToCategory(selectedProduct.category)}
                  className="eyebrow rounded-full border border-brand/30 bg-brand-tint px-2.5 py-1 text-[10px] text-brand-deep transition-colors hover:border-brand hover:bg-white"
                  aria-label={`Voir tous les produits : ${selectedProduct.category}`}
                >
                  {selectedProduct.category}
                </button>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium tracking-wider uppercase ${
                    inStock ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${inStock ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  {inStock ? 'En stock' : 'Rupture'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleShare}
                aria-label={linkCopied ? 'Lien copié' : 'Partager ce produit'}
                className="inline-flex h-9 min-w-9 items-center justify-center gap-2 rounded-full border border-line bg-white px-2.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand-deep sm:px-3"
              >
                {linkCopied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
                <span className="hidden sm:inline">{linkCopied ? 'Lien copié' : 'Partager'}</span>
              </button>
            </div>

            <h1 className="wide mt-4 text-[1.75rem] leading-[1.1] font-extrabold tracking-tight text-ink sm:text-4xl">
              {selectedProduct.name}
            </h1>

            {hasRating && (
              <div className="mt-4 flex items-center gap-2.5">
                <Stars rating={selectedProduct.rating} size="md" />
                <span className="font-mono text-sm text-slate-500">{selectedProduct.rating.toLocaleString('fr-FR')}/5</span>
              </div>
            )}

            {/* Prix */}
            <div className="mt-6 rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow text-[10px] text-slate-500">Prix unitaire</p>
                  <Price
                    value={selectedProduct.price}
                    className={`display mt-1 block text-[2.4rem] leading-none sm:text-5xl ${discount ? 'text-rose-700' : 'text-ink'}`}
                    currencyClassName="text-brand-deep"
                  />
                  {discount && (
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                      <OldPrice value={discount.oldPrice} className="font-medium" />
                      <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold text-white tabular-nums">-{discount.percent} %</span>
                      <span className="font-semibold text-rose-700">Vous économisez {discount.saving.toLocaleString('fr-FR')} FCFA</span>
                    </p>
                  )}
                </div>
                {lowStock && (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                    Plus que {stock} en stock
                  </span>
                )}
              </div>

              {inStock ? (
                <>
                  {/* Quantité */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                    <div className="flex items-center gap-3">
                      <span id="qty-label" className="text-sm font-semibold text-ink">
                        Quantité
                      </span>
                      <div className="flex items-center rounded-full border border-line bg-paper" role="group" aria-labelledby="qty-label">
                        <button
                          type="button"
                          onClick={() => changeQuantity(quantity - 1)}
                          disabled={quantity <= 1}
                          aria-label="Diminuer la quantité"
                          className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-white disabled:opacity-35"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={maxQuantity}
                          value={quantity}
                          onChange={(e) => changeQuantity(Number(e.target.value))}
                          aria-label="Quantité"
                          className="w-12 [appearance:textfield] bg-transparent text-center font-mono text-base font-semibold text-ink outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                        <button
                          type="button"
                          onClick={() => changeQuantity(quantity + 1)}
                          disabled={quantity >= maxQuantity}
                          aria-label="Augmenter la quantité"
                          className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-white disabled:opacity-35"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    {quantity > 1 && (
                      <p className="text-sm text-slate-500" aria-live="polite">
                        Total : <Price value={total} className="font-bold text-ink" />
                      </p>
                    )}
                  </div>

                  {/* Actions — desktop & tablette */}
                  <div className="mt-5 hidden gap-3 sm:grid sm:grid-cols-2">
                    <button type="button" onClick={() => handleAddToCart()} className="btn btn-primary btn-lg">
                      <ShoppingCart className="h-5 w-5 shrink-0" />
                      Ajouter au panier
                    </button>
                    <button type="button" onClick={handleOrderClick} className="btn btn-ink btn-lg">
                      <ShoppingBag className="h-5 w-5 shrink-0" />
                      Commander
                    </button>
                  </div>
                </>
              ) : (
                <p className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
                  Ce produit est momentanément en rupture de stock. Écrivez-nous sur WhatsApp pour savoir quand il sera de retour.
                </p>
              )}

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-lg mt-3 w-full bg-[#25D366] text-ink hover:bg-[#1ebe5b]"
              >
                <WhatsAppIcon className="h-5 w-5 shrink-0" />
                {inStock ? 'Commander sur WhatsApp' : 'Demander la disponibilité'}
              </a>
            </div>

            {/* Description */}
            {selectedProduct.description && (
              <section className="mt-8" aria-labelledby="desc-title">
                <h2 id="desc-title" className="eyebrow text-slate-500">
                  Description
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line text-slate-700">{selectedProduct.description}</p>
              </section>
            )}

            {/* Caractéristiques */}
            <section className="mt-8" aria-labelledby="details-title">
              <h2 id="details-title" className="eyebrow text-slate-500">
                Informations
              </h2>
              <dl className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
                {details.map(({ label, value, icon: Icon }) => (
                  <div key={label} className="flex items-center gap-3 px-4 py-3.5 text-sm">
                    <dt className="flex w-36 shrink-0 items-center gap-3 text-slate-500">
                      <Icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                      {label}
                    </dt>
                    <dd className="min-w-0 font-medium text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Comment commander */}
            <section className="mt-8 rounded-2xl border border-brand/20 bg-brand-tint/60 p-5" aria-labelledby="help-title">
              <h2 id="help-title" className="text-[15px] font-bold text-ink">
                Besoin d'un conseil avant d'acheter ?
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
                  <span>
                    Appelez-nous au{' '}
                    <a href="tel:+221776981453" className="font-semibold whitespace-nowrap text-ink underline-offset-4 hover:underline">
                      {PHONE_DISPLAY}
                    </a>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
                  <span>Lundi - Samedi : 8h - 18h</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
                  <span>Après votre commande, nous vous contactons pour la confirmer.</span>
                </li>
              </ul>
            </section>
          </div>
        </div>

        {/* Produits similaires */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 sm:mt-24" aria-labelledby="related-title">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow text-brand-deep">Dans la même catégorie</p>
                <h2 id="related-title" className="display mt-2 text-2xl text-ink sm:text-3xl">
                  Produits similaires
                </h2>
              </div>
              <button
                type="button"
                onClick={() => goToCategory(selectedProduct.category)}
                className="group inline-flex items-center gap-2 text-sm font-semibold text-brand-deep hover:text-ink"
              >
                Voir toute la catégorie
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-4">
              {relatedProducts.map((product, i) => (
                <ProductCard
                  key={productId(product)}
                  product={product}
                  onView={(p) => navigate(`/product/${productId(p)}`)}
                  onAddToCart={(p) => handleAddToCart(p, 1)}
                  onOrder={(p) => navigate(`/product/${productId(p)}`)}
                  style={{ animationDelay: `${i * 50}ms` }}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Barre d'action collante — mobile */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_30px_-18px_rgb(18_24_38/0.4)] backdrop-blur-xl sm:hidden">
        {inStock ? (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => handleAddToCart()} aria-label="Ajouter au panier" className="btn btn-outline h-12 w-12 shrink-0 px-0">
              <ShoppingCart className="h-5 w-5" />
            </button>
            <button type="button" onClick={handleOrderClick} className="btn btn-primary h-12 flex-1">
              <ShoppingBag className="h-5 w-5 shrink-0" />
              Commander
              <span className="mx-1 h-4 w-px bg-white/40" />
              <Price value={total} className="font-bold" />
            </button>
          </div>
        ) : (
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn h-12 w-full bg-[#25D366] text-ink">
            <WhatsAppIcon className="h-5 w-5 shrink-0" />
            Demander la disponibilité
          </a>
        )}
      </div>

      {showOrderForm && selectedProduct && (
        <OrderModal
          title={`Commander : ${selectedProduct.name}`}
          summary={
            <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-3">
              <img src={getProductMainImage(selectedProduct)} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-sand object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{selectedProduct.name}</p>
                <p className="eyebrow mt-1 text-[10px] text-slate-500">
                  Quantité : {quantity}
                  {quantity > 1 && ` × ${selectedProduct.price.toLocaleString('fr-FR')} FCFA`}
                </p>
              </div>
              <Price value={total} className="wide text-base font-bold text-ink" currencyClassName="text-slate-500" />
            </div>
          }
          values={formData}
          onChange={handleInputChange}
          onSubmit={handleOrderSubmit}
          onClose={() => setShowOrderForm(false)}
          isSubmitting={isSubmitting}
          submitLabel="Confirmer la commande"
          submitIcon={<ShoppingBag className="h-[18px] w-[18px]" />}
          error={orderError}
        />
      )}

      {showNotification && (
        <Toast icon={<Check className="h-5 w-5" strokeWidth={2.5} />} title="Commande envoyée!" description="Nous vous contacterons prochainement" />
      )}

      {cartToast > 0 && (
        <Toast
          tone="brand"
          icon={<ShoppingCart className="h-5 w-5" />}
          title="Produit ajouté!"
          description={cartToast > 1 ? `${cartToast} articles ajoutés à votre panier` : 'Le produit a été ajouté à votre panier'}
        />
      )}
    </div>
  );
};
