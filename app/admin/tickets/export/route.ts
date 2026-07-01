import { SupportTicketStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { excelResponse } from "@/lib/excel";
import { cleanText, formatDate } from "@/lib/format";
import { cleanupExpiredSupportTickets, supportSearchWhere } from "@/lib/support";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await requireAdmin();
  await cleanupExpiredSupportTickets();

  const url = new URL(request.url);
  const searchQuery = cleanText(url.searchParams.get("q") || "", 140);
  const activeStatus = url.searchParams.get("status") || "ALL";
  const statusWhere =
    activeStatus !== "ALL" && Object.values(SupportTicketStatus).includes(activeStatus as SupportTicketStatus)
      ? { status: activeStatus as SupportTicketStatus }
      : {};

  const tickets = await prisma.supportTicket.findMany({
    where: {
      ...statusWhere,
      ...supportSearchWhere(searchQuery)
    },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1
      }
    },
    orderBy: { updatedAt: "desc" }
  });

  return excelResponse(
    "liori-support-tickets.xls",
    ["Ticket", "Nickname", "Email", "Status", "Last Message", "Created", "Expires", "Closed"],
    tickets.map((ticket) => [
      ticket.ticketNumber,
      ticket.nickname,
      ticket.email,
      ticket.status === SupportTicketStatus.OPEN ? "Open" : "Closed",
      ticket.messages[0]?.body || "-",
      formatDate(ticket.createdAt),
      formatDate(ticket.expiresAt),
      ticket.closedAt ? formatDate(ticket.closedAt) : "-"
    ])
  );
}
