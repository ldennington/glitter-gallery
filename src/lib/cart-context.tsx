"use client";

import { createContext, useContext, useReducer, useEffect, useCallback, useMemo, type ReactNode } from "react";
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
const AddToCartContext = createContext<CartContextType["addItem"] | undefined>(undefined);

const STORAGE_KEY = "glitter-gallery-cart";
interface CartState {
  items: CartItem[];
  promo: PromoDetails | null;
}

type CartAction =
  | { type: "restore"; cart: CartState }
  | { type: "add"; product: Omit<CartItem, "quantity"> }
  | { type: "remove"; id: string }
  | { type: "quantity"; id: string; quantity: number }
  | { type: "clear" }
  | { type: "promo"; promo: PromoDetails | null };

const emptyCart: CartState = { items: [], promo: null };

function cartReducer(
  state: CartState & { restored: boolean },
  action: CartAction
): CartState & { restored: boolean } {
  switch (action.type) {
    case "restore":
      return { ...action.cart, restored: true };
    case "add": {
      const existing = state.items.some((item) => item.id === action.product.id);
      return {
        ...state,
        items: existing
          ? state.items.map((item) =>
              item.id === action.product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            )
          : [...state.items, { ...action.product, quantity: 1 }],
      };
    }
    case "remove":
      return { ...state, items: state.items.filter((item) => item.id !== action.id) };
    case "quantity":
      return {
        ...state,
        items: action.quantity <= 0
          ? state.items.filter((item) => item.id !== action.id)
          : state.items.map((item) =>
              item.id === action.id ? { ...item, quantity: action.quantity } : item
            ),
      };
    case "clear":
      return { ...emptyCart, restored: state.restored };
    case "promo":
      return { ...state, promo: action.promo };
  }
}

function isCartState(value: unknown): value is CartState {
  if (typeof value !== "object" || value === null) return false;
  if (!("items" in value) || !Array.isArray(value.items) || !("promo" in value)) {
    return false;
  }
  const validItems = value.items.every(
    (item: unknown) =>
      typeof item === "object" && item !== null &&
      "id" in item && typeof item.id === "string" &&
      "name" in item && typeof item.name === "string" &&
      "image" in item && typeof item.image === "string" &&
      "price" in item && typeof item.price === "number" &&
      Number.isFinite(item.price) && item.price >= 0 &&
      "quantity" in item && typeof item.quantity === "number" &&
      Number.isSafeInteger(item.quantity) && item.quantity > 0
  );
  const promo = value.promo;
  return validItems && (
    promo === null ||
    (typeof promo === "object" &&
      "code" in promo && typeof promo.code === "string" &&
      "description" in promo && typeof promo.description === "string" &&
      "discountType" in promo &&
      (promo.discountType === "PERCENT" || promo.discountType === "FIXED") &&
      "discountValue" in promo && typeof promo.discountValue === "number" &&
      Number.isFinite(promo.discountValue) && promo.discountValue >= 0 &&
      "minSubtotal" in promo &&
      (promo.minSubtotal === null ||
        (typeof promo.minSubtotal === "number" &&
          Number.isFinite(promo.minSubtotal) && promo.minSubtotal >= 0)))
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [{ items, promo, restored }, dispatch] = useReducer(cartReducer, {
    ...emptyCart,
    restored: false,
  });

  useEffect(() => {
    let cart = emptyCart;
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        const parsed: unknown = JSON.parse(saved);
        if (!isCartState(parsed)) throw new Error("Invalid saved cart");
        cart = parsed;
      }
    } catch (error) {
      console.error("Unable to restore the saved cart.", error);
    }
    dispatch({ type: "restore", cart });
  }, []);

  useEffect(() => {
    // Do not overwrite the saved cart with the server's empty initial state.
    if (!restored) return;
    try {
      if (items.length === 0 && promo === null) {
        sessionStorage.removeItem(STORAGE_KEY);
      } else {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ items, promo }));
      }
    } catch (error) {
      console.error("Unable to save the cart for navigation.", error);
    }
  }, [items, promo, restored]);

  const addItem = useCallback((product: Omit<CartItem, "quantity">) => {
    dispatch({ type: "add", product });
  }, []);

  const removeItem = useCallback((id: string) => {
    dispatch({ type: "remove", id });
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    dispatch({ type: "quantity", id, quantity });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: "clear" });
  }, []);

  const applyPromo = useCallback((details: PromoDetails) => {
    dispatch({ type: "promo", promo: details });
  }, []);

  const removePromo = useCallback(() => {
    dispatch({ type: "promo", promo: null });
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

  return (
    <AddToCartContext value={addItem}>
      <CartContext value={value}>{children}</CartContext>
    </AddToCartContext>
  );
}

export function useAddToCart() {
  const addItem = useContext(AddToCartContext);
  if (!addItem) {
    throw new Error("useAddToCart must be used within a CartProvider");
  }
  return addItem;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
