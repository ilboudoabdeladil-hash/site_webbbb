"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";

export type CheckoutLine = { product: Product; quantity: number };

type Props = {
  lines: CheckoutLine[];
  onClose: () => void;
  onSuccess: () => void;
};

export function OrderModal({ lines, onClose, onSuccess }: Props) {
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (lines.length === 0) return null;

  const total = lines.reduce((s, l) => s + l.product.price * l.quantity, 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines.map((l) => ({
            productId: l.product.id,
            quantity: l.quantity,
          })),
          phone: phone.trim(),
          location: location.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Échec de la commande");
        return;
      }
      setPhone("");
      setLocation("");
      onSuccess();
      onClose();
    } catch {
      setError("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-title"
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="order-title" className="text-lg font-semibold text-slate-900">
          Valider la commande
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Vérifiez votre panier puis indiquez votre numéro et votre localisation.
        </p>

        <ul className="mt-4 space-y-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm">
          {lines.map((l) => (
            <li key={l.product.id} className="flex justify-between gap-2 text-slate-800">
              <span className="min-w-0 truncate">
                {l.product.name}{" "}
                <span className="text-slate-500">× {l.quantity}</span>
              </span>
              <span className="shrink-0 font-medium text-teal-800">
                {(l.product.price * l.quantity).toLocaleString("fr-FR", {
                  style: "currency",
                  currency: "EUR",
                })}
              </span>
            </li>
          ))}
          <li className="flex justify-between border-t border-slate-200 pt-2 font-semibold text-slate-900">
            <span>Total</span>
            <span className="text-teal-700">
              {total.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
            </span>
          </li>
        </ul>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="order-phone" className="block text-sm font-medium text-slate-700">
              Numéro de téléphone
            </label>
            <input
              id="order-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none ring-teal-500 focus:ring-2"
              placeholder="Ex. 06 12 34 56 78"
            />
          </div>
          <div>
            <label
              htmlFor="order-location"
              className="block text-sm font-medium text-slate-700"
            >
              Localisation (adresse ou ville)
            </label>
            <textarea
              id="order-location"
              required
              rows={3}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none ring-teal-500 focus:ring-2"
              placeholder="Adresse complète ou quartier / ville"
            />
          </div>
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-teal-600 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {loading ? "Envoi…" : "Envoyer la commande"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
