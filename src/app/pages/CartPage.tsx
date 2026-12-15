import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, Plus, Minus, Trash2, ArrowLeft, ArrowRight, CreditCard, Check, Info } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { EMAILJS_CONFIG } from '../../config/emailjs';
import { metaPixelEvents } from '../../config/metaPixel';
import { productsAPI, ProductNotFoundError } from '../../config/api';
import { useCart } from '../context/CartContext';
import { OrderModal } from '../components/ui/OrderModal';
import { Price, Toast } from '../components/ui/primitives';
import { usePageTitle } from '../hooks/usePageTitle';

export const CartPage = () => {
  usePageTitle('Mon panier');
  const navigate = useNavigate();
  const { cart, removeFromCart, updateQuantity, clearCart, getTotalPrice } = useCart();
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [removedNames, setRemovedNames] = useState<string[]>([]);

  // Retire du panier les produits que l'admin a masqués ou supprimés depuis leur ajout
  useEffect(() => {
    let cancelled = false;
    const items = cart.filter((item) => item._id || item.id != null);
    if (items.length === 0) return;
    Promise.all(
      items.map((item) =>
        productsAPI
          .getById(String(item._id ?? item.id))
          .then(() => null)
          .catch((err) => (err instanceof ProductNotFoundError ? item : null))
      )
    ).then((results) => {
      if (cancelled) return;
      const gone = results.filter((r): r is (typeof items)[number] => r !== null);
      if (gone.length === 0) return;
      gone.forEach((item) => removeFromCart((item._id ?? item.id) as string | number));
      setRemovedNames(gone.map((item) => item.name));
    });
    return () => {
      cancelled = true;
    };
    // Vérification unique à l'ouverture du panier
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    customerAddress: ''
  });

  const handleOrderClick = () => {
    setFormData({
      customerName: '',
      customerPhone: '',
      customerAddress: ''
    });
    setOrderError('');
    setShowOrderForm(true);
    
    // Tracker InitiateCheckout
    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    metaPixelEvents.initiateCheckout(getTotalPrice(), totalItems);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setOrderError('');
    
    try {
      // Générer un ID de commande unique pour la déduplication
      const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Préparer les détails de la commande pour l'email
      const orderDetails = cart.map(item => 
        `${item.name} - Quantité: ${item.quantity} - Prix: ${item.price.toLocaleString()} FCFA - Total: ${(item.price * item.quantity).toLocaleString()} FCFA`
      ).join('\n');
      
      const emailParams = {
        customer_name: formData.customerName,
        customer_phone: formData.customerPhone,
        customer_address: formData.customerAddress,
        order_details: orderDetails,
        total_amount: getTotalPrice().toLocaleString(),
        order_date: new Date().toLocaleDateString('fr-FR'),
        to_email: EMAILJS_CONFIG.TO_EMAIL
      };
      
      // Envoyer l'email via EmailJS
      await emailjs.send(
        EMAILJS_CONFIG.SERVICE_ID,
        EMAILJS_CONFIG.TEMPLATE_ID,
        emailParams,
        EMAILJS_CONFIG.PUBLIC_KEY
      );
      
      // Marquer que Purchase a été tracké pour éviter les doublons
      sessionStorage.setItem('purchase_tracked', 'true');
      
      // Envoyer l'événement Purchase à Meta Pixel
      const totalAmount = getTotalPrice();
      metaPixelEvents.purchase(totalAmount, orderId);
      
      setShowNotification(true);
      setShowOrderForm(false);
      setTimeout(() => setShowNotification(false), 3000);

      clearCart();
      
      // Rediriger vers la page de confirmation
      navigate('/order-confirmation');
      
    } catch (error) {
      console.error('Erreur détaillée lors de l\'envoi de l\'email:', error);
      
      // Afficher des détails sur l'erreur
      if (error instanceof Error) {
        console.error('Message d\'erreur:', error.message);
        console.error('Stack trace:', error.stack);
      }
      
      // Vérifier si c'est une erreur EmailJS spécifique
      if (typeof error === 'object' && error !== null) {
        console.error('Détails de l\'erreur EmailJS:', JSON.stringify(error, null, 2));
      }
      
      setOrderError(`Erreur lors de l'envoi de la commande: ${error instanceof Error ? error.message : 'Erreur inconnue'}. Veuillez réessayer.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);

  return (
    <div className={`w-full min-w-0 flex-1 ${cart.length > 0 ? 'pb-32 lg:pb-24' : 'pb-16'}`}>
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14">
        <p className="eyebrow flex items-center gap-3 text-slate-500">
          <span className="h-px w-8 bg-brand" />
          Votre sélection
        </p>
        <div className="mt-4 flex items-end justify-between gap-4 border-b border-line pb-6 sm:pb-8">
          <h1 className="display text-[2.4rem] text-ink sm:text-[3.4rem]">Mon panier</h1>
          {cart.length > 0 && (
            <p className="pb-1 font-mono text-xs tracking-wide text-slate-500 uppercase sm:text-sm">
              <span className="text-ink">{totalItems}</span> article{totalItems > 1 ? 's' : ''}
            </p>
          )}
        </div>

        {removedNames.length > 0 && (
          <div role="status" className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              {removedNames.length > 1 ? 'Ces produits ne sont plus disponibles et ont été retirés de votre panier : ' : "Ce produit n'est plus disponible et a été retiré de votre panier : "}
              <strong>{removedNames.join(', ')}</strong>
            </p>
          </div>
        )}

        {cart.length === 0 ? (
          <div className="flex animate-rise flex-col items-center px-4 py-20 text-center sm:py-28">
            <div className="relative">
              <span className="flex h-24 w-24 items-center justify-center rounded-full bg-sand">
                <ShoppingBag className="h-10 w-10 text-slate-400" strokeWidth={1.5} />
              </span>
              <span className="absolute -right-1 -bottom-1 flex h-9 w-9 items-center justify-center rounded-full border-4 border-paper bg-ink font-mono text-xs text-white">
                0
              </span>
            </div>
            <h2 className="wide mt-6 text-2xl font-bold text-ink">Votre panier est vide</h2>
            <p className="mt-2 max-w-sm text-[15px] text-slate-500">Parcourez notre catalogue et ajoutez les outils dont vous avez besoin.</p>
            <button type="button" onClick={() => navigate('/products')} className="btn btn-primary btn-lg group mt-8">
              Continuer mes achats
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        ) : (
          <div className="grid gap-10 pt-2 lg:grid-cols-12 lg:gap-12">
            <ul className="divide-y divide-line lg:col-span-8">
              {cart.map((item) => {
                const itemId = item._id || item.id;
                return (
                  <li key={itemId} className="flex animate-rise gap-4 py-5 sm:gap-6 sm:py-6">
                    <button
                      type="button"
                      onClick={() => itemId !== undefined && navigate(`/product/${itemId}`)}
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-sand sm:h-32 sm:w-32"
                      aria-label={`Voir ${item.name}`}
                    >
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    </button>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="eyebrow text-[10px] text-brand-deep">{item.category}</p>
                          <h3 className="mt-1.5 line-clamp-2 text-[15px] leading-snug font-semibold text-ink sm:text-lg">{item.name}</h3>
                          <p className="mt-1 text-sm text-slate-500">
                            <Price value={item.price} /> <span className="text-slate-400">/ unité</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => itemId !== undefined && removeFromCart(itemId)}
                          aria-label="Retirer du panier"
                          className="-mt-1 -mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-[18px] w-[18px]" />
                        </button>
                      </div>

                      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                        <div className="flex items-center rounded-full border border-line bg-white p-1">
                          <button
                            type="button"
                            onClick={() => itemId !== undefined && updateQuantity(itemId, item.quantity - 1)}
                            aria-label="Diminuer la quantité"
                            className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-sand"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="w-8 text-center font-mono text-sm font-medium text-ink tabular-nums" aria-live="polite">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => itemId !== undefined && updateQuantity(itemId, item.quantity + 1)}
                            aria-label="Augmenter la quantité"
                            className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-sand"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                        <Price value={item.price * item.quantity} className="wide text-base font-bold text-ink sm:text-lg" currencyClassName="text-slate-500" />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <aside className="lg:col-span-4">
              <div className="overflow-hidden rounded-2xl bg-ink text-white lg:sticky lg:top-28">
                <div className="p-6 sm:p-7">
                  <h3 className="eyebrow text-white/50">Récapitulatif</h3>

                  <dl className="mt-6 space-y-3.5 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-white/60">Sous-total</dt>
                      <dd className="font-medium"><Price value={getTotalPrice()} /></dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-white/60">TVA</dt>
                      <dd className="font-medium"><Price value={0} /></dd>
                    </div>
                  </dl>

                  <div className="mt-6 flex items-end justify-between border-t border-white/10 pt-6">
                    <span className="text-base font-semibold">Total</span>
                    <Price value={getTotalPrice()} className="display text-[2rem] text-brand-light" currencyClassName="text-white/60" />
                  </div>

                  <div className="mt-7 space-y-2.5">
                    <button type="button" onClick={handleOrderClick} className="btn btn-primary btn-lg w-full">
                      <CreditCard className="h-5 w-5" />
                      <span>Commander</span>
                    </button>
                    <button type="button" onClick={() => navigate('/products')} className="btn btn-ghost-dark btn-lg w-full">
                      <ArrowLeft className="h-4 w-4" />
                      <span>Continuer mes achats</span>
                    </button>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      {/* Barre de commande collante — mobile */}
      {cart.length > 0 && !showOrderForm && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_30px_-18px_rgb(18_24_38/0.4)] backdrop-blur-xl lg:hidden">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 leading-tight">
              <p className="eyebrow text-[10px] text-slate-500">Total</p>
              <Price value={getTotalPrice()} className="wide text-lg font-bold text-ink" currencyClassName="text-slate-500" />
            </div>
            <button type="button" onClick={handleOrderClick} className="btn btn-primary h-12 shrink-0 px-6">
              <CreditCard className="h-5 w-5" />
              Commander
            </button>
          </div>
        </div>
      )}

      {/* Formulaire de commande */}
      {showOrderForm && (
        <OrderModal
          title="Commander votre panier"
          summary={
            <div className="flex items-center justify-between rounded-xl bg-ink px-4 py-3.5 text-white">
              <span className="text-sm text-white/70">
                Total à payer:
                <span className="ml-1.5 font-mono text-[11px] text-white/45">
                  ({totalItems} article{totalItems > 1 ? 's' : ''})
                </span>
              </span>
              <Price value={getTotalPrice()} className="wide text-lg font-bold text-brand-light" currencyClassName="text-white/60" />
            </div>
          }
          values={formData}
          onChange={handleInputChange}
          onSubmit={handleSubmitOrder}
          onClose={() => setShowOrderForm(false)}
          isSubmitting={isSubmitting}
          submitLabel="Confirmer la commande"
          submitIcon={<CreditCard className="h-[18px] w-[18px]" />}
          error={orderError}
        />
      )}

      {/* Notification */}
      {showNotification && <Toast icon={<Check className="h-5 w-5" strokeWidth={2.5} />} title="Commande envoyée!" />}
    </div>
  );
};
