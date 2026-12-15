import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, PackageOpen } from 'lucide-react';
import { type Product } from '../../config/api';
import { useCart } from '../context/CartContext';
import { ProductCard } from './ui/ProductCard';
import { ProductGridSkeleton, SectionHeading, Toast } from './ui/primitives';

interface ProductsSectionProps {
  allProducts: Product[];
  /** Produits encore en cours de chargement : affiche des cartes squelettes */
  isLoading?: boolean;
}

export const ProductsSection = ({ allProducts, isLoading = false }: ProductsSectionProps) => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [showCartNotification, setShowCartNotification] = useState(false);

  const handleAddToCart = (product: Product) => {
    addToCart(product);
    setShowCartNotification(true);
    setTimeout(() => setShowCartNotification(false), 2000);
  };

  const viewProductDetail = (product: Product) => {
    const productId = product._id || product.id;
    navigate(`/product/${productId}`);
  };

  const products = allProducts.slice(0, 8);

  return (
    <section className="defer-render bg-paper py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Sélection"
          title="Produits populaires"
          description="Outils professionnels choisis pour leur fiabilité et leur rapport qualité-prix."
          action={
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="btn btn-outline group rounded-full"
            >
              Tout le catalogue
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          }
        />

        {products.length === 0 && isLoading ? (
          <div className="mt-10 sm:mt-14" role="status" aria-label="Chargement des produits">
            <ProductGridSkeleton count={4} />
          </div>
        ) : products.length === 0 ? (
          <div className="mt-12 flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-paper px-6 py-16 text-center">
            <PackageOpen className="h-10 w-10 text-slate-400" strokeWidth={1.5} />
            <p className="mt-4 font-semibold text-ink">Aucun produit disponible pour le moment</p>
            <p className="mt-1 text-sm text-slate-500">Revenez bientôt ou contactez-nous pour une demande spécifique.</p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-6 sm:mt-14 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, i) => (
              <ProductCard
                key={product._id || product.id}
                product={product}
                onView={viewProductDetail}
                onAddToCart={handleAddToCart}
                onOrder={viewProductDetail}
                inStockLabel="Dispo"
                style={{ animationDelay: `${Math.min(i, 7) * 50}ms` }}
              />
            ))}
          </div>
        )}
      </div>

      {showCartNotification && (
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
