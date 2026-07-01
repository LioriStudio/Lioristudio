import Link from "next/link";
import { notFound } from "next/navigation";
import { SupportMessageAuthor, SupportTicketStatus } from "@prisma/client";
import { CopyValueButton } from "@/components/CopyValueButton";
import { CustomerSupportReplyForm } from "@/components/SupportReplyForms";
import { closeCustomerTicketAction } from "@/lib/actions/support";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { cleanupExpiredSupportTickets } from "@/lib/support";

type SupportTicketPageProps = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ created?: string }>;
};

export const dynamic = "force-dynamic";

export default async function SupportTicketPage({ params, searchParams }: SupportTicketPageProps) {
  const { token } = await params;
  const query = await searchParams;
  await cleanupExpiredSupportTickets();

  const ticket = await prisma.supportTicket.findUnique({
    where: { publicToken: token },
    include: { messages: { orderBy: { createdAt: "asc" } } }
  });

  if (!ticket) notFound();
  const isOpen = ticket.status === SupportTicketStatus.OPEN;
  const justCreated = query.created === "1";

  return (
    <div className="page-shell py-14">
      <div className="mx-auto max-w-4xl space-y-8">
        {justCreated ? (
          <section className="ornate-panel p-6 md:p-8">
            <p className="section-kicker">ticket created</p>
            <h2 className="font-serif text-4xl font-semibold">Please Save Your Ticket Number</h2>
            <p className="mt-3 text-sm leading-7 text-muted">
              Keep this ticket number so you can return to this conversation from Contact Us.
            </p>
            <div className="mt-5 flex flex-col gap-3 border border-gold/30 bg-card/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-mono text-lg font-semibold">{ticket.ticketNumber}</p>
              <CopyValueButton value={ticket.ticketNumber} label="Copy Ticket Number" />
            </div>
            <p className="mt-4 text-sm leading-7 text-muted">
              For password recovery tickets, our staff may email a password change link directly to the account email.
              Please check your inbox and spam folder.
            </p>
          </section>
        ) : null}

        <section className="ornate-panel p-7 md:p-9">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="section-kicker">support ticket</p>
              <h1 className="mt-2 font-serif text-5xl font-semibold">{ticket.ticketNumber}</h1>
              <p className="mt-4 text-sm leading-7 text-muted">
                This conversation is available until {formatDate(ticket.expiresAt)} unless it is closed earlier.
              </p>
            </div>
            <span className="status-pill">{isOpen ? "Open" : "Closed"}</span>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="border border-gold/25 bg-card/60 p-4 sm:col-span-2">
              <p className="field-label">Ticket Number</p>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="break-words font-mono text-sm">{ticket.ticketNumber}</p>
                <CopyValueButton value={ticket.ticketNumber} label="Copy Number" className="fine-button px-3 py-2" />
              </div>
            </div>
            <div className="border border-gold/25 bg-card/60 p-4">
              <p className="field-label">Email</p>
              <p className="mt-2 break-words text-sm">{ticket.email}</p>
            </div>
            <div className="border border-gold/25 bg-card/60 p-4">
              <p className="field-label">Nickname</p>
              <p className="mt-2 text-sm">{ticket.nickname}</p>
            </div>
          </div>
        </section>

        <section className="ornate-panel p-6 md:p-8">
          <div className="space-y-4">
            {ticket.messages.map((message) => {
              const isAdmin = message.author === SupportMessageAuthor.ADMIN;
              return (
                <div
                  key={message.id}
                  className={`border border-gold/25 p-4 ${isAdmin ? "bg-paper" : "bg-card/70"}`}
                >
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

        {isOpen ? (
          <section className="ornate-panel p-6 md:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1">
                <p className="section-kicker">reply</p>
                <h2 className="font-serif text-4xl font-semibold">Continue the Conversation</h2>
                <div className="mt-5">
                  <CustomerSupportReplyForm publicToken={ticket.publicToken} />
                </div>
              </div>
              <form action={closeCustomerTicketAction.bind(null, ticket.publicToken)}>
                <button type="submit" className="fine-button px-4 py-2">
                  Close Conversation
                </button>
              </form>
            </div>
          </section>
        ) : (
          <section className="paper-card p-6 text-sm text-muted">
            This conversation is closed. You can{" "}
            <Link href="/support" className="font-semibold text-ink underline decoration-gold underline-offset-4">
              submit a new ticket
            </Link>
            {" "}if you need more help.
          </section>
        )}
      </div>
    </div>
  );
}
