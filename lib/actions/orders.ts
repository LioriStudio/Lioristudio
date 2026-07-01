"use server";

import { OrderStatus, ProductStatus, Role } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  cleanEmail,
  cleanText,
  countryLabel,
  calculateCnyBreakdown,
  currencyForCountry,
  isSupportedCountry,
  parseJsonList,
  priceForCountry
} from "@/lib/format";
import { formDataFile, saveUploadedImage } from "@/lib/upload";
import { releaseLegacyCartReservations } from "@/lib/cart-hold";
import {
  cleanupExpiredPendingOrders,
  cleanupExpiredShippedOrders,
  orderPaymentExpiresAt,
  releaseOrderStock,
  tryLockOrderStock
} from "@/lib/order-lock";
import { parseSizeStocks, stockForSize, stringifySizeStocks } from "@/lib/stock";
import { fetchFourPxTrackingDetails } from "@/lib/tracking";
import type { ActionState } from "@/lib/actions/types";

type PreparedCartItem = {
  cartItemId: string;
  productId: string;
  productName: string;
  productImage: string | null;
  selectedSize: string;
  customSizeNote: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

type TrackingActionState = ActionState & {
  trackingDetails?: string;
  trackingUpdatedAt?: string;
};

async function nextOrderNumber() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const prefix = `LIORI-${year}${month}`;
  const count = await prisma.order.count({
    where: { orderNumber: { startsWith: prefix } }
  });
  return `${prefix}-${String(count + 1).padStart(4, "0")}`;
}

