import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { parseSizeStocks, stockForSize, stringifySizeStocks } from "@/lib/stock";

type CartStockItem = {
  id: string;
  productId: string;
  selectedSize: string;
  quantity: number;
  reserved: boolean;
};

export async function restoreReservedCartStock(tx: Prisma.TransactionClient, item: CartStockItem) {
  if (!item.reserved || item.quantity <= 0) return;

  const product = await tx.product.findUnique({ where: { id: item.productId } });
  if (!product) return;

  const stocks = parseSizeStocks(product.sizeStocks);
  stocks[item.selectedSize] = stockForSize(stocks, item.selectedSize) + item.quantity;

  await tx.product.update({
    where: { id: item.productId },
    data: { sizeStocks: stringifySizeStocks(stocks) }
  });
}

export async function releaseLegacyCartReservations(userId?: string) {
  const reservedItems = await prisma.cartItem.findMany({
    where: {
      ...(userId ? { userId } : {}),
      reserved: true
    }
  });

  if (!reservedItems.length) return 0;

  await prisma.$transaction(async (tx) => {
    for (const item of reservedItems) {
      const freshItem = await tx.cartItem.findUnique({ where: { id: item.id } });
      if (!freshItem?.reserved) continue;

      await restoreReservedCartStock(tx, freshItem);
      await tx.cartItem.update({
        where: { id: freshItem.id },
        data: {
          reserved: false,
          expiresAt: null
        }
      });
    }
  });

  return reservedItems.length;
}
