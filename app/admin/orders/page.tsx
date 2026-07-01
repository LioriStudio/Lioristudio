import { OrderStatus } from "@prisma/client";
import Link from "next/link";
import { SearchForm } from "@/components/SearchForm";
import { ADMIN_ORDER_FILTERS } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { cleanText, formatCny, formatDate, formatMoney } from "@/lib/format";
import { memberEmail } from "@/lib/member-utils";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders } from "@/lib/order-lock";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

export const dynamic = "force-dynamic";

type AdminOrdersPageProps = {
  searchParams: Promise<{ status?: string; q?: string }>;
};

export default async function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  await cleanupExpiredPendingOrders();
  await cleanupExpiredShippedOrders();

  const query = await searchParams;
  const activeStatus = query.status || "ALL";
  const searchQuery = cleanText(query.q || "", 140);
  const where =
    activeStatus !== "ALL" && Object.values(OrderStatus).includes(activeStatus as OrderStatus)
      ? { status: activeStatus as OrderStatus }
      : {};
  const searchWhere = searchQuery
    ? {
        OR: [
          { orderNumber: { contains: searchQuery } },
          { productNameSnapshot: { contains: searchQuery } },
          { selectedSize: { contains: searchQuery } },
          { fullName: { contains: searchQuery } },
          { phone: { contains: searchQuery } },
          { email: { contains: searchQuery } },
          { country: { contains: searchQuery } },
          { state: { contains: searchQuery } },
          { city: { contains: searchQuery } },
          { addressLine1: { contains: searchQuery } },
          { postalCode: { contains: searchQuery } },
          { orderNote: { contains: searchQuery } },
          { trackingNumber: { contains: searchQuery } },
          {
            user: {
              is: {
                OR: [
                  { email: { contains: searchQuery } },
                  { archivedEmail: { contains: searchQuery } },
                  { nickname: { contains: searchQuery } },
                  { phone: { contains: searchQuery } }
                ]
              }
            }
          },
          { items: { some: { productNameSnapshot: { contains: searchQuery } } } }
        ]
      }
    : {};
  const exportParams = new URLSearchParams();
  if (activeStatus !== "ALL") exportParams.set("status", activeStatus);
  if (searchQuery) exportParams.set("q", searchQuery);
  const exportHref = `/admin/orders/export${exportParams.toString() ? `?${exportParams.toString()}` : ""}`;
  const clearParams = new URLSearchParams();
  if (activeStatus !== "ALL") clearParams.set("status", activeStatus);
  const clearHref = `/admin/orders${clearParams.toString() ? `?${clearParams.toString()}` : ""}`;

  const orders = await prisma.order.findMany({
    where: {
      ...where,
      ...searchWhere
    },
    include: { user: true, items: true },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-kicker">payments</p>
          <h2 className="font-serif text-5xl font-semibold">Order Management</h2>
        </div>
        <a href={exportHref} className="fine-button px-4 py-2">
          Export Excel
        </a>
      </div>

      <SearchForm
        action="/admin/orders"
        query={searchQuery}
        placeholder="Search orders by order number, customer, product, phone, address, or tracking"
        hiddenFields={{ status: activeStatus !== "ALL" ? activeStatus : undefined }}
        clearHref={clearHref}
      />

      <div className="flex flex-wrap gap-2">
        {ADMIN_ORDER_FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={`/admin/orders${(() => {
              const params = new URLSearchParams();
              if (filter.value !== "ALL") params.set("status", filter.value);
              if (searchQuery) params.set("q", searchQuery);
              return params.toString() ? `?${params.toString()}` : "";
            })()}`}
            className={activeStatus === filter.value ? "dark-button px-4 py-2" : "fine-button px-4 py-2"}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      <section className="ornate-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] text-left text-sm">
            <thead className="border-b border-gold/30 text-xs uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="px-5 py-4">Order</th>
                <th className="px-5 py-4">Nickname</th>
                <th className="px-5 py-4">Email</th>
                <th className="px-5 py-4">Items</th>
                <th className="px-5 py-4">Qty</th>
                <th className="px-5 py-4">Local Amount</th>
                <th className="px-5 py-4">RMB Amount</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Created</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const totalQty = order.items.length
                  ? order.items.reduce((total, item) => total + item.quantity, 0)
                  : 1;
                const itemSummary = order.items.length
                  ? order.items.map((item) => `${item.productNameSnapshot} / ${item.selectedSize} x${item.quantity}`).join("; ")
                  : `${order.productNameSnapshot} / ${order.selectedSize}`;

                return (
                <tr key={order.id} className="border-b border-gold/20">
                  <td className="px-5 py-4">
                    <Link href={`/admin/orders/${order.id}`} className="font-semibold underline decoration-gold underline-offset-4">
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className="px-5 py-4">{order.user.nickname || "-"}</td>
                  <td className="px-5 py-4 text-muted">{memberEmail(order.user)}</td>
                  <td className="px-5 py-4">{itemSummary}</td>
                  <td className="px-5 py-4">{totalQty}</td>
                  <td className="px-5 py-4">{formatMoney(order.productPriceSnapshot, order.productCurrencySnapshot)}</td>
                  <td className="px-5 py-4">{formatCny(order.totalCnySnapshot)}</td>
                  <td className="px-5 py-4"><OrderStatusBadge status={order.status} /></td>
                  <td className="px-5 py-4 text-muted">{formatDate(order.createdAt)}</td>
                </tr>
              );
              })}
              {!orders.length ? (
                <tr>
                  <td className="px-5 py-10 text-center text-muted" colSpan={9}>
                    {searchQuery ? "No orders match this search." : "No orders for this filter."}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
