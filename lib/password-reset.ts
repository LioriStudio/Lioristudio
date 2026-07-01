import crypto from "node:crypto";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";

const RESET_TOKEN_HOURS = 24;

export function hashResetToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function appBaseUrl() {
  const configured = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\/$/, "");

  const headerStore = await headers();
  const host = headerStore.get("host") || "localhost:3001";
  const proto = headerStore.get("x-forwarded-proto")?.split(",")[0]?.trim() || "http";
  return `${proto}://${host}`;
}

export async function createPasswordResetLink(userId: string) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + RESET_TOKEN_HOURS * 60 * 60 * 1000);

  await prisma.passwordResetToken.create({
    data: {
      tokenHash: hashResetToken(token),
      userId,
      expiresAt
    }
  });

  return `${await appBaseUrl()}/reset-password/${token}`;
}
