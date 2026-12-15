import type { OrderStatus } from '../../config/api';

/** Libellés et couleurs des statuts de commande (palette claire de l'admin). */
export const ORDER_STATUS: Record<OrderStatus, { label: string; badge: string; dot: string }> = {
  nouvelle: { label: 'Nouvelle', badge: 'bg-amber-100 text-amber-900 ring-amber-300', dot: 'bg-amber-500' },
  confirmee: { label: 'Confirmée', badge: 'bg-brand-tint text-brand-deep ring-brand/30', dot: 'bg-brand' },
  en_livraison: { label: 'En livraison', badge: 'bg-violet-100 text-violet-800 ring-violet-300', dot: 'bg-violet-500' },
  livree: { label: 'Livrée', badge: 'bg-emerald-100 text-emerald-800 ring-emerald-300', dot: 'bg-emerald-600' },
  annulee: { label: 'Annulée', badge: 'bg-slate-100 text-slate-600 ring-slate-300', dot: 'bg-slate-400' },
};

export const ORDER_STATUS_LIST = Object.keys(ORDER_STATUS) as OrderStatus[];

export const fcfa = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Recherche sans accents ni majuscules */
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/** Numéro WhatsApp : ajoute l'indicatif du Sénégal aux numéros locaux à 9 chiffres */
export const toWhatsAppNumber = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 9 ? `221${digits}` : digits;
};
