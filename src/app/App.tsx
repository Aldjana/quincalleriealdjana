import { useState, useEffect, lazy, Suspense, type ReactNode } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { productsAPI, type Product } from '../config/api';
import { initMetaPixel, metaPixelEvents } from '../config/metaPixel';

// Import des composants
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { CategoriesSection } from './components/CategoriesSection';
import { ProductsSection } from './components/ProductsSection';
import { PromoBanner } from './components/PromoBanner';
import { TestimonialsSection } from './components/TestimonialsSection';
import { Footer } from './components/Footer';

// Import des pages

// Pages secondaires chargées à la demande : l'accueil s'affiche plus vite
const loadProductsPage = () => import('./pages/ProductsPage');
const loadProductDetailPage = () => import('./pages/ProductDetailPage');
const loadCartPage = () => import('./pages/CartPage');
const loadContactPage = () => import('./pages/ContactPage');
const ProductsPage = lazy(() => loadProductsPage().then((m) => ({ default: m.ProductsPage })));
const ProductDetailPage = lazy(() => loadProductDetailPage().then((m) => ({ default: m.ProductDetailPage })));
const CartPage = lazy(() => loadCartPage().then((m) => ({ default: m.CartPage })));
const ContactPage = lazy(() => loadContactPage().then((m) => ({ default: m.ContactPage })));
const OrderConfirmationPage = lazy(() => import('./pages/OrderConfirmationPage').then((m) => ({ default: m.OrderConfirmationPage })));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

/** Précharge les pages les plus visitées quand le navigateur est inactif. */
function prefetchPages() {
  const run = () => {
    loadProductsPage();
    loadProductDetailPage();
    loadCartPage();
    loadContactPage();
  };
  const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 4000 });
  else window.setTimeout(run, 2500);
}
import { usePageTitle } from './hooks/usePageTitle';
import { CartProvider } from './context/CartContext';
import { PageLoader } from './components/ui/primitives';

interface AppLayoutProps {
  children: ReactNode;
  mainClass?: string;
  showFooter?: boolean;
}

function AppLayout({
  children,
  mainClass = 'bg-paper',
  showFooter = false,
}: AppLayoutProps) {
  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-clip bg-paper">
      <Header />
      <main
        className={`w-full min-w-0 flex-1 pt-[calc(6rem+env(safe-area-inset-top))] sm:pt-[calc(6.75rem+env(safe-area-inset-top))] ${mainClass}`}
      >
        {children}
      </main>
      {showFooter && <Footer />}
    </div>
  );
}

// Remonte en haut de page à chaque changement de route
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function HomePage() {
  usePageTitle('', 'Quincaillerie Aldjana à Dakar : outillage, perceuses, postes à souder et matériaux de construction. Livraison 24h Express au Sénégal.');
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadProducts = async () => {
      // 1. Charger d'abord le cache immédiatement
      const cachedProducts = localStorage.getItem('cached_products');
      if (cachedProducts) {
        try {
          const parsed = JSON.parse(cachedProducts);
          setProducts(parsed);
          setIsLoading(false);
        } catch (e) {
          console.error('Erreur lecture cache:', e);
        }
      }

      // 2. Charger les données fraîches en arrière-plan
      try {
        const data = await productsAPI.getAll();
        setProducts(data);
        localStorage.setItem('cached_products', JSON.stringify(data));
        setIsLoading(false);
      } catch (error) {
        console.error('Erreur au chargement des produits :', error);
        // Si erreur et pas de cache, on reste en loading
        if (!cachedProducts) {
          setIsLoading(false);
        }
      }
    };

    loadProducts();
  }, []);

  return (
    <>
      <HeroSection products={products} />
      <CategoriesSection products={products} isLoading={isLoading} />
      <PromoBanner products={products} />
      <ProductsSection allProducts={products} isLoading={isLoading} />
      <TestimonialsSection />
    </>
  );
}

export default function App() {
  const location = useLocation();
  const showFooter = !['/products', '/product', '/cart', '/order-confirmation'].some(path => location.pathname.startsWith(path));
  const mainClass = 'bg-paper';

  // Initialiser Meta Pixel au montage du composant
  useEffect(() => {
    initMetaPixel();
    if (document.readyState === 'complete') prefetchPages();
    else window.addEventListener('load', prefetchPages, { once: true });
  }, []);

  // Meta Pixel : clics vers WhatsApp et le téléphone, où qu'ils soient sur le site
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('a[href]');
      const href = link?.getAttribute('href') ?? '';
      if (href.startsWith('https://wa.me/') || href.startsWith('tel:')) metaPixelEvents.contact();
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Tracker PageView à chaque changement de route
  useEffect(() => {
    metaPixelEvents.pageView();
  }, [location.pathname]);

  return (
    <CartProvider>
      <ScrollToTop />
      <AppLayout mainClass={mainClass} showFooter={showFooter}>
        <Suspense fallback={<PageLoader label="Chargement..." />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/product/:id" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/order-confirmation" element={<OrderConfirmationPage />} />
          <Route path="/confidentialite" element={<PrivacyPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </AppLayout>
    </CartProvider>
  );
}
