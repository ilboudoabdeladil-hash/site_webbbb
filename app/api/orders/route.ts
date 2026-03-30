import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { isAdminPasswordValid } from "@/lib/admin-auth";
import { sendOrderNotificationEmail } from "@/lib/order-notify";
import { addOrder, getOrders, getProducts } from "@/lib/store";
import type { Order, OrderLine } from "@/lib/types";

const MAX_QTY = 99;

export async function GET(request: NextRequest) {
  const adminPassword = request.headers.get("x-admin-password");
  if (!isAdminPasswordValid(adminPassword)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  const orders = await getOrders();
  return NextResponse.json(orders);
}

type IncomingItem = { productId?: string; quantity?: number };

export async function POST(request: NextRequest) {
  let body: { items?: IncomingItem[]; phone?: string; location?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const phone = String(body.phone ?? "").trim();
  const location = String(body.location ?? "").trim();
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (!phone || !location) {
    return NextResponse.json(
      { error: "Numéro et localisation sont requis" },
      { status: 400 }
    );
  }

  const merged = new Map<string, number>();
  for (const row of rawItems) {
    const pid = String(row.productId ?? "").trim();
    const q = Math.floor(Number(row.quantity));
    if (!pid || !Number.isFinite(q) || q < 1) continue;
    merged.set(pid, Math.min(MAX_QTY, (merged.get(pid) ?? 0) + q));
  }

  if (merged.size === 0) {
    return NextResponse.json(
      { error: "Ajoutez au moins un article au panier" },
      { status: 400 }
    );
  }

  const products = await getProducts();
  const items: OrderLine[] = [];
  for (const [productId, quantity] of Array.from(merged.entries())) {
    const product = products.find((p) => p.id === productId);
    if (!product) {
      return NextResponse.json(
        { error: `Produit introuvable : ${productId}` },
        { status: 404 }
      );
    }
    items.push({
      productId: product.id,
      productName: product.name,
      unitPrice: product.price,
      quantity,
    });
  }

  const total = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);

  const order: Order = {
    id: uuidv4(),
    items,
    total,
    phone,
    location,
    createdAt: new Date().toISOString(),
  };

  await addOrder(order);

  try {
    await sendOrderNotificationEmail(order);
  } catch (e) {
    console.error("[orders] Échec envoi e-mail :", e);
  }

  return NextResponse.json(order, { status: 201 });
}
