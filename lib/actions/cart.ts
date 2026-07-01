"use server";

import { ProductStatus, Role } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, requireCustomer } from "@/lib/auth";
import { NAIL_SIZES } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { cleanText, parseJsonList } from "@/lib/format";
import { releaseLegacyCartReservations } from "@/lib/cart-hold";
import { parseSizeStocks, stockForSize } from "@/lib/stock";
import type { ActionState } from "@/lib/actions/types";

function validQuantity(value: FormDataEntryValue | null) {
  const quantity = Number(cleanText(value, 12));
  if (!Number.isFinite(quantity)) return 1;
  return Math.max(1, Math.min(99, Math.floor(quantity)));
}

async function cartQuantityForSize(userId: string, productId: string, selectedSize: string) {
  const aggregate = await prisma.cartItem.aggregate({
    where: { userId, productId, selectedSize },
    _sum: { quantity: true }
  });

  return aggregate._sum.quantity || 0;
}

async function stockForProductSize(productId: string, selectedSize: string) {
  const product = await prisma.product.findFirst({
    where: { id: productId, status: ProductStatus.ACTIVE }
  });
  if (!product) return { error: "This product is no longer available." };

  const sizes = parseJsonList(product.sizes);
  if (!(NAIL_SIZES as readonly string[]).includes(selectedSize) || !sizes.includes(selectedSize)) {
    return { error: "Please select an available size." };
  }

  const stock = stockForSize(parseSizeStocks(product.sizeStocks), selectedSize);
  if (stock <= 0) return { error: `${selectedSize} is sold out.` };

  return { product, stock };
}

export async function addToCartAction(
  productId: string,
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/product/${productId}`)}&notice=login-required`);
  if (user.role !== Role.CUSTOMER) return { error: "Admin accounts cannot add customer cart items." };
  await releaseLegacyCartReservations(user.id);

  const selectedSize = cleanText(formData.get("selectedSize"), 20);
  const customSizeNote = cleanText(formData.get("customSizeNote"), 500);
  const quantity = validQuantity(formData.get("quantity"));

  if (!selectedSize) return { error: "Please select a size first." };
  if (selectedSize === "Custom" && !customSizeNote) {
    return { error: "Please enter your custom measurements." };
  }

  const result = await stockForProductSize(productId, selectedSize);
  if ("error" in result) return { error: result.error };

  const currentQuantity = await cartQuantityForSize(user.id, productId, selectedSize);
  if (currentQuantity + quantity > result.stock) {
    return {
      error: `Only ${result.stock} ${selectedSize} set(s) are available. Your cart already has ${currentQuantity}.`
    };
  }

  const existing = await prisma.cartItem.findFirst({
    where: {
      userId: user.id,
      productId,
      selectedSize,
      customSizeNote: selectedSize === "Custom" ? customSizeNote : null
    }
  });

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: {
        quantity: existing.quantity + quantity,
        reserved: false,
        expiresAt: null
      }
    });
  } else {
    await prisma.cartItem.create({
      data: {
        userId: user.id,
        productId,
        selectedSize,
        customSizeNote: selectedSize === "Custom" ? customSizeNote : null,
        quantity,
        reserved: false,
        expiresAt: null
      }
    });
  }

  revalidatePath("/cart");
  revalidatePath(`/product/${productId}`);
  return { success: "Added to cart." };
}

export async function changeCartItemQuantityAction(itemId: string, delta: number) {
  const user = await requireCustomer("/cart");
  await releaseLegacyCartReservations(user.id);
  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, userId: user.id },
    include: { product: true }
  });
  if (!item) redirect("/cart");

  const nextQuantity = item.quantity + delta;
  if (nextQuantity <= 0) {
    await prisma.cartItem.delete({ where: { id: item.id } });
    revalidatePath("/cart");
    return;
  }

  const result = await stockForProductSize(item.productId, item.selectedSize);
  if ("error" in result) redirect("/cart");

  const otherQuantity = (await cartQuantityForSize(user.id, item.productId, item.selectedSize)) - item.quantity;
  const cappedQuantity = Math.min(nextQuantity, Math.max(1, result.stock - otherQuantity));

  await prisma.cartItem.update({
    where: { id: item.id },
    data: {
      quantity: cappedQuantity,
      reserved: false,
      expiresAt: null
    }
  });

  revalidatePath("/cart");
}

export async function removeCartItemAction(itemId: string) {
  const user = await requireCustomer("/cart");
  await releaseLegacyCartReservations(user.id);
  await prisma.cartItem.deleteMany({ where: { id: itemId, userId: user.id } });
  revalidatePath("/cart");
}
