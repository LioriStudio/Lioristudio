import Link from "next/link";
import { ArchiveMemberButton } from "@/components/ArchiveMemberButton";
import { MemberResetLinkButton } from "@/components/MemberResetLinkButton";
import { ResetMemberPasswordButton } from "@/components/ResetMemberPasswordButton";
import { SearchForm } from "@/components/SearchForm";
import { restoreMemberAction } from "@/lib/actions/admin-members";
import { prisma } from "@/lib/db";
import { cleanText, formatCny, formatDate } from "@/lib/format";
import {
  memberAddressText,
  memberCountryText,
  memberEmail,
  memberOrderTotal,
  PASSWORD_ADMIN_COPY
} from "@/lib/member-utils";

export const dynamic = "force-dynamic";

type AdminMembersPageProps = {
  searchParams: Promise<{ tab?: string; message?: string; error?: string; q?: string }>;
};

export default async function AdminMembersPage({ searchParams }: AdminMembersPageProps) {
  const query = await searchParams;
  const isArchived = query.tab === "archived";
  const searchQuery = cleanText(query.q || "", 140);
  const exportParams = new URLSearchParams();
  if (isArchived) exportParams.set("tab", "archived");
  if (searchQuery) exportParams.set("q", searchQuery);
  const exportHref = `/admin/members/export${exportParams.toString() ? `?${exportParams.toString()}` : ""}`;
  const members = await prisma.user.findMany({
    where: {
      role: "CUSTOMER",
      archivedAt: isArchived ? { not: null } : null,
      ...(searchQuery
        ? {
            OR: [
              { email: { contains: searchQuery } },
              { archivedEmail: { contains: searchQuery } },
              { nickname: { contains: searchQuery } },
              { phone: { contains: searchQuery } },
              { addressLine1: { contains: searchQuery } },
              {
                addresses: {
                  some: {
                    OR: [
                      { label: { contains: searchQuery } },
                      { state: { contains: searchQuery } },
                      { city: { contains: searchQuery } },
                      { addressLine1: { contains: searchQuery } },
                      { addressLine2: { contains: searchQuery } },
                      { postalCode: { contains: searchQuery } }
                    ]
                  }
                }
              }
            ]
          }
        : {})
    },
    include: {
      addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] },
      orders: { select: { totalCnySnapshot: true } }
    },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-kicker">members</p>
          <h2 className="font-serif text-5xl font-semibold">Member Management</h2>
        </div>
        <a href={exportHref} className="fine-button px-4 py-2">
          Export Excel
        </a>
      </div>

      <SearchForm
        action="/admin/members"
        query={searchQuery}
        placeholder="Search members by nickname, email, phone, or address"
        hiddenFields={{ tab: isArchived ? "archived" : undefined }}
        clearHref={isArchived ? "/admin/members?tab=archived" : "/admin/members"}
      />

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/admin/members${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ""}`}
          className={!isArchived ? "dark-button px-4 py-2" : "fine-button px-4 py-2"}
        >
          Active Members
        </Link>
        <Link
          href={`/admin/members?tab=archived${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ""}`}
          className={isArchived ? "dark-button px-4 py-2" : "fine-button px-4 py-2"}
        >
          Archived
        </Link>
      </div>

      {query.message ? (
        <p className="border border-gold/40 bg-paper px-4 py-3 text-sm text-muted">{query.message}</p>
      ) : null}
      {query.error ? (
        <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{query.error}</p>
      ) : null}

      <section className="ornate-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1280px] text-left text-sm">
            <thead className="border-b border-gold/30 text-xs uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="px-5 py-4">Nickname</th>
                <th className="px-5 py-4">Email</th>
                <th className="px-5 py-4">Password</th>
                <th className="px-5 py-4">Phone</th>
                <th className="px-5 py-4">Country</th>
                <th className="px-5 py-4">Address</th>
                <th className="px-5 py-4">Orders</th>
                <th className="px-5 py-4">RMB Total</th>
                <th className="px-5 py-4">Joined</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
                const total = memberOrderTotal(member.orders);
                const addressText = memberAddressText(member.addresses);

                return (
                  <tr key={member.id} className="border-b border-gold/20">
                    <td className="px-5 py-4 font-medium">{member.nickname || "-"}</td>
                    <td className="px-5 py-4 text-muted">{memberEmail(member)}</td>
                    <td className="px-5 py-4 text-muted">{PASSWORD_ADMIN_COPY}</td>
                    <td className="px-5 py-4 text-muted">{member.phone || "-"}</td>
                    <td className="px-5 py-4">{memberCountryText(member)}</td>
                    <td className="max-w-xs px-5 py-4 text-muted">{addressText}</td>
                    <td className="px-5 py-4">{member.orders.length}</td>
                    <td className="px-5 py-4">{formatCny(total)}</td>
                    <td className="px-5 py-4 text-muted">{formatDate(member.createdAt)}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Link href={`/admin/members/${member.id}`} className="fine-button px-4 py-2">
                          Order Details
                        </Link>
                        {isArchived ? (
                          <form action={restoreMemberAction.bind(null, member.id)}>
                            <button type="submit" className="fine-button px-4 py-2">
                              Restore
                            </button>
                          </form>
                        ) : (
                          <>
                            <ResetMemberPasswordButton memberId={member.id} />
                            <MemberResetLinkButton memberId={member.id} />
                            <ArchiveMemberButton memberId={member.id} />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!members.length ? (
                <tr>
                  <td className="px-5 py-10 text-center text-muted" colSpan={10}>
                    {searchQuery ? "No members match this search." : isArchived ? "No archived members yet." : "No members yet."}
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
