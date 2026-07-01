"use server";

import { Country } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { hashPassword, requireAdmin, verifyPassword } from "@/lib/auth";
import { CURRENCY_SETTING_OPTIONS } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { cleanText, parseRateToScaled } from "@/lib/format";
import { qrUploadBase, type QrImageKey } from "@/lib/qr";
import { formDataFile, saveFixedImageSet } from "@/lib/upload";
import type { ActionState } from "@/lib/actions/types";

export async function updateCurrencySettingsAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  try {
    for (const option of CURRENCY_SETTING_OPTIONS) {
      const rate = parseRateToScaled(formData.get(`rate_${option.currency}`));
      const shippingInput = Number(cleanText(formData.get(`shipping_${option.currency}`), 20));

      if (!rate) {
        return { error: `Please enter a valid CNY exchange rate for ${option.currency}.` };
      }
      if (!Number.isFinite(shippingInput) || shippingInput < 0) {
        return { error: `Please enter a valid shipping fee for ${option.currency}.` };
      }

      await prisma.currencySetting.upsert({
        where: { currency: option.currency },
        update: {
          country: option.country as Country,
          cnyToLocalRate: rate,
          shippingFeeCny: Math.round(shippingInput * 100)
        },
        create: {
          currency: option.currency,
          country: option.country as Country,
          cnyToLocalRate: rate,
          shippingFeeCny: Math.round(shippingInput * 100)
        }
      });
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not update currency settings." };
  }

  revalidatePath("/admin/settings");
  revalidatePath("/shop");
  return { success: "Currency and shipping settings updated." };
}

export async function updateQrSettingsAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  try {
    const uploads = [
      {
        field: "alipayQr",
        key: "alipay"
      },
      {
        field: "wechatQr",
        key: "wechat"
      },
      {
        field: "whatsappQr",
        key: "whatsapp"
      }
    ] satisfies Array<{ field: string; key: QrImageKey }>;

    let updated = 0;
    for (const upload of uploads) {
      const didUpdate = await saveFixedImageSet(formDataFile(formData, upload.field), qrUploadBase(upload.key));
      if (didUpdate) updated += 1;
    }

    if (!updated) return { error: "Please choose at least one QR image to upload." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not update QR images." };
  }

  revalidatePath("/admin/settings");
  revalidatePath("/contact");
  revalidatePath("/payment/[orderId]", "page");
  return { success: "QR images updated." };
}

export async function updateAdminPasswordAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const admin = await requireAdmin();

  const currentPassword = cleanText(formData.get("currentPassword"), 128);
  const newPassword = cleanText(formData.get("newPassword"), 128);
  const confirmPassword = cleanText(formData.get("confirmPassword"), 128);

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "Please fill in every password field." };
  }

  if (newPassword.length < 8) {
    return { error: "New password must be at least 8 characters." };
  }

  if (newPassword !== confirmPassword) {
    return { error: "New password and confirmation do not match." };
  }

  const currentPasswordMatches = await verifyPassword(currentPassword, admin.passwordHash);
  if (!currentPasswordMatches) {
    return { error: "Current password is incorrect." };
  }

  const newPasswordMatchesCurrent = await verifyPassword(newPassword, admin.passwordHash);
  if (newPasswordMatchesCurrent) {
    return { error: "New password must be different from the current password." };
  }

  await prisma.user.update({
    where: { id: admin.id },
    data: {
      passwordHash: await hashPassword(newPassword)
    }
  });

  revalidatePath("/admin/settings");
  return { success: "Admin password updated." };
}
