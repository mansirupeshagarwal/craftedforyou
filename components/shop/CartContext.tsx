"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getProduct, type ProductId } from "@/lib/market/catalog";

export type CartItem = { id: ProductId; qty: number };

type CartContextValue = {
  items: CartItem[];
  open: boolean;
  count: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (id: ProductId, qty?: number) => void;
  addMany: (entries: { id: ProductId; qty?: number }[]) => void;
  setQty: (id: ProductId, qty: number) => void;
  removeItem: (id: ProductId) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "cfy-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(raw)) {
        const valid = raw.filter(
          (x): x is CartItem =>
            x && typeof x.id === "string" && !!getProduct(x.id) && typeof x.qty === "number" && x.qty > 0,
        );
        setItems(valid);
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const openCart = useCallback(() => setOpen(true), []);
  const closeCart = useCallback(() => setOpen(false), []);

  const addItem = useCallback((id: ProductId, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === id);
      if (existing) {
        return prev.map((i) => (i.id === id ? { ...i, qty: Math.min(10, i.qty + qty) } : i));
      }
      return [...prev, { id, qty: Math.min(10, Math.max(1, qty)) }];
    });
    setOpen(true);
  }, []);

  const addMany = useCallback((entries: { id: ProductId; qty?: number }[]) => {
    setItems((prev) => {
      const next = [...prev];
      for (const entry of entries) {
        const qty = Math.min(10, Math.max(1, entry.qty ?? 1));
        const idx = next.findIndex((i) => i.id === entry.id);
        if (idx >= 0) next[idx] = { ...next[idx], qty: Math.min(10, next[idx].qty + qty) };
        else next.push({ id: entry.id, qty });
      }
      return next;
    });
    setOpen(true);
  }, []);

  const setQty = useCallback((id: ProductId, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.id !== id));
    } else {
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, qty: Math.min(10, qty) } : i)));
    }
  }, []);

  const removeItem = useCallback((id: ProductId) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const count = items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <CartContext.Provider
      value={{ items, open, count, openCart, closeCart, addItem, addMany, setQty, removeItem, clear }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
