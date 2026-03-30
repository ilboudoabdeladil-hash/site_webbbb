import path from "path";

export const DATA_DIR = path.join(process.cwd(), "data");
export const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
export const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
export const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");
