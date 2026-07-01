import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { ORDER_STATUS_COPY } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { excelAmount, excelResponse } from "@/lib/excel";
import { formatDate } from "@/lib/format";
import { memberEmail } from "@/lib/member-utils";

type MemberOrdersExportProps = {
  params: Promise<{ id: string }>;
};

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: MemberOrdersExportProps) {
  await requireAdmin();
  const { id } = await params;

  const member = await prisma.user.findUnique({
    where: { id },
    include: {
      orders: {
        include: { items: true },
        orderBy: { createdAt: "desc" }
      }
    }
  });

  if (!member || member.role !== "CUSTOMER") notFound();

  return excelResponse(
    `liori-member-${memberEmail(member).replace(/[^a-z0-9_-]+/gi, "-")}-orders.xls`,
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
    member.orders.map((order) => {
      const totalQty = order.items.length ? order.items.reduce((sum, item) => sum + item.quantity, 0) : 1;
      const itemSummary = order.items.length
        ? order.items.map((item) => `${item.productNameSnapshot} / ${item.selectedSize} x${item.quantity}`).join("; ")
        : `${order.productNameSnapshot} / ${order.selectedSize}`;

      return [
        order.orderNumber,
        member.nickname || "-",
        memberEmail(member),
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
