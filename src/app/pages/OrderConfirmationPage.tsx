import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check, ShoppingBag, Home, PhoneCall } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle';
import type { PlacedOrder } from '../../services/orders';

export const OrderConfirmationPage = () => {
  usePageTitle('Commande confirmée');
  const navigate = useNavigate();
  // Commande transmise par la page précédente (absente si la page est ouverte directement)
  const order = (useLocation().state as { order?: PlacedOrder } | null)?.order;

  useEffect(() => {
    // Empêcher le tracking de Purchase au rechargement de la page
    // L'événement a déjà été envoyé avant la redirection
    const hasTrackedPurchase = sessionStorage.getItem('purchase_tracked');
    if (hasTrackedPurchase) {
      sessionStorage.removeItem('purchase_tracked');
    }
  }, []);

  return (
    <div className="w-full min-w-0 flex-1 px-4 pt-10 pb-20 sm:px-6 sm:pt-16 sm:pb-28">
      <div className="mx-auto max-w-xl">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-white">
          <div className="relative bg-ink px-6 pt-12 pb-10 text-center text-white sm:px-10">
            <div className="grain pointer-events-none absolute inset-0" />
            <div className="relative mx-auto flex h-20 w-20 animate-pop items-center justify-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/30 [animation-iteration-count:2]" />
              <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 shadow-[0_0_0_8px_rgb(16_185_129/0.15)]">
                <Check className="h-10 w-10" strokeWidth={3} />
              </span>
            </div>
            <p className="eyebrow relative mt-7 text-emerald-400">Commande reçue</p>
            <h1 className="display relative mt-3 text-[2.2rem] sm:text-[2.8rem]">Commande confirmée</h1>
            <p className="relative mx-auto mt-4 max-w-sm text-[15px] leading-relaxed text-white/65">
              Merci{order?.customerName ? ` ${order.customerName}` : ''} pour votre commande ! Nous avons bien reçu votre demande.
            </p>
            {order && (
              <p className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 font-mono text-sm tracking-wide">
                N° <span className="font-semibold text-white">{order.orderNumber}</span>
              </p>
            )}
          </div>
          <div className="ruler bg-ink text-white/10" />

          <div className="p-6 sm:p-10">
            {order && order.items.length > 0 && (
              <div className="mb-6 overflow-hidden rounded-2xl border border-line">
                <h2 className="eyebrow border-b border-line bg-paper px-5 py-3 text-[11px] text-slate-500">Récapitulatif</h2>
                <ul className="divide-y divide-line">
                  {order.items.map((item, i) => (
                    <li key={`${item.name}-${i}`} className="flex items-center gap-3 px-5 py-3 text-sm">
                      {item.image && <img src={item.image} alt="" className="h-11 w-11 shrink-0 rounded-lg bg-sand object-cover" />}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">{item.name}</span>
                        <span className="text-xs text-slate-500">
                          {item.quantity} × {item.price.toLocaleString('fr-FR')} FCFA
                        </span>
                      </span>
                      <span className="font-semibold whitespace-nowrap text-ink tabular-nums">
                        {(item.price * item.quantity).toLocaleString('fr-FR')} FCFA
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="flex justify-between border-t border-line bg-paper px-5 py-3.5 text-[15px] font-bold text-ink">
                  <span>Total</span>
                  <span className="tabular-nums">{order.total.toLocaleString('fr-FR')} FCFA</span>
                </p>
              </div>
            )}
            <div className="flex items-start gap-4 rounded-2xl border border-line bg-paper p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                <PhoneCall className="h-5 w-5" />
              </span>
              <div className="text-left">
                <h2 className="font-semibold text-ink">Prochaines étapes</h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  Notre équipe vous contactera très bientôt par téléphone pour confirmer les détails de votre commande et organiser la
                  livraison.
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => navigate('/products')} className="btn btn-primary btn-lg flex-1">
                <ShoppingBag className="h-5 w-5" />
                <span>Continuer mes achats</span>
              </button>
              <button type="button" onClick={() => navigate('/')} className="btn btn-outline btn-lg flex-1">
                <Home className="h-5 w-5" />
                <span>Retour à l'accueil</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
