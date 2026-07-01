import { Role, SupportTicketStatus } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";
import { CopyValueButton } from "@/components/CopyValueButton";
import { lookupSupportTicketAction } from "@/lib/actions/support";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { resolveQrImage } from "@/lib/qr";
import { cleanupExpiredSupportTickets } from "@/lib/support";

export const dynamic = "force-dynamic";

type QrCardProps = {
  title: string;
  description: string;
  imagePath: string;
  uploaded: boolean;
};

type ContactPageProps = {
  searchParams: Promise<{ ticketError?: string }>;
};

function QrCard({ title, description, imagePath, uploaded }: QrCardProps) {
  return (
    <div className="paper-card p-6">
      <div className="relative aspect-square overflow-hidden border border-gold/35 bg-card">
        {uploaded ? (
          <Image
            src={imagePath}
            alt={`${title} QR code`}
            fill
            unoptimized
            sizes="420px"
            className="object-contain p-5"
          />
        ) : (
          <div className="grid h-full place-items-center bg-paper p-8 text-center">
            <div>
              <p className="font-serif text-3xl">{title}</p>
              <p className="mt-3 text-sm leading-6 text-muted">QR code is not uploaded yet.</p>
            </div>
          </div>
        )}
      </div>
      <div className="mt-5">
        <h2 className="font-serif text-3xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
      </div>
    </div>
  );
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const query = await searchParams;
  await cleanupExpiredSupportTickets();
  const user = await getCurrentUser();
  const [wechatQr, whatsappQr, tickets] = await Promise.all([
    resolveQrImage("wechat"),
    resolveQrImage("whatsapp"),
    user?.role === Role.CUSTOMER
      ? prisma.supportTicket.findMany({
          where: { email: user.email },
          include: {
            messages: {
              orderBy: { createdAt: "desc" },
              take: 1
            }
          },
          orderBy: { updatedAt: "desc" }
        })
      : Promise.resolve([])
  ]);
  const ticketError =
    query.ticketError === "invalid"
      ? "Please enter a valid ticket number."
      : query.ticketError === "not-found"
        ? "No ticket matches that number."
        : "";

  return (
    <div className="page-shell py-14">
      <section className="ornate-panel p-7 md:p-10">
        <p className="section-kicker">atelier support</p>
        <div className="mt-2 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-serif text-5xl font-semibold">Contact Us</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">
              Reach Liori Studio through WeChat or WhatsApp for sizing, custom sets, order updates, and after-sale support.
            </p>
          </div>
          <Link href="/support" className="fine-button px-5 py-3">
            Submit a Ticket
          </Link>
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1fr_0.85fr]">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1">
        <QrCard
          title="WeChat"
          description="Scan to contact our studio team on WeChat."
          imagePath={wechatQr.src}
          uploaded={wechatQr.uploaded}
        />
        <QrCard
          title="WhatsApp"
          description="Scan to contact our studio team on WhatsApp."
          imagePath={whatsappQr.src}
          uploaded={whatsappQr.uploaded}
        />
        </div>

        <div className="space-y-6">
          <section className="ornate-panel p-6">
            <p className="section-kicker">ticket lookup</p>
            <h2 className="font-serif text-4xl font-semibold">Find Your Ticket</h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              Enter your ticket number to reopen the conversation page.
            </p>
            <form action={lookupSupportTicketAction} className="mt-5 space-y-4">
              {ticketError ? (
                <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{ticketError}</p>
              ) : null}
              <label className="block">
                <span className="field-label">Ticket Number</span>
                <input
                  className="field-input"
                  name="ticketNumber"
                  placeholder="20260630K7F4Q9ZM"
                  autoComplete="off"
                  required
                />
              </label>
              <button type="submit" className="dark-button w-full">
                Open Ticket
              </button>
            </form>
          </section>

          {user?.role === Role.CUSTOMER ? (
            <section className="ornate-panel p-6">
              <p className="section-kicker">your tickets</p>
              <h2 className="font-serif text-4xl font-semibold">Ticket History</h2>
              <p className="mt-3 text-sm leading-6 text-muted">
                Tickets are matched by your account email, including tickets submitted before login.
              </p>
              <div className="mt-5 space-y-3">
                {tickets.map((ticket) => (
                  <div key={ticket.id} className="border border-gold/25 bg-card/70 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <Link
                          href={`/support/${ticket.publicToken}`}
                          className="font-mono text-sm font-semibold underline decoration-gold underline-offset-4"
                        >
                          {ticket.ticketNumber}
                        </Link>
                        <p className="mt-2 text-xs text-muted">{formatDate(ticket.createdAt)}</p>
                      </div>
                      <span className="status-pill">
                        {ticket.status === SupportTicketStatus.OPEN ? "Open" : "Closed"}
                      </span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">
                      {ticket.messages[0]?.body || "No message preview."}
                    </p>
                    <div className="mt-3">
                      <CopyValueButton value={ticket.ticketNumber} label="Copy Number" className="fine-button px-3 py-2" />
                    </div>
                  </div>
                ))}
                {!tickets.length ? (
                  <p className="border border-gold/25 bg-card/70 p-4 text-sm text-muted">
                    No tickets matched this account email yet.
                  </p>
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
      </section>
    </div>
  );
}