export async function createCartOrderAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser("/checkout");
  if (user.role !== Role.CUSTOMER) return { error: "Admin accounts cannot place customer orders." };
  if (!isSupportedCountry(user.country)) {
    return { error: "Your account country is not supported for checkout." };
  }
  await releaseLegacyCartReservations(user.id);
  await cleanupExpiredPendingOrders(user.id);
  await cleanupExpiredShippedOrders(user.id);

  const cartItems = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: { product: true },
    orderBy: { createdAt: "asc" }
  });

  if (!cartItems.length) return { error: "Your cart is empty." };

  const currency = currencyForCountry(user.country);
  const currencySetting = await prisma.currencySetting.findUnique({ where: { currency } });
  if (!currencySetting || currencySetting.cnyToLocalRate <= 0) {
    return { error: "Payment exchange rate is not configured yet. Please contact the studio." };
  }

  const preparedItems: PreparedCartItem[] = [];
  for (const item of cartItems) {
    if (item.product.status !== ProductStatus.ACTIVE) {
      return { error: `${item.product.name} is no longer available.` };
    }

    const allowedSizes = parseJsonList(item.product.sizes);
    if (!allowedSizes.includes(item.selectedSize)) {
      return { error: `${item.product.name} ${item.selectedSize} is no longer available.` };
    }

    const unitPrice = priceForCountry(item.product, user.country);
    if (!unitPrice || unitPrice <= 0) {
      return { error: `${item.product.name} does not have a valid local price yet.` };
    }

    preparedItems.push({
      cartItemId: item.id,
      productId: item.productId,
      productName: item.product.name,
      productImage: item.product.mainImage,
      selectedSize: item.selectedSize,
      customSizeNote: item.customSizeNote,
      quantity: item.quantity,
      unitPrice,
      lineTotal: unitPrice * item.quantity
    });
  }

  const groupedItems = new Map<string, { productId: string; productName: string; selectedSize: string; quantity: number }>();
  for (const item of preparedItems) {
    const key = `${item.productId}:${item.selectedSize}`;
    const existing = groupedItems.get(key);
    groupedItems.set(key, {
      productId: item.productId,
      productName: item.productName,
      selectedSize: item.selectedSize,
      quantity: (existing?.quantity || 0) + item.quantity
    });
  }

  for (const group of groupedItems.values()) {
    const product = cartItems.find((item) => item.productId === group.productId)?.product;
    const stock = product ? stockForSize(parseSizeStocks(product.sizeStocks), group.selectedSize) : 0;
    if (group.quantity > stock) {
      return {
        error: `${group.productName} / ${group.selectedSize} has ${stock} set(s) left. Please update quantity.`
      };
    }
  }

  const productPriceSnapshot = preparedItems.reduce((total, item) => total + item.lineTotal, 0);
  const cnyBreakdown = calculateCnyBreakdown(
    productPriceSnapshot,
    currencySetting.cnyToLocalRate,
    currencySetting.shippingFeeCny
  );
  const firstItem = preparedItems[0];
  const totalQuantity = preparedItems.reduce((total, item) => total + item.quantity, 0);

  const fullName = cleanText(formData.get("fullName"), 120);
  const phone = cleanText(formData.get("phone"), 80);
  const email = cleanEmail(formData.get("email"));
  const country = cleanText(formData.get("country"), 80);
  const state = cleanText(formData.get("state"), 80);
  const city = cleanText(formData.get("city"), 80);
  const addressLine1 = cleanText(formData.get("addressLine1"), 180);
  const addressLine2 = cleanText(formData.get("addressLine2"), 180);
  const postalCode = cleanText(formData.get("postalCode"), 40);
  const orderNote = cleanText(formData.get("orderNote"), 500);

  if (!fullName || !phone || !email || !country || !state || !city || !addressLine1 || !postalCode) {
    return { error: "Please complete all required shipping fields." };
  }
  if (country !== user.country) {
    return { error: "The shipping country must match your account country." };
  }

  let orderId = "";
  try {
    const orderNumber = await nextOrderNumber();

    const order = await prisma.$transaction(async (tx) => {
      for (const group of groupedItems.values()) {
        const product = await tx.product.findFirst({
          where: { id: group.productId, status: ProductStatus.ACTIVE }
        });
        if (!product) throw new Error(`${group.productName} is no longer available.`);

        const allowedSizes = parseJsonList(product.sizes);
        if (!allowedSizes.includes(group.selectedSize)) {
          throw new Error(`${group.productName} / ${group.selectedSize} is no longer available.`);
        }

        const stocks = parseSizeStocks(product.sizeStocks);
        const stock = stockForSize(stocks, group.selectedSize);
        if (group.quantity > stock) {
          throw new Error(`${group.productName} / ${group.selectedSize} has ${stock} set(s) left. Please update quantity.`);
        }

        stocks[group.selectedSize] = stock - group.quantity;
        await tx.product.update({
          where: { id: group.productId },
          data: { sizeStocks: stringifySizeStocks(stocks) }
        });
      }

      const created = await tx.order.create({
        data: {
          orderNumber,
          userId: user.id,
          productId: firstItem.productId,
          productNameSnapshot:
            preparedItems.length === 1
              ? firstItem.productName
              : `${firstItem.productName} + ${preparedItems.length - 1} more`,
          productPriceSnapshot,
          productCurrencySnapshot: currency,
          cnyToLocalRateSnapshot: currencySetting.cnyToLocalRate,
          productCnySnapshot: cnyBreakdown.productCny,
          shippingFeeCnySnapshot: cnyBreakdown.shippingFeeCny,
          totalCnySnapshot: cnyBreakdown.totalCny,
          selectedSize:
            preparedItems.length === 1 && firstItem.quantity === 1
              ? firstItem.selectedSize
              : `${totalQuantity} sets`,
          customSizeNote:
            preparedItems.length === 1 && firstItem.selectedSize === "Custom"
              ? firstItem.customSizeNote
              : null,
          fullName,
          phone,
          email,
          country: countryLabel(country),
          state,
          city,
          addressLine1,
          addressLine2: addressLine2 || null,
          postalCode,
          orderNote: orderNote || null,
          status: OrderStatus.PENDING_PAYMENT,
          paymentExpiresAt: orderPaymentExpiresAt(),
          stockReleased: false,
          items: {
            create: preparedItems.map((item) => ({
              productId: item.productId,
              productNameSnapshot: item.productName,
              productImageSnapshot: item.productImage,
              productPriceSnapshot: item.unitPrice,
              productCurrencySnapshot: currency,
              selectedSize: item.selectedSize,
              customSizeNote: item.customSizeNote,
              quantity: item.quantity,
              lineTotalSnapshot: item.lineTotal
            }))
          }
        }
      });

      await tx.cartItem.deleteMany({ where: { userId: user.id } });
      return created;
    });

    orderId = order.id;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not create order." };
  }

  revalidatePath("/cart");
  revalidatePath("/orders");
  revalidatePath("/shop");
  redirect(`/payment/${orderId}`);
}

