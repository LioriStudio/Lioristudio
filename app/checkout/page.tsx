import Image from "next/image";
import Link from "next/link";
import { ProductStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/CheckoutForm";
import { PaymentBreakdown } from "@/components/PaymentBreakdown";
import { requireCustomer } from "@/lib/auth";
import { releaseLegacyCartReservations } from "@/lib/cart-hold";
import { prisma } from "@/lib/db";
import {
  calculateCnyBreakdown,
  currencyForCountry,
  formatMoney,
  isUploadedImage,
  parseJsonList,
  priceForCountry,
  productImageFallback
} from "@/lib/format";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders } from "@/lib/order-lock";
import { parseSizeStocks, stockForSize } from "@/lib/stock";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const user = await requireCustomer("/checkout");
  await releaseLegacyCartReservations(user.id);
  await cleanupExpiredPendingOrders(user.id);
  await cleanupExpiredShippedOrders(user.id);

  const [items, addresses] = await Promise.all([
    prisma.cartItem.findMany({
      where: { userId: user.id },
      include: { product: true },
      orderBy: { createdAt: "asc" }
    }),
    prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }]
    })
  ]);

  if (!items.length) redirect("/cart");

  const currency = currencyForCountry(user.country);
  const localSubtotal = items.reduce((total, item) => {
    if (item.product.status !== ProductStatus.ACTIVE) return total;
    return total + priceForCountry(item.product, user.country) * item.quantity;
  }, 0);
  const currencySetting = await prisma.currencySetting.findUnique({ where: { currency } });
  const cnyBreakdown = calculateCnyBreakdown(
    localSubtotal,
    currencySetting?.cnyToLocalRate || 0,
    currencySetting?.shippingFeeCny || 0
  );

  const invalidItems = items.filter((item) => {
    const allowedSizes = parseJsonList(item.product.sizes);
    const stock = stockForSize(parseSizeStocks(item.product.sizeStocks), item.selectedSize);
    const groupedQuantity = items
      .filter((current) => current.productId === item.productId && current.selectedSize === item.selectedSize)
      .reduce((total, current) => total + current.quantity, 0);
    return (
      item.product.status !== ProductStatus.ACTIVE ||
      !allowedSizes.includes(item.selectedSize) ||
      groupedQuantity > stock
    );
  });

  return (
    <div className="page-shell py-14">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.85fr_1.15fr]">
        <aside className="paper-card h-fit p-6">
          <p className="section-kicker">checkout</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold">Order Summary</h1>

          <div className="mt-8 space-y-4">
            {items.map((item) => {
              const imageSrc = productImageFallback(item.product.mainImage);

              return (
                <div key={item.id} className="grid grid-cols-[72px_1fr] gap-4 border-b border-gold/25 pb-4">
                  <div className="relative aspect-square overflow-hidden border border-gold/30 bg-paper">
                    <Image
                      src={imageSrc}
                      alt={item.product.name}
                      fill
                      sizes="72px"
                      className="object-cover"
                      unoptimized={isUploadedImage(imageSrc)}
                    />
                  </div>
                  <div className="text-sm">
                    <div className="flex justify-between gap-4">
                      <p className="font-serif text-2xl leading-6">{item.product.name}</p>
                      <p>{formatMoney(priceForCountry(item.product, user.country) * item.quantity, currency)}</p>
                    </div>
                    <p className="mt-2 text-muted">
                      {item.selectedSize} / Qty {item.quantity}
                    </p>
                    {item.customSizeNote ? (
                      <p className="mt-2 text-xs leading-5 text-muted">Custom: {item.customSizeNote}</p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex justify-between gap-4 text-sm">
            <span className="text-muted">Local subtotal</span>
            <span className="font-serif text-2xl">{formatMoney(localSubtotal, currency)}</span>
          </div>

          {currencySetting ? (
            <div className="mt-6">
              <PaymentBreakdown
                localPriceCents={localSubtotal}
                localCurrency={currency}
                cnyToLocalRate={currencySetting.cnyToLocalRate}
                productCny={cnyBreakdown.productCny}
                shippingFeeCny={cnyBreakdown.shippingFeeCny}
                totalCny={cnyBreakdown.totalCny}
              />
            </div>
          ) : (
            <p className="mt-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Payment exchange rate is not configured yet. Please contact the studio.
            </p>
          )}

          {invalidItems.length ? (
            <div className="mt-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Some cart items exceed current stock. Please update your cart before checkout.
              <Link href="/cart" className="mt-3 block font-semibold underline decoration-red-300 underline-offset-4">
                Return to cart
              </Link>
            </div>
          ) : null}
        </aside>

        {invalidItems.length ? null : (
          <CheckoutForm
            email={user.email}
            nickname={user.nickname}
            phone={user.phone}
            country={user.country}
            addresses={addresses.map((address) => ({
              id: address.id,
              label: address.label,
              state: address.state,
              city: address.city,
              addressLine1: address.addressLine1,
              addressLine2: address.addressLine2 || "",
              postalCode: address.postalCode,
              isDefault: address.isDefault
            }))}
          />
        )}
      </div>
    </div>
  );
}
