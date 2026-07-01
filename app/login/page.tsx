import Link from "next/link";
import { LoginForm } from "@/components/AuthForms";
import { getSafeNext } from "@/lib/format";

type LoginPageProps = {
  searchParams: Promise<{ next?: string; notice?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const query = await searchParams;
  const notice =
    query.notice === "login-required"
      ? "Please login before continuing your order."
      : query.notice === "password-reset"
        ? "Your password has been reset. Please log in."
        : "";

  return (
    <div className="page-shell grid min-h-[70vh] place-items-center py-14">
      <div className="ornate-panel w-full max-w-md p-7 sm:p-9">
        <p className="section-kicker">welcome back</p>
        <h1 className="mt-2 font-serif text-5xl font-semibold">Login</h1>
        <div className="mt-8">
          <LoginForm next={getSafeNext(query.next)} notice={notice} />
        </div>
        <p className="mt-6 text-sm text-muted">
          New to Liori Studio?{" "}
          <Link href="/register" className="font-semibold text-ink underline decoration-gold underline-offset-4">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
