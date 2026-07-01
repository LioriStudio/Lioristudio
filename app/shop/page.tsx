import { ProductStatus } from "@prisma/client";
import { ProductCard } from "@/components/ProductCard";
import { SearchForm } from "@/components/SearchForm";
import { getCurrentUser } from "@/lib/auth";
import { releaseLegacyCartReservations } from "@/lib/cart-hold";
import { prisma } from "@/lib/db";
import { cleanText } from "@/lib/format";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders } from "@/lib/order-lock";

export const dynamic = "force-dynamic";

type ShopPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const query = await searchParams;
  const searchQuery = cleanText(query.q || "", 120);
  const [products, user] = await Promise.all([
    prisma.product.findMany({
      where: {
        status: ProductStatus.ACTIVE,
        ...(searchQuery
          ? {
              OR: [
                { name: { contains: searchQuery } },
                { shortDescription: { contains: searchQuery } },
                { description: { contains: searchQuery } }
              ]
            }
          : {})
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }]
    }),
    getCurrentUser()
  ]);
  if (user?.role === "CUSTOMER") {
    await releaseLegacyCartReservations(user.id);
    await cleanupExpiredPendingOrders(user.id);
    await cleanupExpiredShippedOrders(user.id);
  }

  return (
    <div className="page-shell py-14">
      <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-kicker">collection</p>
          <h1 className="font-serif text-5xl font-semibold text-ink">Shop Collection</h1>
        </div>
        <p className="max-w-lg text-sm leading-6 text-muted">
          Handmade press-on sets with refined finishes, soft vintage tones, and optional custom sizing.
        </p>
      </div>

      <div className="mb-8">
        <SearchForm
          action="/shop"
          query={searchQuery}
          placeholder="Search by product name or style"
          clearHref="/shop"
        />
      </div>

      {products.length ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} viewerCountry={user?.country} />
          ))}
        </div>
      ) : (
        <div className="ornate-panel grid min-h-80 place-items-center p-10 text-center">
          <div>
            <p className="section-kicker">{searchQuery ? "search" : "coming soon"}</p>
            <h2 className="mt-2 font-serif text-4xl font-semibold">
              {searchQuery ? "No matching products" : "Coming soon"}
            </h2>
            <p className="mt-3 text-muted">
              {searchQuery ? "Try another product name, finish, or style keyword." : "New handmade sets are being prepared in the studio."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
