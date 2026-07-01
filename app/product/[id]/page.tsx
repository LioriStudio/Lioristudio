import { ProductStatus, Role } from "@prisma/client";
import { notFound } from "next/navigation";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductOrderForm } from "@/components/ProductOrderForm";
import { getCurrentUser } from "@/lib/auth";
import { releaseLegacyCartReservations } from "@/lib/cart-hold";
import { prisma } from "@/lib/db";
import { currencyForCountry, formatMoney, parseJsonList, priceForCountry } from "@/lib/format";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders } from "@/lib/order-lock";
import { parseSizeStocks } from "@/lib/stock";

export const dynamic = "force-dynamic";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;

  const [product, user] = await Promise.all([
    prisma.product.findFirst({ where: { id, status: ProductStatus.ACTIVE } }),
    getCurrentUser()
  ]);
  if (user?.role === Role.CUSTOMER) {
    await releaseLegacyCartReservations(user.id);
    await cleanupExpiredPendingOrders(user.id);
    await cleanupExpiredShippedOrders(user.id);
  }

  if (!product) notFound();

  const sizes = parseJsonList(product.sizes);
  const sizeStocks = parseSizeStocks(product.sizeStocks);
  const gallery = [product.mainImage, ...parseJsonList(product.galleryImages)].filter(Boolean) as string[];
  const currency = currencyForCountry(user?.country);
  const localPrice = priceForCountry(product, user?.country);
  const cartItems =
    user?.role === Role.CUSTOMER
      ? await prisma.cartItem.findMany({
          where: {
            userId: user.id,
            productId: product.id
          },
          select: { selectedSize: true, quantity: true }
        })
      : [];
  const cartQuantities = cartItems.reduce<Record<string, number>>((quantities, item) => {
    quantities[item.selectedSize] = (quantities[item.selectedSize] || 0) + item.quantity;
    return quantities;
  }, {});

  return (
    <div className="page-shell py-14">
      <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <ProductGallery images={gallery} productName={product.name} />

        <section className="ornate-panel p-7 sm:p-10">
          <p className="section-kicker">handmade set</p>
          <h1 className="mt-2 font-serif text-5xl font-semibold">{product.name}</h1>
          <p className="mt-4 font-serif text-3xl text-ink">
            {user ? formatMoney(localPrice, currency) : "Login to view local price"}
          </p>
          <p className="mt-6 whitespace-pre-line text-sm leading-7 text-muted">{product.description}</p>

          <div className="my-8 h-px bg-gold/30" />

          <ProductOrderForm
            productId={product.id}
            sizes={sizes}
            sizeStocks={sizeStocks}
            cartQuantities={cartQuantities}
            isLoggedIn={user?.role === Role.CUSTOMER}
          />
        </section>
      </div>
    </div>
  );
}
