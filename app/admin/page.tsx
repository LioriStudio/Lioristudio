import Link from "next/link";
import { OrderStatus } from "@prisma/client";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { prisma } from "@/lib/db";
import { formatCny, formatDate, formatMoney } from "@/lib/format";
import { memberEmail } from "@/lib/member-utils";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders } from "@/lib/order-lock";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await cleanupExpiredPendingOrders();
  await cleanupExpiredShippedOrders();

  const [productCount, submittedCount, shippedCount, recentOrders] = await Promise.all([
    prisma.product.count(),
    prisma.order.count({ where: { status: OrderStatus.PAYMENT_SUBMITTED } }),
    prisma.order.count({ where: { status: OrderStatus.SHIPPED } }),
    prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: { user: true }
    })
  ]);

  const cards = [
    { label: "Products", value: productCount },
    { label: "Payments to Review", value: submittedCount },
    { label: "In Transit Orders", value: shippedCount }
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <article key={card.label} className="paper-card p-6">
            <p className="text-xs uppercase tracking-[0.18em] text-gold">{card.label}</p>
            <p className="mt-3 font-serif text-5xl font-semibold">{card.value}</p>
          </article>
        ))}
      </div>

      <section className="ornate-panel p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="section-kicker">recent</p>
            <h2 className="font-serif text-4xl font-semibold">Recent Orders</h2>
          </div>
          <Link href="/admin/orders" className="fine-button">View All</Link>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead className="border-b border-gold/30 text-xs uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="py-3 pr-4">Order</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Product</th>
                <th className="py-3 pr-4">Local Amount</th>
                <th className="py-3 pr-4">RMB Amount</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Created</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order) => (
                <tr key={order.id} className="border-b border-gold/20">
                  <td className="py-4 pr-4">
                    <Link href={`/admin/orders/${order.id}`} className="font-semibold underline decoration-gold underline-offset-4">
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className="py-4 pr-4 text-muted">{memberEmail(order.user)}</td>
                  <td className="py-4 pr-4">{order.productNameSnapshot}</td>
                  <td className="py-4 pr-4">{formatMoney(order.productPriceSnapshot, order.productCurrencySnapshot)}</td>
                  <td className="py-4 pr-4">{formatCny(order.totalCnySnapshot)}</td>
                  <td className="py-4 pr-4"><OrderStatusBadge status={order.status} /></td>
                  <td className="py-4 pr-4 text-muted">{formatDate(order.createdAt)}</td>
                </tr>
              ))}
              {!recentOrders.length ? (
                <tr>
                  <td className="py-8 text-center text-muted" colSpan={7}>No orders yet.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
