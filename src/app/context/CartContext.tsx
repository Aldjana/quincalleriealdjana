import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { type Product } from '../../config/api';
import { metaPixelEvents } from '../../config/metaPixel';

interface CartItem extends Product {
  quantity: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string | number) => void;
  updateQuantity: (productId: string | number, quantity: number) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

// Le panier est conservé dans le navigateur : il survit à un rechargement de page
const CART_STORAGE_KEY = 'aldjana_cart';

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : [];
    return Array.isArray(data)
      ? data.filter((i) => i && typeof i.name === 'string' && typeof i.price === 'number' && Number(i.quantity) > 0)
      : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      /* stockage plein ou désactivé : le panier reste en mémoire */
    }
  }, [cart]);

  // Synchronise le panier entre plusieurs onglets ouverts
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_STORAGE_KEY) setCart(loadCart());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addToCart = (product: Product, quantity = 1) => {
    const qty = Math.max(1, Math.floor(quantity) || 1);
    setCart((prev) => {
      const productId = product._id || product.id;
      const existing = prev.find((item) => (item._id || item.id) === productId);
      if (existing) {
        // Tracker AddToCart pour produit existant (augmentation quantité)
        const productIdStr = String(productId);
        metaPixelEvents.addToCart(product.name, productIdStr, product.price, qty);
        
        return prev.map((item) =>
          (item._id || item.id) === productId ? { ...item, quantity: item.quantity + qty } : item
        );
      }

      // Tracker AddToCart pour nouveau produit
      const productIdStr = String(productId);
      metaPixelEvents.addToCart(product.name, productIdStr, product.price, qty);

      return [...prev, { ...product, quantity: qty }];
    });
  };

  const removeFromCart = (productId: string | number) => {
    setCart((prev) => prev.filter((item) => (item._id || item.id) !== productId));
  };

  const updateQuantity = (productId: string | number, quantity: number) => {
    setCart((prev) => {
      if (quantity < 1) {
        return prev.filter((item) => (item._id || item.id) !== productId);
      }

      return prev.map((item) =>
        (item._id || item.id) === productId ? { ...item, quantity } : item
      );
    });
  };

  const clearCart = () => {
    setCart([]);
  };

  const getTotalItems = () => cart.reduce((total, item) => total + item.quantity, 0);

  const getTotalPrice = () => cart.reduce((total, item) => total + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getTotalItems,
        getTotalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
