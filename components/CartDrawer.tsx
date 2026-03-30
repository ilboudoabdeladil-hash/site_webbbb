"use client";

import Image from "next/image";
import type { Product } from "@/lib/types";

const MAX_QTY = 99;

type Props = {
  open: boolean;
  onClose: () => void;
  cart: Record<string, number>;
  products: Product[];
  setCart: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  onCheckout: (lines: { product: Product; quantity: number }[]) => void;
};

export function CartDrawer({
  open,
  onClose,
  cart,
  products,
  setCart,
  onCheckout,
}: Props) {
  if (!open) return null;

  const byId = new Map(products.map((p) => [p.id, p]));
  const entries = Object.entries(cart)
    .map(([id, qty]) => {
      const p = byId.get(id);
      if (!p || qty < 1) return null;
      return { product: p, quantity: Math.min(MAX_QTY, qty) };
    })
    .filter((x): x is { product: Product; quantity: number } => x !== null);

  const total = entries.reduce((s, e) => s + e.product.price * e.quantity, 0);
  const itemCount = entries.reduce((s, e) => s + e.quantity, 0);

  function setQty(productId: string, q: number) {
    setCart((prev) => {
      const next = { ...prev };
      if (q < 1) delete next[productId];
      else next[productId] = Math.min(MAX_QTY, q);
      return next;
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-title"
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 id="cart-title" className="text-lg font-semibold text-slate-900">
            Panier
            {itemCount > 0 && (
              <span className="ml-2 text-sm font-normal text-slate-500">
                ({itemCount} article{itemCount > 1 ? "s" : ""})
              </span>
            )}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {entries.length === 0 ? (
            <p className="text-center text-slate-500">Votre panier est vide.</p>
          ) : (
            <ul className="space-y-4">
              {entries.map(({ product: p, quantity }) => (
                <li
                  key={p.id}
                  className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-white">
                    <Image
                      src={p.imageUrl}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900 truncate">{p.name}</p>
                    <p className="text-sm text-teal-700">
                      {p.price.toLocaleString("fr-FR", {
                        style: "currency",
                        currency: "EUR",
                      })}{" "}
                      / u.
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQty(p.id, quantity - 1)}
                        className="h-8 w-8 rounded-lg border border-slate-300 text-lg leading-none hover:bg-white"
                        aria-label="Diminuer"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQty(p.id, quantity + 1)}
                        disabled={quantity >= MAX_QTY}
                        className="h-8 w-8 rounded-lg border border-slate-300 text-lg leading-none hover:bg-white disabled:opacity-40"
                        aria-label="Augmenter"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => setQty(p.id, 0)}
                        className="ml-auto text-xs text-red-600 hover:underline"
                      >
                        Retirer
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {entries.length > 0 && (
          <div className="border-t border-slate-200 p-4">
            <div className="mb-3 flex justify-between text-base font-semibold text-slate-900">
              <span>Total</span>
              <span className="text-teal-700">
                {total.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onCheckout(entries);
                onClose();
              }}
              className="w-full rounded-lg bg-teal-600 py-3 text-sm font-medium text-white hover:bg-teal-700"
            >
              Valider la commande
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
