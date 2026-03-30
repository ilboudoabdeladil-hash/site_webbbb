import type { Order, OrderLine } from "./types";

type LegacyRow = {
  id?: string;
  productId?: string;
  productName?: string;
  productPrice?: number;
  phone?: string;
  location?: string;
  createdAt?: string;
  items?: unknown;
  total?: number;
};

function isOrderLine(x: unknown): x is OrderLine {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.productId === "string" &&
    typeof o.productName === "string" &&
    typeof o.unitPrice === "number" &&
    typeof o.quantity === "number" &&
    o.quantity >= 1
  );
}

export function normalizeStoredOrder(raw: unknown): Order | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as LegacyRow;
  const id = String(r.id ?? "");
  const phone = String(r.phone ?? "");
  const location = String(r.location ?? "");
  const createdAt = String(r.createdAt ?? "");
  if (!id || !phone || !location || !createdAt) return null;

  if (Array.isArray(r.items) && r.items.length > 0) {
    const items = r.items.filter(isOrderLine);
    if (items.length === 0) return null;
    let total = Number(r.total);
    if (!Number.isFinite(total)) {
      total = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    }
    return { id, items, total, phone, location, createdAt };
  }

  const productId = String(r.productId ?? "");
  const productName = String(r.productName ?? "");
  const unitPrice = Number(r.productPrice);
  if (!productId || !productName || !Number.isFinite(unitPrice)) return null;
  const quantity = 1;
  const items: OrderLine[] = [{ productId, productName, unitPrice, quantity }];
  const total = unitPrice * quantity;
  return { id, items, total, phone, location, createdAt };
}
