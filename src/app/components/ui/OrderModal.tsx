import { useEffect, type ReactNode } from 'react';
import { X, Loader2, ShieldCheck, AlertCircle, User, Phone, MapPin } from 'lucide-react';

export interface OrderFormValues {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
}

interface OrderModalProps {
  title: string;
  /** Bloc récapitulatif (produit ou panier) affiché au-dessus du formulaire */
  summary?: ReactNode;
  values: OrderFormValues;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  isSubmitting: boolean;
  submitLabel: string;
  submitIcon?: ReactNode;
  error?: string;
}

const fields = [
  { name: 'customerName', label: 'Nom complet', type: 'text', placeholder: 'Ex : Awa Ndiaye', autoComplete: 'name', icon: User },
  { name: 'customerPhone', label: 'Téléphone', type: 'tel', placeholder: 'Ex : 77 000 00 00', autoComplete: 'tel', icon: Phone },
  { name: 'customerAddress', label: 'Adresse de livraison', type: 'text', placeholder: 'Quartier, rue, repère…', autoComplete: 'street-address', icon: MapPin },
] as const;

export const OrderModal = ({
  title,
  summary,
  values,
  onChange,
  onSubmit,
  onClose,
  isSubmitting,
  submitLabel,
  submitIcon,
  error,
}: OrderModalProps) => {
  // Verrouille le défilement de la page et ferme avec Échap
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, isSubmitting]);

  return (
    <div className="fixed inset-0 z-[9999] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="order-modal-title">
      <button
        type="button"
        aria-label="Fermer"
        onClick={() => !isSubmitting && onClose()}
        className="absolute inset-0 animate-fade cursor-default bg-ink/60 backdrop-blur-[2px]"
      />

      <div className="relative z-[10000] flex max-h-[92dvh] w-full max-w-md animate-sheet flex-col overflow-hidden rounded-t-2xl bg-paper shadow-2xl sm:animate-pop sm:rounded-2xl">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 sm:hidden" />

        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-4 sm:px-7 sm:pt-7">
          <div className="min-w-0">
            <p className="eyebrow text-brand-deep">Commande express</p>
            <h2 id="order-modal-title" className="wide mt-2 text-xl leading-tight font-bold text-ink sm:text-[22px]">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Fermer le formulaire"
            className="-mt-1 -mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-sand hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-7 sm:pb-7">
          {summary && <div className="mb-5">{summary}</div>}

          <form onSubmit={onSubmit} className="space-y-4">
            {fields.map(({ name, label, type, placeholder, autoComplete, icon: Icon }) => (
              <div key={name}>
                <label htmlFor={`order-${name}`} className="field-label">
                  {label} <span className="text-brand">*</span>
                </label>
                <div className="relative">
                  <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id={`order-${name}`}
                    name={name}
                    type={type}
                    value={values[name]}
                    onChange={onChange}
                    required
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    className="field pl-10"
                  />
                </div>
              </div>
            ))}

            {error && (
              <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
              <button type="button" onClick={onClose} disabled={isSubmitting} className="btn btn-outline btn-lg sm:flex-1">
                Annuler
              </button>
              <button type="submit" disabled={isSubmitting} className="btn btn-primary btn-lg sm:flex-[1.6]">
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-[18px] w-[18px] animate-spin" />
                    <span>Envoi en cours...</span>
                  </>
                ) : (
                  <>
                    {submitIcon}
                    <span>{submitLabel}</span>
                  </>
                )}
              </button>
            </div>

            <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-xs text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Notre équipe vous rappelle pour confirmer la commande.
            </p>
            <p className="text-center text-[11px] text-slate-500">
              Vos coordonnées servent uniquement à traiter la commande.{' '}
              <a href="/confidentialite" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-ink">
                Confidentialité
              </a>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};
