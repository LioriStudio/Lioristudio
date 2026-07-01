import Link from "next/link";
import { RegisterForm } from "@/components/AuthForms";

export default function RegisterPage() {
  return (
    <div className="page-shell grid min-h-[70vh] place-items-center py-14">
      <div className="ornate-panel w-full max-w-lg p-7 sm:p-9">
        <p className="section-kicker">join the studio</p>
        <h1 className="mt-2 font-serif text-5xl font-semibold">Register</h1>
        <div className="mt-8">
          <RegisterForm />
        </div>
        <p className="mt-6 text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-ink underline decoration-gold underline-offset-4">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
