import emailjs from '@emailjs/browser';
import { EMAILJS_CONFIG } from '../config/emailjs';
import { metaPixelEvents } from '../config/metaPixel';
import { ApiError, ordersAPI, type Product } from '../config/api';

export interface CustomerInfo {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
}

export interface OrderLine {
  product: Product;
  quantity: number;
}

export interface PlacedOrder {
  orderNumber: string;
  total: number;
  items: { name: string; price: number; quantity: number; image?: string }[];
  customerName: string;
  /** true = enregistrée sur le serveur, visible dans l'admin */
  savedInAdmin: boolean;
}

/** Commande refusée par le serveur (téléphone invalide, produit plus disponible…) : message à montrer au client. */
export class OrderRejectedError extends Error {}

const productId = (p: Product) => String(p._id ?? p.id ?? '');
const fcfa = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;

/**
 * 1. Enregistre la commande sur le serveur (prix relus en base) → visible dans l'admin
 * 2. Envoie l'email de notification à la boutique (EmailJS)
 * 3. Enregistre l'achat dans Meta Pixel
 * Si le serveur est injoignable, l'email suffit : une commande n'est jamais perdue.
 */
export async function submitOrder(customer: CustomerInfo, lines: OrderLine[]): Promise<PlacedOrder> {
  const name = customer.customerName.trim();
  const phone = customer.customerPhone.trim();
  const address = customer.customerAddress.trim();
  let placed: PlacedOrder | null = null;

  try {
    const saved = await ordersAPI.create({
      customer: { name, phone, address },
      items: lines.map(({ product, quantity }) => ({ productId: productId(product), quantity })),
    });
    placed = { orderNumber: saved.orderNumber, total: saved.total, items: saved.items, customerName: name, savedInAdmin: true };
  } catch (error) {
    // Données refusées (4xx hors limite anti-spam) : le client doit corriger, rien n'est envoyé
    if (error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 429) {
      throw new OrderRejectedError(error.message);
    }
    console.warn('Commande non enregistrée sur le serveur, envoi par email uniquement :', error);
  }

  if (!placed) {
    const items = lines.map(({ product, quantity }) => ({
      name: product.name,
      price: product.price,
      quantity,
      image: product.image,
    }));
    placed = {
      orderNumber: `CMD-${Date.now().toString(36).toUpperCase()}`,
      total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
      items,
      customerName: name,
      savedInAdmin: false,
    };
  }

  const orderDetails = placed.items
    .map((item) => `${item.name} - Quantité: ${item.quantity} - Prix: ${fcfa(item.price)} - Total: ${fcfa(item.price * item.quantity)}`)
    .join('\n');

  try {
    await emailjs.send(
      EMAILJS_CONFIG.SERVICE_ID,
      EMAILJS_CONFIG.TEMPLATE_ID,
      {
        order_id: placed.orderNumber,
        customer_name: name,
        customer_phone: phone,
        customer_address: address,
        order_details: `Commande ${placed.orderNumber}\n${orderDetails}`,
        total_amount: placed.total.toLocaleString('fr-FR'),
        order_date: new Date().toLocaleDateString('fr-FR'),
        to_email: EMAILJS_CONFIG.TO_EMAIL,
      },
      EMAILJS_CONFIG.PUBLIC_KEY
    );
  } catch (error) {
    // Ni serveur ni email : la commande serait perdue, on prévient le client
    if (!placed.savedInAdmin) throw error;
    console.warn('Email de commande non envoyé (commande bien enregistrée) :', error);
  }

  // Évite un second « Purchase » si la page de confirmation est rechargée
  sessionStorage.setItem('purchase_tracked', 'true');
  metaPixelEvents.purchase(placed.total, placed.orderNumber);

  return placed;
}
