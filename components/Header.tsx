import { Role } from "@prisma/client";
import Link from "next/link";
import { logoutAction } from "@/lib/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { releaseLegacyCartReservations } from "@/lib/cart-hold";
import { prisma } from "@/lib/db";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders } from "@/lib/order-lock";
import { cleanupExpiredSupportTickets } from "@/lib/support";

export async function Header() {
  const user = await getCurrentUser();
  await cleanupExpiredPendingOrders();
  await cleanupExpiredShippedOrders();
  await cleanupExpiredSupportTickets();
  if (user?.role === Role.CUSTOMER) {
    await releaseLegacyCartReservations(user.id);
  }
  const cartCount =
    user?.role === Role.CUSTOMER
      ? await prisma.cartItem.aggregate({
          where: { userId: user.id },
          _sum: { quantity: true }
        })
      : null;

  return (
    <header className="sticky top-0 z-50 border-b border-gold/30 bg-paper/88 backdrop-blur">
      <div className="page-shell flex min-h-20 flex-wrap items-center justify-between gap-4 py-4">
        <Link href="/" className="font-serif text-3xl font-semibold tracking-wide text-ink">
          Liori Studio
        </Link>

        <nav className="flex flex-wrap items-center justify-end gap-4 sm:gap-6">
          <Link href="/shop" className="quiet-link">
            Shop
          </Link>
          <Link href="/how-to-measure" className="quiet-link">
            How to Measure
          </Link>
          <Link href="/contact" className="quiet-link">
            Contact
          </Link>
          {user?.role === Role.CUSTOMER ? (
            <Link href="/cart" className="quiet-link">
              Cart{cartCount?._sum.quantity ? ` (${cartCount._sum.quantity})` : ""}
            </Link>
          ) : null}
          {user?.role === Role.CUSTOMER ? (
            <Link href="/orders" className="quiet-link">
              My Orders
            </Link>
          ) : !user ? (
            <Link href="/orders" className="quiet-link">
              Orders
            </Link>
          ) : null}
          {user?.role === Role.CUSTOMER ? (
            <Link href="/account" className="quiet-link">
              My Account
            </Link>
          ) : null}
          {user?.role === Role.ADMIN ? (
            <Link href="/admin" className="quiet-link text-ink">
              Admin Dashboard
            </Link>
          ) : null}
          {user ? (
            <form action={logoutAction}>
              <button type="submit" className="quiet-link">
                Logout
              </button>
            </form>
          ) : (
            <Link href="/login" className="quiet-link">
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
