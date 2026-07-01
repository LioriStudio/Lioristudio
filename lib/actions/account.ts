"use server";

import { Country } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { hashPassword, requireCustomer, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cleanEmail, cleanText, isSupportedCountry } from "@/lib/format";
import type { ActionState } from "@/lib/actions/types";

export async function updateProfileAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireCustomer("/account");
  const email = cleanEmail(formData.get("email"));
  const nickname = cleanText(formData.get("nickname"), 80);
  const country = cleanText(formData.get("country"), 40);
  const phone = cleanText(formData.get("phone"), 80);

  if (!email || !email.includes("@")) return { error: "Please enter a valid email address." };
  if (!nickname) return { error: "Please enter your nickname." };
  if (!isSupportedCountry(country)) return { error: "Please choose a supported country." };

  const existing = await prisma.user.findFirst({ where: { email, archivedAt: null } });
  if (existing && existing.id !== user.id) {
    return { error: "This email is already used by another account." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      email,
      nickname,
      phone,
      country: country as Country
    }
  });

  revalidatePath("/account");
  revalidatePath("/shop");
  return { success: "Profile updated." };
}

export async function saveAddressesAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireCustomer("/account");
  const count = Number(cleanText(formData.get("addressCount"), 8));
  const defaultIndex = cleanText(formData.get("defaultAddress"), 8);
  const keepIds = new Set<string>();
  let savedCount = 0;

  if (!Number.isFinite(count) || count < 0 || count > 20) {
    return { error: "Address list is invalid." };
  }

  for (let index = 0; index < count; index += 1) {
    const id = cleanText(formData.get(`address_${index}_id`), 80);
    const label = cleanText(formData.get(`address_${index}_label`), 80);
    const state = cleanText(formData.get(`address_${index}_state`), 120);
    const city = cleanText(formData.get(`address_${index}_city`), 120);
    const addressLine1 = cleanText(formData.get(`address_${index}_addressLine1`), 240);
    const addressLine2 = cleanText(formData.get(`address_${index}_addressLine2`), 180);
    const postalCode = cleanText(formData.get(`address_${index}_postalCode`), 40);
    const isDefault = defaultIndex === String(index);

    if (!addressLine1 && !state && !city && !postalCode) continue;
    if (!addressLine1 || !postalCode) {
      return { error: "Each saved address needs Address Line 1 and Postal Code." };
    }

    const data = {
      userId: user.id,
      label,
      state,
      city,
      addressLine1,
      addressLine2: addressLine2 || null,
      postalCode,
      isDefault
    };

    if (id) {
      const existing = await prisma.address.findFirst({ where: { id, userId: user.id } });
      if (existing) {
        await prisma.address.update({ where: { id }, data });
        keepIds.add(id);
        savedCount += 1;
        continue;
      }
    }

    const created = await prisma.address.create({ data });
    keepIds.add(created.id);
    savedCount += 1;
  }

  await prisma.address.deleteMany({
    where: {
      userId: user.id,
      id: { notIn: [...keepIds] }
    }
  });

  if (savedCount > 0) {
    const defaultAddress = await prisma.address.findFirst({
      where: { userId: user.id, isDefault: true }
    });
    if (!defaultAddress) {
      const first = await prisma.address.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" }
      });
      if (first) await prisma.address.update({ where: { id: first.id }, data: { isDefault: true } });
    }

    const activeDefault = await prisma.address.findFirst({
      where: { userId: user.id, isDefault: true },
      orderBy: { updatedAt: "desc" }
    });
    if (activeDefault) {
      await prisma.address.updateMany({
        where: { userId: user.id, id: { not: activeDefault.id } },
        data: { isDefault: false }
      });
    }
  }

  revalidatePath("/account");
  return { success: "Addresses saved." };
}

export async function changePasswordAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireCustomer("/account");
  const currentPassword = cleanText(formData.get("currentPassword"), 128);
  const newPassword = cleanText(formData.get("newPassword"), 128);
  const confirmPassword = cleanText(formData.get("confirmPassword"), 128);

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "Please complete all password fields." };
  }
  if (newPassword.length < 8) return { error: "New password must be at least 8 characters." };
  if (newPassword !== confirmPassword) return { error: "New passwords do not match." };

  const freshUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!freshUser) return { error: "Account not found." };

  const valid = await verifyPassword(currentPassword, freshUser.passwordHash);
  if (!valid) return { error: "Current password is incorrect." };

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(newPassword) }
  });

  revalidatePath("/account");
  return { success: "Password updated." };
}
