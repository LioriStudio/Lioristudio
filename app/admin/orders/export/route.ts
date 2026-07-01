import { OrderStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { ORDER_STATUS_COPY } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { excelAmount, excelResponse } from "@/lib/excel";
import { cleanText, formatDate } from "@/lib/format";
import { memberEmail } from "@/lib/member-utils";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders } from "@/lib/order-lock";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await requireAdmin();
  await cleanupExpiredPendingOrders();
  await cleanupExpiredShippedOrders();

  const url = new URL(request.url);
  const activeStatus = url.searchParams.get("status") || "ALL";
  const searchQuery = cleanText(url.searchParams.get("q") || "", 140);
  const where =
    activeStatus !== "ALL" && Object.values(OrderStatus).includes(activeStatus as OrderStatus)
      ? { status: activeStatus as OrderStatus }
      : {};
  const searchWhere = searchQuery
    ? {
        OR: [
          { orderNumber: { contains: searchQuery } },
          { productNameSnapshot: { contains: searchQuery } },
          { selectedSize: { contains: searchQuery } },
          { fullName: { contains: searchQuery } },
          { phone: { contains: searchQuery } },
          { email: { contains: searchQuery } },
          { country: { contains: searchQuery } },
          { state: { contains: searchQuery } },
          { city: { contains: searchQuery } },
          { addressLine1: { contains: searchQuery } },
          { postalCode: { contains: searchQuery } },
          { orderNote: { contains: searchQuery } },
          { trackingNumber: { contains: searchQuery } },
          {
            user: {
              is: {
                OR: [
                  { email: { contains: searchQuery } },
                  { archivedEmail: { contains: searchQuery } },
                  { nickname: { contains: searchQuery } },
                  { phone: { contains: searchQuery } }
                ]
              }
            }
          },
          { items: { some: { productNameSnapshot: { contains: searchQuery } } } }
        ]
      }
    : {};

  const orders = await prisma.order.findMany({
    where: {
      ...where,
      ...searchWhere
    },
    include: { user: true, items: true },
    orderBy: { createdAt: "desc" }
  });

  return excelResponse(
    "liori-orders.xls",
    [
      "Order",
      "Nickname",
      "Email",
      "Items",
      "Qty",
      "Local Currency",
      "Local Amount",
      "RMB Currency",
      "RMB Amount",
      "Status",
      "Created"
    ],
    orders.map((order) => {
      const totalQty = order.items.length ? order.items.reduce((total, item) => total + item.quantity, 0) : 1;
      const itemSummary = order.items.length
        ? order.items.map((item) => `${item.productNameSnapshot} / ${item.selectedSize} x${item.quantity}`).join("; ")
        : `${order.productNameSnapshot} / ${order.selectedSize}`;

      return [
        order.orderNumber,
        order.user.nickname || "-",
        memberEmail(order.user),
        itemSummary,
        totalQty,
        order.productCurrencySnapshot,
        excelAmount(order.productPriceSnapshot),
        "CNY",
        excelAmount(order.totalCnySnapshot),
        ORDER_STATUS_COPY[order.status],
        formatDate(order.createdAt)
      ];
    })
  );
}