export async function uploadPaymentScreenshotAction(
  orderId: string,
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser(`/payment/${orderId}`);
  await cleanupExpiredPendingOrders(user.role === Role.CUSTOMER ? user.id : undefined);
  await cleanupExpiredShippedOrders(user.role === Role.CUSTOMER ? user.id : undefined);
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true }
  });
  if (!order) return { error: "Order not found." };
  if (user.role !== Role.ADMIN && order.userId !== user.id) redirect("/forbidden");

  if (order.status === OrderStatus.CANCELLED) {
    return { error: "This order has been cancelled. Please place a new order." };
  }
  if (
    order.status === OrderStatus.PAYMENT_APPROVED ||
    order.status === OrderStatus.SHIPPED ||
    order.status === OrderStatus.COMPLETED
  ) {
    return { error: "This order is already confirmed." };
  }
  if (
    order.status === OrderStatus.PENDING_PAYMENT &&
    order.paymentExpiresAt &&
    order.paymentExpiresAt <= new Date()
  ) {
    await cleanupExpiredPendingOrders(order.userId);
    return { error: "This order has expired. Please place a new order." };
  }

  try {
    const filePath = await saveUploadedImage(formDataFile(formData, "paymentScreenshot"), "payments");
    if (!filePath) return { error: "Please choose a payment screenshot to upload." };

    const transactionResult = await prisma.$transaction(async (tx) => {
      const freshOrder = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true }
      });
      if (!freshOrder) throw new Error("Order not found.");
      if (freshOrder.status === OrderStatus.CANCELLED) {
        throw new Error("This order has been cancelled. Please place a new order.");
      }
      if (freshOrder.status === OrderStatus.PENDING_PAYMENT && freshOrder.paymentExpiresAt && freshOrder.paymentExpiresAt <= new Date()) {
        await releaseOrderStock(tx, freshOrder);
        await tx.order.update({
          where: { id: freshOrder.id },
          data: { status: OrderStatus.CANCELLED }
        });
        return { error: "This order has expired. Please place a new order." };
      }

      if (freshOrder.status === OrderStatus.REJECTED && freshOrder.stockReleased) {
        const relock = await tryLockOrderStock(tx, freshOrder);
        if (!relock.ok) throw new Error(relock.message);
      }

      await tx.order.update({
        where: { id: orderId },
        data: {
          paymentScreenshot: filePath,
          status: OrderStatus.PAYMENT_SUBMITTED,
          rejectReason: null,
          paymentExpiresAt: null
        }
      });

      return { error: "" };
    });
    if (transactionResult.error) return { error: transactionResult.error };

    revalidatePath(`/payment/${orderId}`);
    revalidatePath("/orders");
    revalidatePath("/admin/orders");
    return { success: "Payment screenshot uploaded. Waiting for confirmation." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Upload failed. Please try again." };
  }
}

export async function deleteCustomerOrderAction(orderId: string) {
  const user = await requireUser("/orders");
  if (user.role !== Role.CUSTOMER) redirect("/forbidden");
  await cleanupExpiredPendingOrders(user.id);
  await cleanupExpiredShippedOrders(user.id);

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true }
  });
  if (!order || order.userId !== user.id) redirect("/forbidden");

  const deletableStatuses: OrderStatus[] = [
    OrderStatus.PENDING_PAYMENT,
    OrderStatus.PAYMENT_SUBMITTED,
    OrderStatus.REJECTED
  ];

  if (!deletableStatuses.includes(order.status)) {
    redirect("/orders");
  }

  await prisma.$transaction(async (tx) => {
    const freshOrder = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true }
    });
    if (!freshOrder) return;

    await releaseOrderStock(tx, freshOrder);
    await tx.order.delete({ where: { id: orderId } });
  });

  revalidatePath("/orders");
  revalidatePath("/admin/orders");
  revalidatePath("/shop");
}

export async function cancelExpiredOrderAction(orderId: string) {
  const user = await requireUser("/orders");
  await cleanupExpiredPendingOrders(user.role === Role.CUSTOMER ? user.id : undefined);
  await cleanupExpiredShippedOrders(user.role === Role.CUSTOMER ? user.id : undefined);
  revalidatePath(`/payment/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/admin/orders");
  revalidatePath("/shop");
}

export async function confirmOrderReceivedAction(orderId: string) {
  const user = await requireUser("/orders");
  if (user.role !== Role.CUSTOMER) redirect("/forbidden");
  await cleanupExpiredShippedOrders(user.id);

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.userId !== user.id) redirect("/forbidden");
  if (order.status !== OrderStatus.SHIPPED) redirect("/orders");

  await prisma.order.update({
    where: { id: orderId },
    data: { status: OrderStatus.COMPLETED, completedAt: new Date() }
  });

  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
}

export async function completeExpiredShippedOrderAction(orderId: string) {
  const user = await requireUser("/orders");
  await cleanupExpiredShippedOrders(user.role === Role.CUSTOMER ? user.id : undefined);
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
}

export async function refreshOrderTrackingAction(
  orderId: string,
  _previous: TrackingActionState
): Promise<TrackingActionState> {
  const user = await requireUser("/orders");
  await cleanupExpiredShippedOrders(user.role === Role.CUSTOMER ? user.id : undefined);

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { error: "Order not found." };
  if (user.role !== Role.ADMIN && order.userId !== user.id) redirect("/forbidden");
  if (!order.trackingNumber) return { error: "No tracking number has been added yet." };

  try {
    const trackingDetails = await fetchFourPxTrackingDetails(order.trackingNumber);
    const trackingUpdatedAt = new Date();

    await prisma.order.update({
      where: { id: orderId },
      data: {
        trackingDetails,
        trackingUpdatedAt,
        trackingLastError: null
      }
    });

    revalidatePath("/orders");
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${orderId}`);
    return {
      success: "Tracking details refreshed.",
      trackingDetails,
      trackingUpdatedAt: trackingUpdatedAt.toISOString()
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not refresh tracking details.";
    await prisma.order.update({
      where: { id: orderId },
      data: { trackingLastError: message }
    });

    revalidatePath(`/orders/${orderId}`);
    revalidatePath(`/admin/orders/${orderId}`);
    return { error: message };
  }
}
