import crypto from "node:crypto";
import { SupportTicketStatus } from "@prisma/client";
import { prisma } from "@/lib/db";

export const SUPPORT_TICKET_DAYS = 7;

export function supportExpiryDate() {
  return new Date(Date.now() + SUPPORT_TICKET_DAYS * 24 * 60 * 60 * 1000);
}

function randomTicketSuffix(length = 8) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(length);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

export function normalizeTicketNumberInput(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export async function cleanupExpiredSupportTickets() {
  const now = new Date();
  await prisma.supportTicket.updateMany({
    where: {
      status: SupportTicketStatus.OPEN,
      expiresAt: { lte: now }
    },
    data: {
      status: SupportTicketStatus.CLOSED,
      closedAt: now
    }
  });
}

export async function nextSupportTicketNumber() {
  const now = new Date();
  const datePart = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("");

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const ticketNumber = `${datePart}${randomTicketSuffix()}`;
    const existing = await prisma.supportTicket.findUnique({ where: { ticketNumber } });
    if (!existing) return ticketNumber;
  }

  throw new Error("Could not generate a unique ticket number.");
}

export function supportSearchWhere(query: string) {
  if (!query) return {};

  return {
    OR: [
      { ticketNumber: { contains: query } },
      { email: { contains: query } },
      { nickname: { contains: query } },
      { messages: { some: { body: { contains: query } } } }
    ]
  };
}
