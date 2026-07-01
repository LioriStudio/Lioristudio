import { Role } from "@prisma/client";
import Link from "next/link";
import { SupportTicketForm } from "@/components/SupportTicketForm";
import { getCurrentUser } from "@/lib/auth";

type SupportPageProps = {
  searchParams: Promise<{ type?: string }>;
};

export default async function SupportPage({ searchParams }: SupportPageProps) {
  const query = await searchParams;
  const user = await getCurrentUser();
  const isCustomer = user?.role === Role.CUSTOMER;
  const isPasswordHelp = query.type === "password";
  const defaultMessage = isPasswordHelp
    ? "I need help resetting the password for my Liori Studio account."
    : "";

  return (
    <div className="page-shell grid min-h-[70vh] place-items-center py-14">
      <section className="ornate-panel w-full max-w-2xl p-7 md:p-9">
        <p className="section-kicker">customer care</p>
        <h1 className="mt-2 font-serif text-5xl font-semibold">Submit a Ticket</h1>
        <p className="mt-4 text-sm leading-7 text-muted">
          Send a message to Liori Studio for password help, order support, custom sizing, or after-sale questions.
          Conversations close automatically after 7 days.
        </p>
        <div className="mt-8">
          <SupportTicketForm
            defaultMessage={defaultMessage}
            defaultEmail={isCustomer ? user.email : ""}
            defaultNickname={isCustomer ? user.nickname : ""}
            lockEmail={isCustomer}
          />
        </div>
        <p className="mt-6 text-sm text-muted">
          Prefer a QR contact channel?{" "}
          <Link href="/contact" className="font-semibold text-ink underline decoration-gold underline-offset-4">
            Contact us here
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
