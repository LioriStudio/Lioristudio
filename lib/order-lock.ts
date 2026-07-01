import { OrderStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { parseSizeStocks, stockForSize, stringifySizeStocks } from "@/lib/stock";

export const ORDER_PAYMENT_MINUTES = 30;
export const ORDER_DELIVERY_DAYS = 7;

export function orderPaymentExpiresAt(from = new Date()) {
  return new Date(from.getTime() + ORDER_PAYMENT_MINUTES * 60 * 1000);
}

export function orderDeliveryExpiresAt(from = new Date()) {
  return new Date(from.getTime() + ORDER_DELIVERY_DAYS * 24 * 60 * 60 * 1000);
}

type OrderWithItems = Prisma.OrderGetPayload<{
  include: { items: true };
}>;

export async function releaseOrderStock(tx: Prisma.TransactionClient, order: OrderWithItems) {
  if (order.stockReleased) return;

  for (const item of order.items) {
    if (!item.productId) continue;
    const product = await tx.product.findUnique({ where: { id: item.productId } });
    if (!product) continue;

    const stocks = parseSizeStocks(product.sizeStocks);
    stocks[item.selectedSize] = stockForSize(stocks, item.selectedSize) + item.quantity;
    await tx.product.update({
      where: { id: item.productId },
      data: { sizeStocks: stringifySizeStocks(stocks) }
    });
  }

  await tx.order.update({
    where: { id: order.id },
    data: { stockReleased: true }
  });
}

export async function tryLockOrderStock(tx: Prisma.TransactionClient, order: OrderWithItems) {
  if (!order.stockReleased) return { ok: true as const };

  const groups = new Map<string, {
    productId: string | null;
    productName: string;
    selectedSize: string;
    quantity: number;
  }>();

  for (const item of order.items) {
    const key = `${item.productId || "missing"}:${item.selectedSize}`;
    const existing = groups.get(key);
    groups.set(key, {
      productId: item.productId,
      productName: item.productNameSnapshot,
      selectedSize: item.selectedSize,
      quantity: (existing?.quantity || 0) + item.quantity
    });
  }

  for (const item of groups.values()) {
    if (!item.productId) return { ok: false as const, message: `${item.productName} is no longer available.` };

    const product = await tx.product.findUnique({ where: { id: item.productId } });
    if (!product) {
      return { ok: false as const, message: `${item.productName} is no longer available.` };
    }

    const stocks = parseSizeStocks(product.sizeStocks);
    const stock = stockForSize(stocks, item.selectedSize);
    if (item.quantity > stock) {
      return {
        ok: false as const,
        message: `${item.productName} / ${item.selectedSize} has ${stock} set(s) left. Please update quantity.`
      };
    }
  }

  for (const item of groups.values()) {
    if (!item.productId) continue;
    const product = await tx.product.findUnique({ where: { id: item.productId } });
    if (!product) continue;

    const stocks = parseSizeStocks(product.sizeStocks);
    stocks[item.selectedSize] = stockForSize(stocks, item.selectedSize) - item.quantity;
    await tx.product.update({
      where: { id: item.productId },
      data: { sizeStocks: stringifySizeStocks(stocks) }
    });
  }

  await tx.order.update({
    where: { id: order.id },
    data: { stockReleased: false }
  });

  return { ok: true as const };
}

export async function cleanupExpiredPendingOrders(userId?: string) {
  const expiredOrders = await prisma.order.findMany({
    where: {
      ...(userId ? { userId } : {}),
      status: OrderStatus.PENDING_PAYMENT,
      paymentExpiresAt: { lte: new Date() }
    },
    include: { items: true }
  });

  if (!expiredOrders.length) return 0;

  await prisma.$transaction(async (tx) => {
    for (const order of expiredOrders) {
      const freshOrder = await tx.order.findUnique({
        where: { id: order.id },
        include: { items: true }
      });
      if (!freshOrder || freshOrder.status !== OrderStatus.PENDING_PAYMENT) continue;
      if (freshOrder.paymentExpiresAt && freshOrder.paymentExpiresAt > new Date()) continue;

      await releaseOrderStock(tx, freshOrder);
      await tx.order.update({
        where: { id: freshOrder.id },
        data: { status: OrderStatus.CANCELLED }
      });
    }
  });

  return expiredOrders.length;
}

export async function cleanupExpiredShippedOrders(userId?: string) {
  const expiredOrders = await prisma.order.findMany({
    where: {
      ...(userId ? { userId } : {}),
      status: OrderStatus.SHIPPED,
      deliveryExpiresAt: { lte: new Date() }
    },
    select: { id: true }
  });

  if (!expiredOrders.length) return 0;

  await prisma.order.updateMany({
    where: { id: { in: expiredOrders.map((order) => order.id) }, status: OrderStatus.SHIPPED },
    data: { status: OrderStatus.COMPLETED, completedAt: new Date() }
  });

  return expiredOrders.length;
}
