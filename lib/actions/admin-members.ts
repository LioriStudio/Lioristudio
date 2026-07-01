"use server";

import crypto from "node:crypto";
import { Role } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createPasswordResetLink } from "@/lib/password-reset";

type ResetPasswordState = {
  error?: string;
  success?: string;
  temporaryPassword?: string;
};

type ResetLinkState = {
  error?: string;
  success?: string;
  resetUrl?: string;
};

function archivedEmailFor(userId: string, email: string) {
  return `archived:${userId}:${email}`;
}

function temporaryPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(12);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

export async function archiveMemberAction(memberId: string) {
  await requireAdmin();

  const member = await prisma.user.findUnique({
    where: { id: memberId },
    select: { id: true, email: true, role: true, archivedAt: true }
  });

  if (!member || member.role !== Role.CUSTOMER || member.archivedAt) {
    redirect("/admin/members?error=Member%20not%20found.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.session.deleteMany({ where: { userId: member.id } });
    await tx.cartItem.deleteMany({ where: { userId: member.id } });
    await tx.user.update({
      where: { id: member.id },
      data: {
        archivedEmail: member.email,
        archivedAt: new Date(),
        email: archivedEmailFor(member.id, member.email)
      }
    });
  });

  revalidatePath("/admin/members");
  revalidatePath(`/admin/members/${memberId}`);
  redirect("/admin/members?message=Member%20archived.");
}

export async function restoreMemberAction(memberId: string) {
  await requireAdmin();

  const member = await prisma.user.findUnique({
    where: { id: memberId },
    select: { id: true, archivedEmail: true, role: true, archivedAt: true }
  });

  if (!member || member.role !== Role.CUSTOMER || !member.archivedAt || !member.archivedEmail) {
    redirect("/admin/members?tab=archived&error=Archived%20member%20not%20found.");
  }

  const existing = await prisma.user.findUnique({ where: { email: member.archivedEmail } });
  if (existing) {
    redirect("/admin/members?tab=archived&error=This%20account%20already%20exists.");
  }

  await prisma.user.update({
    where: { id: member.id },
    data: {
      email: member.archivedEmail,
      archivedEmail: null,
      archivedAt: null
    }
  });

  revalidatePath("/admin/members");
  revalidatePath(`/admin/members/${memberId}`);
  redirect("/admin/members?tab=archived&message=Member%20restored.");
}

export async function resetMemberPasswordAction(
  memberId: string,
  _previous: ResetPasswordState
): Promise<ResetPasswordState> {
  await requireAdmin();

  const member = await prisma.user.findUnique({
    where: { id: memberId },
    select: { id: true, role: true, archivedAt: true }
  });

  if (!member || member.role !== Role.CUSTOMER) return { error: "Member not found." };
  if (member.archivedAt) return { error: "Restore this member before resetting password." };

  const password = temporaryPassword();
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: member.id },
      data: { passwordHash: await hashPassword(password) }
    });
    await tx.session.deleteMany({ where: { userId: member.id } });
  });

  revalidatePath("/admin/members");
  revalidatePath(`/admin/members/${memberId}`);
  return {
    success: "Temporary password generated. Share it with the customer and ask them to log in.",
    temporaryPassword: password
  };
}

export async function generateMemberPasswordResetLinkAction(
  memberId: string,
  _previous: ResetLinkState
): Promise<ResetLinkState> {
  await requireAdmin();

  const member = await prisma.user.findUnique({
    where: { id: memberId },
    select: { id: true, role: true, archivedAt: true }
  });

  if (!member || member.role !== Role.CUSTOMER) return { error: "Member not found." };
  if (member.archivedAt) return { error: "Restore this member before generating a reset link." };

  const resetUrl = await createPasswordResetLink(member.id);
  return {
    success: "Password reset link generated. Copy it and send it to the customer manually.",
    resetUrl
  };
}
