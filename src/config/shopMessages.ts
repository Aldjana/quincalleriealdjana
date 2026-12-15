import emailjs from '@emailjs/browser';
import { EMAILJS_CONFIG } from './emailjs';

/**
 * Envoi des messages du site (contact, avis, newsletter) à la boutique par e-mail.
 * Réutilise le modèle EmailJS existant des commandes : le type de message est indiqué
 * clairement en tête des « détails » pour ne pas le confondre avec une commande.
 */

const COOLDOWN_MS = 30_000;
const lastSent: Record<string, number> = {};

export class ShopMessageError extends Error {}

interface ShopMessage {
  /** Identifiant du formulaire (anti-envois répétés) */
  kind: 'contact' | 'newsletter';
  /** Titre affiché en tête de l'e-mail, ex. « MESSAGE DE CONTACT » */
  label: string;
  name: string;
  phone?: string;
  address?: string;
  details: string;
  /** Champ piège invisible : rempli uniquement par les robots */
  honeypot?: string;
}

export async function sendShopMessage({ kind, label, name, phone = '—', address = '—', details, honeypot }: ShopMessage) {
  // Robot détecté : on fait comme si tout allait bien, sans rien envoyer
  if (honeypot) return;

  const now = Date.now();
  if (lastSent[kind] && now - lastSent[kind] < COOLDOWN_MS) {
    throw new ShopMessageError('Votre message vient déjà d’être envoyé. Merci de patienter quelques secondes avant de recommencer.');
  }

  await emailjs.send(
    EMAILJS_CONFIG.SERVICE_ID,
    EMAILJS_CONFIG.TEMPLATE_ID,
    {
      customer_name: name,
      customer_phone: phone,
      customer_address: address,
      order_details: `📩 ${label} (ce n’est pas une commande)\n\n${details}`,
      total_amount: '—',
      order_date: new Date().toLocaleDateString('fr-FR'),
      to_email: EMAILJS_CONFIG.TO_EMAIL,
    },
    EMAILJS_CONFIG.PUBLIC_KEY
  );

  lastSent[kind] = now;
}
