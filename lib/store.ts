import fs from "fs/promises";
import { ORDERS_FILE, PRODUCTS_FILE, DATA_DIR } from "./paths";
import { normalizeStoredOrder } from "./normalize-order";
import type { Order, Product } from "./types";

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getProducts(): Promise<Product[]> {
  await ensureDataDir();
  return readJson<Product[]>(PRODUCTS_FILE, []);
}

export async function saveProducts(products: Product[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(PRODUCTS_FILE, JSON.stringify(products, null, 2), "utf-8");
}

export async function addProduct(product: Product): Promise<void> {
  const products = await getProducts();
  products.unshift(product);
  await saveProducts(products);
}

export async function deleteProduct(id: string): Promise<boolean> {
  const products = await getProducts();
  const next = products.filter((p) => p.id !== id);
  if (next.length === products.length) return false;
  await saveProducts(next);
  return true;
}

export async function getOrders(): Promise<Order[]> {
  await ensureDataDir();
  const raw = await readJson<unknown[]>(ORDERS_FILE, []);
  return raw.map(normalizeStoredOrder).filter((o): o is Order => o !== null);
}

export async function addOrder(order: Order): Promise<void> {
  await ensureDataDir();
  const orders = await getOrders();
  orders.unshift(order);
  const serializable = orders.map((o) => ({
    id: o.id,
    items: o.items,
    total: o.total,
    phone: o.phone,
    location: o.location,
    createdAt: o.createdAt,
  }));
  await fs.writeFile(ORDERS_FILE, JSON.stringify(serializable, null, 2), "utf-8");
}
