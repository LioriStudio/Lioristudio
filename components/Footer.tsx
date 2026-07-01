import Link from "next/link";
import { CookiePreferencesButton } from "@/components/CookiePreferencesButton";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-gold/30 bg-card/60">
      <div className="page-shell flex flex-col gap-4 py-10 text-sm text-muted lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="font-serif text-xl text-ink">Liori Studio</p>
          <p>Custom handmade press-on nail sets for quiet, elegant rituals.</p>
        </div>
        <nav className="flex flex-wrap gap-4">
          <Link href="/contact" className="underline decoration-gold underline-offset-4 transition hover:text-ink">
            Contact Us
          </Link>
          <Link href="/privacy" className="underline decoration-gold underline-offset-4 transition hover:text-ink">
            Privacy Policy
          </Link>
          <Link href="/cookies" className="underline decoration-gold underline-offset-4 transition hover:text-ink">
            Cookie Policy
          </Link>
          <CookiePreferencesButton />
        </nav>
      </div>
    </footer>
  );
}
