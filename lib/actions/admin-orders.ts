"use server";

import { OrderStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cleanText } from "@/lib/format";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders, orderDeliveryExpiresAt, releaseOrderStock } from "@/lib/order-lock";
import { normalizeTrackingNumber } from "@/lib/tracking";
import type { ActionState } from "@/lib/actions/types";

export async function approvePaymentAction(orderId: string) {
  await requireAdmin();
  await cleanupExpiredPendingOrders();
  await cleanupExpiredShippedOrders();
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.status !== OrderStatus.PAYMENT_SUBMITTED || order.stockReleased) {
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${orderId}`);
    return;
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { status: OrderStatus.PAYMENT_APPROVED, rejectReason: null }
  });
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/orders");
}

export async function rejectPaymentAction(orderId: string, formData: FormData) {
  await requireAdmin();
  await cleanupExpiredPendingOrders();
  await cleanupExpiredShippedOrders();
  const rejectReason =
    cleanText(formData.get("rejectReason"), 500) ||
    "Payment screenshot unclear, please upload again.";

  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true }
    });
    if (!order || order.status !== OrderStatus.PAYMENT_SUBMITTED || order.stockReleased) return;

    await releaseOrderStock(tx, order);
    await tx.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.REJECTED,
        rejectReason
      }
    });
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/orders");
}

export async function markAsShippedAction(
  orderId: string,
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();
  await cleanupExpiredPendingOrders();
  await cleanupExpiredShippedOrders();
  const trackingNumber = normalizeTrackingNumber(cleanText(formData.get("trackingNumber"), 120));
  if (!trackingNumber) return { error: "Tracking number is required before marking the order as shipped." };

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.status !== OrderStatus.PAYMENT_APPROVED) {
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${orderId}`);
    return { error: "This order cannot be marked as shipped." };
  }

  await prisma.order.update({
    where: { id: orderId },
    data: {
      status: OrderStatus.SHIPPED,
      deliveryExpiresAt: orderDeliveryExpiresAt(),
      trackingNumber,
      trackingDetails: null,
      trackingUpdatedAt: null,
      trackingLastError: null
    }
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  return { success: "Order marked as shipped." };
}

export async function updateTrackingNumberAction(
  orderId: string,
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();
  const trackingNumber = normalizeTrackingNumber(cleanText(formData.get("trackingNumber"), 120));
  if (!trackingNumber) return { error: "Tracking number is required." };

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || (order.status !== OrderStatus.SHIPPED && order.status !== OrderStatus.COMPLETED)) {
    return { error: "Tracking number can only be edited after the order has shipped." };
  }

  await prisma.order.update({
    where: { id: orderId },
    data: {
      trackingNumber,
      trackingDetails: null,
      trackingUpdatedAt: null,
      trackingLastError: null
    }
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  return { success: "Tracking number updated." };
}

export async function adminConfirmOrderReceivedAction(orderId: string) {
  await requireAdmin();
  await cleanupExpiredShippedOrders();

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.status !== OrderStatus.SHIPPED) {
    revalidatePath(`/admin/orders/${orderId}`);
    return;
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { status: OrderStatus.COMPLETED, completedAt: new Date() }
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
}
