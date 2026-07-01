import Link from "next/link";
import { notFound } from "next/navigation";
import { MemberResetLinkButton } from "@/components/MemberResetLinkButton";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { ResetMemberPasswordButton } from "@/components/ResetMemberPasswordButton";
import { prisma } from "@/lib/db";
import { countryLabel, formatCny, formatDate, formatMoney } from "@/lib/format";
import { memberEmail, PASSWORD_ADMIN_COPY } from "@/lib/member-utils";

type AdminMemberDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminMemberDetailPage({ params }: AdminMemberDetailPageProps) {
  const { id } = await params;
  const member = await prisma.user.findUnique({
    where: { id },
    include: {
      addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] },
      orders: {
        include: { product: true, items: true },
        orderBy: { createdAt: "desc" }
      }
    }
  });

  if (!member || member.role !== "CUSTOMER") notFound();

  const total = member.orders.reduce((sum, order) => sum + order.totalCnySnapshot, 0);
  const displayEmail = memberEmail(member);
  const displayNickname = member.nickname || "-";

  return (
    <div className="space-y-8">
      <section className="ornate-panel p-6 md:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="section-kicker">{member.archivedAt ? "archived member" : "member"}</p>
            <h2 className="font-serif text-5xl font-semibold">{member.nickname || displayEmail}</h2>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <div className="border border-gold/25 bg-card/60 p-4">
            <p className="field-label">Email</p>
            <p className="mt-2 break-words text-sm">{displayEmail}</p>
          </div>
          <div className="border border-gold/25 bg-card/60 p-4">
            <p className="field-label">Password</p>
            <p className="mt-2 text-sm">{PASSWORD_ADMIN_COPY}</p>
          </div>
          <div className="border border-gold/25 bg-card/60 p-4">
            <p className="field-label">Phone</p>
            <p className="mt-2 text-sm">{member.phone || "-"}</p>
          </div>
          <div className="border border-gold/25 bg-card/60 p-4">
            <p className="field-label">Country</p>
            <p className="mt-2 text-sm">{countryLabel(member.country)}</p>
          </div>
          <div className="border border-gold/25 bg-card/60 p-4">
            <p className="field-label">RMB Total</p>
            <p className="mt-2 text-sm">{formatCny(total)}</p>
          </div>
          <div className="border border-gold/25 bg-card/60 p-4">
            <p className="field-label">Orders</p>
            <p className="mt-2 text-sm">{member.orders.length}</p>
          </div>
          <div className="border border-gold/25 bg-card/60 p-4">
            <p className="field-label">Joined</p>
            <p className="mt-2 text-sm">{formatDate(member.createdAt)}</p>
          </div>
          <div className="border border-gold/25 bg-card/60 p-4">
            <p className="field-label">Archived</p>
            <p className="mt-2 text-sm">{member.archivedAt ? formatDate(member.archivedAt) : "-"}</p>
          </div>
        </div>

        {!member.archivedAt ? (
          <div className="mt-6 border border-gold/25 bg-card/60 p-4">
            <p className="field-label">Password Reset</p>
            <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-start">
              <ResetMemberPasswordButton memberId={member.id} />
              <MemberResetLinkButton memberId={member.id} />
            </div>
          </div>
        ) : null}

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {member.addresses.map((address) => (
            <div key={address.id} className="border border-gold/25 bg-card/60 p-4">
              <p className="field-label">{address.label || "Address"}{address.isDefault ? " / Default" : ""}</p>
              <p className="mt-2 text-sm leading-6 text-muted">
                {[address.addressLine1, address.addressLine2, address.city, address.state, address.postalCode].filter(Boolean).join(", ")}
              </p>
            </div>
          ))}
          {!member.addresses.length ? (
            <p className="border border-gold/25 bg-card/60 p-4 text-sm text-muted">No saved addresses.</p>
          ) : null}
        </div>
      </section>

      <section className="ornate-panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-gold/30 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="section-kicker">orders</p>
            <h3 className="font-serif text-4xl font-semibold">Order Details</h3>
          </div>
          <a href={`/admin/members/${member.id}/export`} className="fine-button px-4 py-2">
            Export Excel
          </a>
        </div>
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
              {member.orders.map((order) => {
                const totalQty = order.items.length
                  ? order.items.reduce((sum, item) => sum + item.quantity, 0)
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
                    <td className="px-5 py-4">{displayNickname}</td>
                    <td className="px-5 py-4 text-muted">{displayEmail}</td>
                    <td className="px-5 py-4">{itemSummary}</td>
                    <td className="px-5 py-4">{totalQty}</td>
                    <td className="px-5 py-4">{formatMoney(order.productPriceSnapshot, order.productCurrencySnapshot)}</td>
                    <td className="px-5 py-4">{formatCny(order.totalCnySnapshot)}</td>
                    <td className="px-5 py-4"><OrderStatusBadge status={order.status} /></td>
                    <td className="px-5 py-4 text-muted">{formatDate(order.createdAt)}</td>
                  </tr>
                );
              })}
              {!member.orders.length ? (
                <tr>
                  <td className="px-5 py-10 text-center text-muted" colSpan={9}>
                    This member has no orders yet.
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
