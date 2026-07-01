import { Role, SupportMessageAuthor, SupportTicketStatus } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminSupportReplyForm } from "@/components/SupportReplyForms";
import { TicketResetLinkButton } from "@/components/TicketResetLinkButton";
import { closeAdminTicketAction } from "@/lib/actions/support";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { cleanupExpiredSupportTickets } from "@/lib/support";

type AdminTicketDetailPageProps = {
  params: Promise<{ id: string }>;
};

export const dynamic = "force-dynamic";

export default async function AdminTicketDetailPage({ params }: AdminTicketDetailPageProps) {
  const { id } = await params;
  await cleanupExpiredSupportTickets();

  const ticket = await prisma.supportTicket.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: "asc" } } }
  });
  if (!ticket) notFound();

  const customer = await prisma.user.findFirst({
    where: { email: ticket.email, role: Role.CUSTOMER, archivedAt: null },
    select: { id: true, nickname: true, email: true }
  });
  const isOpen = ticket.status === SupportTicketStatus.OPEN;

  return (
    <div className="space-y-8">
      <section className="ornate-panel p-6 md:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="section-kicker">ticket detail</p>
            <h2 className="font-serif text-5xl font-semibold">{ticket.ticketNumber}</h2>
            <p className="mt-4 text-sm leading-7 text-muted">
              Customer link:{" "}
              <Link href={`/support/${ticket.publicToken}`} className="font-semibold text-ink underline decoration-gold underline-offset-4">
                /support/{ticket.publicToken}
              </Link>
            </p>
          </div>
          <span className="status-pill">{isOpen ? "Open" : "Closed"}</span>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <div className="border border-gold/25 bg-card/60 p-4">
            <p className="field-label">Nickname</p>
            <p className="mt-2 text-sm">{ticket.nickname}</p>
          </div>
          <div className="border border-gold/25 bg-card/60 p-4">
            <p className="field-label">Email</p>
            <p className="mt-2 break-words text-sm">{ticket.email}</p>
          </div>
          <div className="border border-gold/25 bg-card/60 p-4">
            <p className="field-label">Created</p>
            <p className="mt-2 text-sm">{formatDate(ticket.createdAt)}</p>
          </div>
          <div className="border border-gold/25 bg-card/60 p-4">
            <p className="field-label">Expires</p>
            <p className="mt-2 text-sm">{formatDate(ticket.expiresAt)}</p>
          </div>
        </div>

        <div className="mt-6 border border-gold/25 bg-card/60 p-4">
          <p className="field-label">Matched Account</p>
          {customer ? (
            <p className="mt-2 text-sm">
              <Link href={`/admin/members/${customer.id}`} className="font-semibold underline decoration-gold underline-offset-4">
                {customer.nickname || customer.email}
              </Link>
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted">No active customer account matches this email.</p>
          )}
        </div>
      </section>

      <section className="ornate-panel p-6 md:p-8">
        <p className="section-kicker">conversation</p>
        <h3 className="font-serif text-4xl font-semibold">Messages</h3>
        <div className="mt-6 space-y-4">
          {ticket.messages.map((message) => {
            const isAdmin = message.author === SupportMessageAuthor.ADMIN;
            return (
              <div key={message.id} className={`border border-gold/25 p-4 ${isAdmin ? "bg-paper" : "bg-card/70"}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="field-label">{isAdmin ? "Liori Studio" : ticket.nickname}</p>
                  <p className="text-xs text-muted">{formatDate(message.createdAt)}</p>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted">{message.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_0.85fr]">
        <div className="ornate-panel p-6 md:p-8">
          <p className="section-kicker">reply</p>
          <h3 className="font-serif text-4xl font-semibold">Admin Response</h3>
          <div className="mt-5">
            {isOpen ? (
              <AdminSupportReplyForm ticketId={ticket.id} />
            ) : (
              <p className="border border-gold/35 bg-paper px-4 py-3 text-sm text-muted">
                This conversation is closed.
              </p>
            )}
          </div>
        </div>

        <aside className="ornate-panel p-6 md:p-8">
          <p className="section-kicker">tools</p>
          <h3 className="font-serif text-4xl font-semibold">Password Help</h3>
          <div className="mt-5 space-y-5">
            <TicketResetLinkButton ticketId={ticket.id} />
            {isOpen ? (
              <form action={closeAdminTicketAction.bind(null, ticket.id)}>
                <button type="submit" className="fine-button px-4 py-2">
                  Close Conversation
                </button>
              </form>
            ) : null}
          </div>
        </aside>
      </section>
    </div>
  );
}
