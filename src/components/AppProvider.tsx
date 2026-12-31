"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { translations } from "@/lib/i18n";
import type { CartItem, Locale } from "@/lib/types";

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData: string;
        initDataUnsafe?: {
          user?: {
            id: number;
            first_name: string;
            last_name?: string;
            username?: string;
          };
        };
        ready: () => void;
        expand: () => void;
        setHeaderColor?: (color: string) => void;
        HapticFeedback?: {
          impactOccurred: (style: "light" | "medium" | "heavy") => void;
          notificationOccurred: (type: "success" | "warning" | "error") => void;
        };
      };
    };
  }
}

interface AppContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (typeof translations)[Locale];
  initData: string;
  tgUserName: string | null;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (item: CartItem) => void;
  updateQty: (variantId: string, qty: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  apiFetch: (input: string, init?: RequestInit) => Promise<Response>;
  haptic: (type?: "light" | "medium" | "success" | "error") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const CART_KEY = "txl_cart_v1";
const LOCALE_KEY = "txl_locale_v1";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("km");
  const [initData, setInitData] = useState("");
  const [tgUserName, setTgUserName] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedLocale = localStorage.getItem(LOCALE_KEY);
      if (savedLocale === "km" || savedLocale === "en") {
        setLocaleState(savedLocale);
      }
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as CartItem[];
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // Ignore storage errors
    }

    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      tg.setHeaderColor?.("#faf8f5");
      setInitData(tg.initData ?? "");
      const u = tg.initDataUnsafe?.user;
      if (u) {
        setTgUserName([u.first_name, u.last_name].filter(Boolean).join(" "));
      }
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore quota errors
    }
  }, [cart, hydrated]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(LOCALE_KEY, next);
    } catch {
      // Ignore
    }
  }, []);

  const haptic = useCallback((type: "light" | "medium" | "success" | "error" = "light") => {
    const hf = window.Telegram?.WebApp?.HapticFeedback;
    if (!hf) return;
    if (type === "success" || type === "error") {
      hf.notificationOccurred(type);
    } else {
      hf.impactOccurred(type);
    }
  }, []);

  const addToCart = useCallback(
    (incoming: CartItem) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.variantId === incoming.variantId);
        if (existing) {
          return prev.map((i) =>
            i.variantId === incoming.variantId
              ? { ...i, qty: Math.min(i.maxStock, i.qty + incoming.qty) }
              : i
          );
        }
        return [...prev, { ...incoming, qty: Math.min(incoming.maxStock, incoming.qty) }];
      });
      haptic("success");
    },
    [haptic]
  );

  const updateQty = useCallback((variantId: string, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) return prev.filter((i) => i.variantId !== variantId);
      return prev.map((i) =>
        i.variantId === variantId ? { ...i, qty: Math.min(i.maxStock, qty) } : i
      );
    });
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const apiFetch = useCallback(
    (input: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (initData) {
        headers.set("x-telegram-init-data", initData);
      }
      return fetch(input, { ...init, headers });
    },
    [initData]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceUsd * item.qty, 0),
    [cart]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      locale,
      setLocale,
      t: translations[locale],
      initData,
      tgUserName,
      cart,
      cartCount,
      cartSubtotal,
      addToCart,
      updateQty,
      removeFromCart,
      clearCart,
      apiFetch,
      haptic,
    }),
    [
      locale,
      setLocale,
      initData,
      tgUserName,
      cart,
      cartCount,
      cartSubtotal,
      addToCart,
      updateQty,
      removeFromCart,
      clearCart,
      apiFetch,
      haptic,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
