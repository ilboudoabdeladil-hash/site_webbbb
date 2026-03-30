import nodemailer from "nodemailer";
import type { Order } from "./types";

function formatLines(order: Order): string {
  return order.items
    .map(
      (it) =>
        `  • ${it.productName} × ${it.quantity} — ${(it.unitPrice * it.quantity).toLocaleString("fr-FR", {
          style: "currency",
          currency: "EUR",
        })} (${it.unitPrice.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })} / u.)`
    )
    .join("\n");
}

export async function sendOrderNotificationEmail(order: Order): Promise<void> {
  const to = process.env.ORDER_NOTIFY_EMAIL?.trim();
  if (!to) return;

  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) {
    console.warn(
      "[order-notify] ORDER_NOTIFY_EMAIL est défini mais SMTP_HOST / SMTP_USER / SMTP_PASS manquent — e-mail non envoyé."
    );
    return;
  }

  const port = Number(process.env.SMTP_PORT ?? "587");
  const secure =
    process.env.SMTP_SECURE === "true" || String(port) === "465";
  const from =
    process.env.SMTP_FROM?.trim() || user;

  const transporter = nodemailer.createTransport({
    host,
    port: Number.isFinite(port) ? port : 587,
    secure,
    auth: { user, pass },
  });

  const subject = `Nouvelle commande #${order.id.slice(0, 8)} — ${order.total.toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
  })}`;

  const text = [
    "Nouvelle commande sur la boutique",
    "",
    `Téléphone : ${order.phone}`,
    `Localisation : ${order.location}`,
    "",
    "Détail :",
    formatLines(order),
    "",
    `Total : ${order.total.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}`,
    "",
    `Référence : ${order.id}`,
    `Date : ${new Date(order.createdAt).toLocaleString("fr-FR")}`,
  ].join("\n");

  await transporter.sendMail({
    from,
    to,
    subject,
    text,
  });
}
