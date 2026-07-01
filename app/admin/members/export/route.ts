import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { excelAmount, excelResponse } from "@/lib/excel";
import { cleanText, formatDate } from "@/lib/format";
import {
  memberAddressText,
  memberCountryText,
  memberEmail,
  memberOrderTotal,
  PASSWORD_ADMIN_COPY
} from "@/lib/member-utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await requireAdmin();
  const url = new URL(request.url);
  const isArchived = url.searchParams.get("tab") === "archived";
  const searchQuery = cleanText(url.searchParams.get("q") || "", 140);

  const members = await prisma.user.findMany({
    where: {
      role: "CUSTOMER",
      archivedAt: isArchived ? { not: null } : null,
      ...(searchQuery
        ? {
            OR: [
              { email: { contains: searchQuery } },
              { archivedEmail: { contains: searchQuery } },
              { nickname: { contains: searchQuery } },
              { phone: { contains: searchQuery } },
              { addressLine1: { contains: searchQuery } },
              {
                addresses: {
                  some: {
                    OR: [
                      { label: { contains: searchQuery } },
                      { state: { contains: searchQuery } },
                      { city: { contains: searchQuery } },
                      { addressLine1: { contains: searchQuery } },
                      { addressLine2: { contains: searchQuery } },
                      { postalCode: { contains: searchQuery } }
                    ]
                  }
                }
              }
            ]
          }
        : {})
    },
    include: {
      addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] },
      orders: { select: { totalCnySnapshot: true } }
    },
    orderBy: { createdAt: "desc" }
  });

  return excelResponse(
    isArchived ? "liori-archived-members.xls" : "liori-members.xls",
    ["Nickname", "Email", "Password", "Phone", "Country", "Address", "Orders", "RMB Currency", "RMB Total", "Joined", "Actions"],
    members.map((member) => [
      member.nickname || "-",
      memberEmail(member),
      PASSWORD_ADMIN_COPY,
      member.phone || "-",
      memberCountryText(member),
      memberAddressText(member.addresses),
      member.orders.length,
      "CNY",
      excelAmount(memberOrderTotal(member.orders)),
      formatDate(member.createdAt),
      isArchived ? "Restore" : "Order Details / Delete"
    ])
  );
}
