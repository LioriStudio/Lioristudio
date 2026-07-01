import { SupportTicketStatus } from "@prisma/client";
import Link from "next/link";
import { SearchForm } from "@/components/SearchForm";
import { prisma } from "@/lib/db";
import { cleanText, formatDate } from "@/lib/format";
import { cleanupExpiredSupportTickets, supportSearchWhere } from "@/lib/support";

type AdminTicketsPageProps = {
  searchParams: Promise<{ q?: string; status?: string }>;
};

export const dynamic = "force-dynamic";

const ticketFilters = [
  { label: "All", value: "ALL" },
  { label: "Open", value: SupportTicketStatus.OPEN },
  { label: "Closed", value: SupportTicketStatus.CLOSED }
];

export default async function AdminTicketsPage({ searchParams }: AdminTicketsPageProps) {
  await cleanupExpiredSupportTickets();

  const query = await searchParams;
  const searchQuery = cleanText(query.q || "", 140);
  const activeStatus = query.status || "ALL";
  const statusWhere =
    activeStatus !== "ALL" && Object.values(SupportTicketStatus).includes(activeStatus as SupportTicketStatus)
      ? { status: activeStatus as SupportTicketStatus }
      : {};
  const exportParams = new URLSearchParams();
  if (activeStatus !== "ALL") exportParams.set("status", activeStatus);
  if (searchQuery) exportParams.set("q", searchQuery);
  const exportHref = `/admin/tickets/export${exportParams.toString() ? `?${exportParams.toString()}` : ""}`;
  const clearParams = new URLSearchParams();
  if (activeStatus !== "ALL") clearParams.set("status", activeStatus);
  const clearHref = `/admin/tickets${clearParams.toString() ? `?${clearParams.toString()}` : ""}`;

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-kicker">customer care</p>
          <h2 className="font-serif text-5xl font-semibold">Support Tickets</h2>
        </div>
        <a href={exportHref} className="fine-button px-4 py-2">
          Export Excel
        </a>
      </div>

      <SearchForm
        action="/admin/tickets"
        query={searchQuery}
        placeholder="Search tickets by number, email, nickname, or message"
        hiddenFields={{ status: activeStatus !== "ALL" ? activeStatus : undefined }}
        clearHref={clearHref}
      />

      <div className="flex flex-wrap gap-2">
        {ticketFilters.map((filter) => {
          const params = new URLSearchParams();
          if (filter.value !== "ALL") params.set("status", filter.value);
          if (searchQuery) params.set("q", searchQuery);
          return (
            <Link
              key={filter.value}
              href={`/admin/tickets${params.toString() ? `?${params.toString()}` : ""}`}
              className={activeStatus === filter.value ? "dark-button px-4 py-2" : "fine-button px-4 py-2"}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      <section className="ornate-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] text-left text-sm">
            <thead className="border-b border-gold/30 text-xs uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="px-5 py-4">Ticket</th>
                <th className="px-5 py-4">Nickname</th>
                <th className="px-5 py-4">Email</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Last Message</th>
                <th className="px-5 py-4">Created</th>
                <th className="px-5 py-4">Expires</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id} className="border-b border-gold/20">
                  <td className="px-5 py-4 font-semibold">{ticket.ticketNumber}</td>
                  <td className="px-5 py-4">{ticket.nickname}</td>
                  <td className="px-5 py-4 text-muted">{ticket.email}</td>
                  <td className="px-5 py-4">
                    <span className="status-pill">{ticket.status === SupportTicketStatus.OPEN ? "Open" : "Closed"}</span>
                  </td>
                  <td className="max-w-sm truncate px-5 py-4 text-muted">{ticket.messages[0]?.body || "-"}</td>
                  <td className="px-5 py-4 text-muted">{formatDate(ticket.createdAt)}</td>
                  <td className="px-5 py-4 text-muted">{formatDate(ticket.expiresAt)}</td>
                  <td className="px-5 py-4 text-right">
                    <Link href={`/admin/tickets/${ticket.id}`} className="fine-button px-4 py-2">
                      Details
                    </Link>
                  </td>
                </tr>
              ))}
              {!tickets.length ? (
                <tr>
                  <td className="px-5 py-10 text-center text-muted" colSpan={8}>
                    {searchQuery ? "No tickets match this search." : "No tickets yet."}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
