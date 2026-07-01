import Link from "next/link";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import { prisma } from "@/lib/db";
import { hashResetToken } from "@/lib/password-reset";

type ResetPasswordPageProps = {
  params: Promise<{ token: string }>;
};

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({ params }: ResetPasswordPageProps) {
  const { token } = await params;
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashResetToken(token) },
    include: { user: true }
  });
  const valid = Boolean(
    resetToken &&
      !resetToken.usedAt &&
      resetToken.expiresAt > new Date() &&
      !resetToken.user.archivedAt
  );

  return (
    <div className="page-shell grid min-h-[70vh] place-items-center py-14">
      <section className="ornate-panel w-full max-w-md p-7 sm:p-9">
        <p className="section-kicker">account care</p>
        <h1 className="mt-2 font-serif text-5xl font-semibold">Reset Password</h1>
        {valid ? (
          <div className="mt-8">
            <ResetPasswordForm token={token} />
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              This password reset link is invalid or expired.
            </p>
            <Link href="/support?type=password" className="fine-button w-full">
              Submit a New Ticket
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
