"use client";

import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from "react";
import {
  evaluatePromo,
  fromCents,
  toCents,
  type PromoDetails,
  type PromoEvaluation,
} from "@/lib/promo";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  /** Promo code the shopper applied, even if the cart no longer qualifies. */
  promo: PromoDetails | null;
  /** Result of applying `promo` to the current subtotal; null when no promo. */
  promoEvaluation: PromoEvaluation | null;
  applyPromo: (promo: PromoDetails) => void;
  removePromo: () => void;
  discount: number;
  total: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [promo, setPromo] = useState<PromoDetails | null>(null);

  const addItem = useCallback((product: Omit<CartItem, "quantity">) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setPromo(null);
  }, []);

  const applyPromo = useCallback((details: PromoDetails) => {
    setPromo(details);
  }, []);

  const removePromo = useCallback(() => {
    setPromo(null);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () =>
      fromCents(
        items.reduce((sum, item) => sum + toCents(item.price) * item.quantity, 0)
      ),
    [items]
  );

  const promoEvaluation = useMemo(
    () => (promo ? evaluatePromo(promo, subtotal) : null),
    [promo, subtotal]
  );

  const discount = promoEvaluation?.discount ?? 0;
  const total = promoEvaluation?.total ?? subtotal;

  const value = useMemo(
    () => ({
      items,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      totalItems,
      subtotal,
      promo,
      promoEvaluation,
      applyPromo,
      removePromo,
      discount,
      total,
    }),
    [
      items,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      totalItems,
      subtotal,
      promo,
      promoEvaluation,
      applyPromo,
      removePromo,
      discount,
      total,
    ]
  );

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
