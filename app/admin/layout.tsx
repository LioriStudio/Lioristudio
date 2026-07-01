import Link from "next/link";
import { LayoutDashboard, MessagesSquare, Package, ReceiptText, Settings, Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <div className="page-shell py-10">
      <div className="mb-8 flex flex-col gap-4 border border-gold/35 bg-card/70 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="section-kicker">studio admin</p>
          <h1 className="font-serif text-4xl font-semibold">Liori Dashboard</h1>
        </div>
        <nav className="flex flex-wrap gap-3">
          <Link href="/admin" className="fine-button px-4 py-2">
            <LayoutDashboard size={16} /> Dashboard
          </Link>
          <Link href="/admin/products" className="fine-button px-4 py-2">
            <Package size={16} /> Products
          </Link>
          <Link href="/admin/orders" className="fine-button px-4 py-2">
            <ReceiptText size={16} /> Orders
          </Link>
          <Link href="/admin/members" className="fine-button px-4 py-2">
            <Users size={16} /> Members
          </Link>
          <Link href="/admin/tickets" className="fine-button px-4 py-2">
            <MessagesSquare size={16} /> Tickets
          </Link>
          <Link href="/admin/settings" className="fine-button px-4 py-2">
            <Settings size={16} /> Settings
          </Link>
        </nav>
      </div>
      {children}
    </div>
  );
}
