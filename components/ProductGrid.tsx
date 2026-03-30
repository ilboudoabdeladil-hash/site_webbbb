"use client";

import Image from "next/image";
import type { Product } from "@/lib/types";

type Props = {
  products: Product[];
  onAddToCart: (product: Product) => void;
};

export function ProductGrid({ products, onAddToCart }: Props) {
  if (products.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center text-slate-500">
        Aucun produit pour le moment. L’administrateur peut en ajouter depuis l’espace
        administration.
      </p>
    );
  }

  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => (
        <li
          key={p.id}
          className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
        >
          <div className="relative aspect-[4/3] bg-slate-100">
            <Image
              src={p.imageUrl}
              alt={p.name}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          </div>
          <div className="flex flex-1 flex-col gap-3 p-4">
            <h2 className="text-lg font-semibold text-slate-900">{p.name}</h2>
            <p className="text-xl font-bold text-teal-700">
              {p.price.toLocaleString("fr-FR", {
                style: "currency",
                currency: "EUR",
              })}
            </p>
            <button
              type="button"
              onClick={() => onAddToCart(p)}
              className="mt-auto w-full rounded-lg bg-teal-600 py-2.5 text-sm font-medium text-white hover:bg-teal-700 transition-colors"
            >
              Ajouter au panier
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
