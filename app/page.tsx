"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CartDrawer } from "@/components/CartDrawer";
import { OrderModal, type CheckoutLine } from "@/components/OrderModal";
import { ProductGrid } from "@/components/ProductGrid";
import type { Product } from "@/lib/types";

const CART_KEY = "josi_cart_v1";
const MAX_QTY = 99;

function loadCart(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return {};
    const o = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(o)) {
      const q = Math.floor(Number(v));
      if (q >= 1) out[k] = Math.min(MAX_QTY, q);
    }
    return out;
  } catch {
    return {};
  }
}

function saveCart(cart: Record<string, number>) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    /* ignore */
  }
}

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutLines, setCheckoutLines] = useState<CheckoutLine[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [cartHydrated, setCartHydrated] = useState(false);

  useEffect(() => {
    setCart(loadCart());
    setCartHydrated(true);
  }, []);

  useEffect(() => {
    if (cartHydrated) saveCart(cart);
  }, [cart, cartHydrated]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/products");
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const productIds = useMemo(() => new Set(products.map((p) => p.id)), [products]);

  useEffect(() => {
    if (!cartHydrated || products.length === 0) return;
    setCart((prev) => {
      const next: Record<string, number> = {};
      let changed = false;
      for (const [id, qty] of Object.entries(prev)) {
        if (productIds.has(id) && qty >= 1) next[id] = Math.min(MAX_QTY, qty);
        else changed = true;
      }
      if (Object.keys(next).length !== Object.keys(prev).length) changed = true;
      return changed ? next : prev;
    });
  }, [productIds, products.length, cartHydrated]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const cartItemCount = useMemo(
    () => Object.values(cart).reduce((s, q) => s + q, 0),
    [cart]
  );

  function addToCart(product: Product) {
    setCart((prev) => ({
      ...prev,
      [product.id]: Math.min(MAX_QTY, (prev[product.id] ?? 0) + 1),
    }));
    setToast(`${product.name} ajouté au panier`);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 pb-28">
      <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="text-center sm:text-left">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Notre catalogue
          </h1>
          <p className="mt-2 text-slate-600">
            Ajoutez des produits au panier, ajustez les quantités puis validez avec votre
            téléphone et votre localisation.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="text-center text-slate-500">Chargement…</p>
      ) : (
        <ProductGrid products={products} onAddToCart={addToCart} />
      )}

      <button
        type="button"
        onClick={() => setCartOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-teal-600 px-5 py-3 text-sm font-medium text-white shadow-lg hover:bg-teal-700"
      >
        Panier
        {cartItemCount > 0 && (
          <span className="flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-teal-800">
            {cartItemCount}
          </span>
        )}
      </button>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        setCart={setCart}
        onCheckout={(lines) => setCheckoutLines(lines)}
      />

      {toast && (
        <div
          className="fixed bottom-24 left-1/2 z-40 -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg sm:bottom-6"
          role="status"
        >
          {toast}
        </div>
      )}

      {checkoutLines && checkoutLines.length > 0 && (
        <OrderModal
          lines={checkoutLines}
          onClose={() => setCheckoutLines(null)}
          onSuccess={() => {
            setCart({});
            saveCart({});
            setToast("Commande enregistrée. Nous vous recontacterons bientôt.");
          }}
        />
      )}
    </div>
  );
}
