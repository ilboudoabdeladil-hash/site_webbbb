import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { isAdminPasswordValid } from "@/lib/admin-auth";
import { addProduct, deleteProduct, getProducts } from "@/lib/store";
import { UPLOADS_DIR } from "@/lib/paths";
import type { Product } from "@/lib/types";

const ALLOWED_EXT = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp"]);

export async function GET() {
  const products = await getProducts();
  return NextResponse.json(products);
}

export async function POST(request: NextRequest) {
  const adminPassword = request.headers.get("x-admin-password");
  if (!isAdminPasswordValid(adminPassword)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Formulaire invalide" }, { status: 400 });
  }

  const name = String(form.get("name") ?? "").trim();
  const priceRaw = form.get("price");
  const file = form.get("image");

  if (!name) {
    return NextResponse.json({ error: "Le nom est requis" }, { status: 400 });
  }

  const price = Number(priceRaw);
  if (!Number.isFinite(price) || price < 0) {
    return NextResponse.json({ error: "Prix invalide" }, { status: 400 });
  }

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Une image est requise" }, { status: 400 });
  }

  const original = file.name || "image";
  const ext = path.extname(original).toLowerCase() || ".jpg";
  if (!ALLOWED_EXT.has(ext)) {
    return NextResponse.json(
      { error: "Format d’image non supporté (jpg, png, gif, webp)" },
      { status: 400 }
    );
  }

  const id = uuidv4();
  const filename = `${id}${ext}`;
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(UPLOADS_DIR, filename), buffer);

  const imageUrl = `/uploads/${filename}`;
  const product: Product = {
    id,
    name,
    price,
    imageUrl,
    createdAt: new Date().toISOString(),
  };

  await addProduct(product);
  return NextResponse.json(product, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const adminPassword = request.headers.get("x-admin-password");
  if (!isAdminPasswordValid(adminPassword)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id manquant" }, { status: 400 });
  }

  const products = await getProducts();
  const product = products.find((p) => p.id === id);
  const removed = await deleteProduct(id);
  if (!removed) {
    return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  }

  if (product?.imageUrl?.startsWith("/uploads/")) {
    const filePath = path.join(process.cwd(), "public", product.imageUrl);
    try {
      await fs.unlink(filePath);
    } catch {
      /* fichier déjà absent */
    }
  }

  return NextResponse.json({ ok: true });
}
