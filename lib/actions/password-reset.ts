"use server";

import { redirect } from "next/navigation";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cleanText } from "@/lib/format";
import { hashResetToken } from "@/lib/password-reset";
import type { ActionState } from "@/lib/actions/types";

export async function resetPasswordWithTokenAction(
  token: string,
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const password = cleanText(formData.get("password"), 128);
  const confirmPassword = cleanText(formData.get("confirmPassword"), 128);

  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirmPassword) return { error: "Passwords do not match." };

  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashResetToken(token) },
    include: { user: true }
  });

  if (!resetToken || resetToken.usedAt || resetToken.expiresAt <= new Date() || resetToken.user.archivedAt) {
    return { error: "This password reset link is invalid or expired." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash: await hashPassword(password) }
    });
    await tx.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() }
    });
    await tx.session.deleteMany({ where: { userId: resetToken.userId } });
  });

  redirect("/login?notice=password-reset");
}
