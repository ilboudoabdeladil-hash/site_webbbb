"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import type { Order, Product } from "@/lib/types";

const STORAGE_KEY = "josi_admin_password";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [stored, setStored] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);

  useEffect(() => {
    setStored(sessionStorage.getItem(STORAGE_KEY));
  }, []);

  const authHeaders = useCallback((): Record<string, string> => {
    const p = stored ?? password;
    if (!p) return {};
    return { "x-admin-password": p };
  }, [stored, password]);

  const loadAll = useCallback(async () => {
    const p = stored ?? password;
    if (!p) return;
    setLoading(true);
    setErr(null);
    try {
      const [pr, or] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/orders", { headers: authHeaders() }),
      ]);
      if (pr.ok) {
        const data = await pr.json();
        setProducts(Array.isArray(data) ? data : []);
      }
      if (or.ok) {
        const data = await or.json();
        setOrders(Array.isArray(data) ? data : []);
      } else if (or.status === 401) {
        setErr("Mot de passe admin incorrect ou manquant.");
        sessionStorage.removeItem(STORAGE_KEY);
        setStored(null);
      }
    } catch {
      setErr("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }, [stored, password, authHeaders]);

  useEffect(() => {
    if (stored) loadAll();
  }, [stored, loadAll]);

  function login(e: React.FormEvent) {
    e.preventDefault();
    if (!password.trim()) return;
    sessionStorage.setItem(STORAGE_KEY, password.trim());
    setStored(password.trim());
    setPassword("");
    setMsg("Connecté. Chargement des données…");
    setTimeout(() => setMsg(null), 2000);
  }

  function logout() {
    sessionStorage.removeItem(STORAGE_KEY);
    setStored(null);
    setProducts([]);
    setOrders([]);
  }

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    const p = stored ?? password;
    if (!p) {
      setErr("Connectez-vous d’abord.");
      return;
    }
    if (!imageFile) {
      setErr("Choisissez une image.");
      return;
    }
    setErr(null);
    setLoading(true);
    const form = new FormData();
    form.append("name", name.trim());
    form.append("price", price.replace(",", "."));
    form.append("image", imageFile);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "x-admin-password": p },
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(typeof data.error === "string" ? data.error : "Échec");
        return;
      }
      setName("");
      setPrice("");
      setImageFile(null);
      setMsg("Produit ajouté.");
      await loadAll();
    } catch {
      setErr("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  async function removeProduct(id: string) {
    const p = stored ?? password;
    if (!p || !confirm("Supprimer ce produit ?")) return;
    setErr(null);
    try {
      const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { "x-admin-password": p },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErr(typeof data.error === "string" ? data.error : "Échec");
        return;
      }
      setMsg("Produit supprimé.");
      await loadAll();
    } catch {
      setErr("Erreur réseau");
    }
  }

  if (!stored) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <h1 className="text-2xl font-bold text-slate-900">Administration</h1>
        <p className="mt-2 text-sm text-slate-600">
          Entrez le mot de passe défini dans <code className="rounded bg-slate-100 px-1">ADMIN_PASSWORD</code>{" "}
          (par défaut : <code className="rounded bg-slate-100 px-1">admin</code>).
        </p>
        <form onSubmit={login} className="mt-6 space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="Mot de passe"
            autoComplete="current-password"
          />
          <button
            type="submit"
            className="w-full rounded-lg bg-teal-600 py-2.5 font-medium text-white hover:bg-teal-700"
          >
            Accéder
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Espace administrateur</h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => loadAll()}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50"
          >
            Actualiser
          </button>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg bg-slate-200 px-3 py-1.5 text-sm hover:bg-slate-300"
          >
            Déconnexion
          </button>
        </div>
      </div>

      {msg && <p className="mt-4 text-sm text-teal-700">{msg}</p>}
      {err && (
        <p className="mt-4 text-sm text-red-600" role="alert">
          {err}
        </p>
      )}

      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Ajouter un produit</h2>
        <form onSubmit={addProduct} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700">Photo</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              className="mt-1 w-full text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Nom</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Prix (€)</label>
            <input
              type="text"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="9.99"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-teal-600 px-4 py-2 font-medium text-white hover:bg-teal-700 disabled:opacity-60"
            >
              Enregistrer le produit
            </button>
          </div>
        </form>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">Produits</h2>
        {products.length === 0 ? (
          <p className="mt-2 text-slate-500">Aucun produit.</p>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <li
                key={p.id}
                className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  <Image src={p.imageUrl} alt="" fill className="object-cover" sizes="80px" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900 truncate">{p.name}</p>
                  <p className="text-sm text-teal-700">
                    {p.price.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeProduct(p.id)}
                    className="mt-2 text-xs text-red-600 hover:underline"
                  >
                    Supprimer
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">Commandes</h2>
        {orders.length === 0 ? (
          <p className="mt-2 text-slate-500">Aucune commande.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Articles</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Téléphone</th>
                  <th className="px-4 py-3 font-medium">Localisation</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap align-top">
                      {new Date(o.createdAt).toLocaleString("fr-FR")}
                    </td>
                    <td className="px-4 py-3 align-top text-slate-800">
                      <ul className="max-w-[280px] space-y-1">
                        {o.items.map((it, i) => (
                          <li key={`${o.id}-${i}`} className="text-sm">
                            <span className="font-medium">{it.productName}</span>
                            <span className="text-slate-500"> × {it.quantity}</span>
                            <span className="text-slate-600">
                              {" "}
                              —{" "}
                              {(it.unitPrice * it.quantity).toLocaleString("fr-FR", {
                                style: "currency",
                                currency: "EUR",
                              })}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-4 py-3 align-top font-semibold text-teal-800 whitespace-nowrap">
                      {o.total.toLocaleString("fr-FR", {
                        style: "currency",
                        currency: "EUR",
                      })}
                    </td>
                    <td className="px-4 py-3 align-top">{o.phone}</td>
                    <td className="px-4 py-3 max-w-[220px] whitespace-pre-wrap align-top">
                      {o.location}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
