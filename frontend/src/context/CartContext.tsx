"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { Check, ShoppingBag, ArrowRight } from "lucide-react";

export interface CartItem {
  id: string; // generated key
  productId: string;
  variantId?: string;
  productName: string;
  variantName?: string;
  pricePaise: number;
  quantity: number;
  imageUrl: string;
  fulfilmentType: "READY_STOCK" | "MADE_TO_ORDER" | "CUSTOM_ONLY";
  personalisation?: Record<string, string>;
  preparationDays?: number;
}

interface FlyingItem {
  key: number;
  imageUrl: string;
  startX: number;
  startY: number;
  deltaX: number;
  deltaY: number;
}

interface CartToast {
  key: number;
  productName: string;
  imageUrl: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "id">, sourceEl?: HTMLElement | null) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  subtotalPaise: number;
  itemCount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  cartBounceKey: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [flyingItems, setFlyingItems] = useState<FlyingItem[]>([]);
  const [cartBounceKey, setCartBounceKey] = useState(0);
  const [toast, setToast] = useState<CartToast | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("bloomcraft_cart");
      if (saved) {
        setItems(JSON.parse(saved));
      }
    } catch {
      // ignore
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage on change
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem("bloomcraft_cart", JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, isLoaded]);

  const triggerFlyAnimation = (imageUrl: string, productName: string, sourceEl?: HTMLElement | null) => {
    if (typeof window === "undefined") return;

    const cartBtn = document.getElementById("header-cart-button");
    const animKey = Date.now() + Math.random();

    if (sourceEl && cartBtn) {
      const srcRect = sourceEl.getBoundingClientRect();
      const dstRect = cartBtn.getBoundingClientRect();

      const startX = srcRect.left + srcRect.width / 2 - 28;
      const startY = srcRect.top + srcRect.height / 2 - 28;
      const endX = dstRect.left + dstRect.width / 2 - 28;
      const endY = dstRect.top + dstRect.height / 2 - 28;

      const flying: FlyingItem = {
        key: animKey,
        imageUrl,
        startX,
        startY,
        deltaX: endX - startX,
        deltaY: endY - startY,
      };

      setFlyingItems((prev) => [...prev, flying]);

      // Trigger bounce on header cart icon right as the item lands
      setTimeout(() => {
        setCartBounceKey((k) => k + 1);
      }, 520);

      // Remove flying element after animation finishes
      setTimeout(() => {
        setFlyingItems((prev) => prev.filter((f) => f.key !== animKey));
      }, 720);
    } else {
      // Even without a source button element, bounce the cart icon
      setCartBounceKey((k) => k + 1);
    }

    // Show sleek floating toast with quick "View Cart" trigger
    setToast({ key: animKey, productName, imageUrl });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  };

  const addItem = (newItem: Omit<CartItem, "id">, sourceEl?: HTMLElement | null) => {
    const id = `${newItem.productId}-${newItem.variantId || "base"}-${JSON.stringify(newItem.personalisation || {})}`;
    setItems((prev) => {
      const existing = prev.find((item) => item.id === id);
      if (existing) {
        return prev.map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + newItem.quantity } : item
        );
      }
      return [...prev, { ...newItem, id }];
    });

    triggerFlyAnimation(newItem.imageUrl, newItem.productName, sourceEl);
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(id);
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const subtotalPaise = items.reduce(
    (acc, item) => acc + item.pricePaise * item.quantity,
    0
  );

  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        subtotalPaise,
        itemCount,
        isCartOpen,
        setIsCartOpen,
        cartBounceKey,
      }}
    >
      {children}

      {/* Flying Product Thumbnail Overlay */}
      {flyingItems.map((item) => (
        <div
          key={item.key}
          className="fixed z-[100] pointer-events-none w-14 h-14 rounded-full overflow-hidden border-2 border-[#A64D78] shadow-xl bg-white animate-cart-fly flex items-center justify-center"
          style={
            {
              left: `${item.startX}px`,
              top: `${item.startY}px`,
              "--fly-x": `${item.deltaX}px`,
              "--fly-y": `${item.deltaY}px`,
            } as React.CSSProperties
          }
        >
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt=""
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-2xl">🌸</span>
          )}
        </div>
      ))}

      {/* Floating Add-to-Cart Toast */}
      {toast && !isCartOpen && (
        <div
          key={toast.key}
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-[90] w-[calc(100%-2rem)] max-w-sm bg-[#43243F] text-white px-4 py-3 rounded-2xl shadow-2xl border border-[#A64D78]/40 flex items-center justify-between gap-3 animate-toast-slide-up"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full overflow-hidden bg-[#F6E4EC] shrink-0 border border-white/30 flex items-center justify-center relative">
              {toast.imageUrl ? (
                <img src={toast.imageUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <ShoppingBag className="w-4 h-4 text-[#704568]" />
              )}
              <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#28734D] text-white flex items-center justify-center">
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#F6E4EC]">
                Added to Cart
              </p>
              <p className="text-xs text-white/90 truncate">{toast.productName}</p>
            </div>
          </div>

          <button
            onClick={() => {
              setToast(null);
              setIsCartOpen(true);
            }}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-[#43243F] hover:bg-[#F6E4EC] text-xs font-bold transition cursor-pointer"
          >
            <span>View</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
