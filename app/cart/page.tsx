import Image from "next/image";
import Link from "next/link";
import { ProductStatus } from "@prisma/client";
import { Minus, Plus, Trash2 } from "lucide-react";
import {
  changeCartItemQuantityAction,
  removeCartItemAction
} from "@/lib/actions/cart";
import { requireCustomer } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  currencyForCountry,
  formatMoney,
  isUploadedImage,
  parseJsonList,
  priceForCountry,
  productImageFallback
} from "@/lib/format";
import { releaseLegacyCartReservations } from "@/lib/cart-hold";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders } from "@/lib/order-lock";
import { parseSizeStocks, stockForSize } from "@/lib/stock";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const user = await requireCustomer("/cart");
  await releaseLegacyCartReservations(user.id);
  await cleanupExpiredPendingOrders(user.id);
  await cleanupExpiredShippedOrders(user.id);

  const items = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: { product: true },
    orderBy: { createdAt: "asc" }
  });

  const currency = currencyForCountry(user.country);
  const subtotal = items.reduce((total, item) => {
    if (item.product.status !== ProductStatus.ACTIVE) return total;
    return total + priceForCountry(item.product, user.country) * item.quantity;
  }, 0);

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
      <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-kicker">shopping cart</p>
          <h1 className="font-serif text-5xl font-semibold">Your Cart</h1>
        </div>
        <Link href="/shop" className="fine-button px-4 py-2">
          Continue Shopping
        </Link>
      </div>

      {items.length ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <section className="space-y-5">
            {items.map((item) => {
              const allowedSizes = parseJsonList(item.product.sizes);
              const stock = stockForSize(parseSizeStocks(item.product.sizeStocks), item.selectedSize);
              const groupedQuantity = items
                .filter((current) => current.productId === item.productId && current.selectedSize === item.selectedSize)
                .reduce((total, current) => total + current.quantity, 0);
              const isUnavailable =
                item.product.status !== ProductStatus.ACTIVE ||
                !allowedSizes.includes(item.selectedSize) ||
                groupedQuantity > stock;
              const unitPrice = priceForCountry(item.product, user.country);
              const imageSrc = productImageFallback(item.product.mainImage);

              return (
                <article key={item.id} className="paper-card grid gap-5 p-5 md:grid-cols-[140px_1fr]">
                  <div className="relative aspect-square overflow-hidden border border-gold/30 bg-paper">
                    <Image
                      src={imageSrc}
                      alt={item.product.name}
                      fill
                      sizes="140px"
                      className="object-cover"
                      unoptimized={isUploadedImage(imageSrc)}
                    />
                  </div>
                  <div className="flex flex-col gap-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.18em] text-gold">Press-on Nail Set</p>
                        <h2 className="mt-1 font-serif text-3xl font-semibold">{item.product.name}</h2>
                        <p className="mt-2 text-sm text-muted">
                          Size: <span className="text-ink">{item.selectedSize}</span>
                        </p>
                        {item.customSizeNote ? (
                          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
                            Custom: <span className="text-ink">{item.customSizeNote}</span>
                          </p>
                        ) : null}
                      </div>
                      <p className="font-serif text-2xl">{formatMoney(unitPrice * item.quantity, currency)}</p>
                    </div>

                    {isUnavailable ? (
                      <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {item.product.name} / {item.selectedSize} has {stock} set(s) left. Please update quantity.
                      </p>
                    ) : (
                      <p className="text-xs text-muted">Current stock for {item.selectedSize}: {stock}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      <form action={changeCartItemQuantityAction.bind(null, item.id, -1)}>
                        <button type="submit" className="fine-button px-3 py-2" aria-label="Decrease quantity">
                          <Minus size={14} />
                        </button>
                      </form>
                      <span className="min-w-12 border border-gold/35 bg-card/85 px-4 py-2 text-center text-sm font-semibold">
                        {item.quantity}
                      </span>
                      <form action={changeCartItemQuantityAction.bind(null, item.id, 1)}>
                        <button
                          type="submit"
                          className="fine-button px-3 py-2"
                          aria-label="Increase quantity"
                          disabled={groupedQuantity >= stock}
                        >
                          <Plus size={14} />
                        </button>
                      </form>
                      <form action={removeCartItemAction.bind(null, item.id)}>
                        <button type="submit" className="fine-button px-3 py-2">
                          <Trash2 size={14} /> Remove
                        </button>
                      </form>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>

          <aside className="paper-card h-fit p-6">
            <p className="section-kicker">summary</p>
            <h2 className="mt-2 font-serif text-4xl font-semibold">Cart Summary</h2>
            <div className="mt-6 space-y-4 border-y border-gold/30 py-5 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-muted">Items</span>
                <span>{items.reduce((total, item) => total + item.quantity, 0)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted">Subtotal</span>
                <span className="font-serif text-2xl">{formatMoney(subtotal, currency)}</span>
              </div>
            </div>
            {invalidItems.length ? (
              <p className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                Please update over-stock items before checkout.
              </p>
            ) : (
              <Link href="/checkout" className="dark-button mt-6 w-full">
                Checkout
              </Link>
            )}
          </aside>
        </div>
      ) : (
        <div className="ornate-panel grid min-h-72 place-items-center p-10 text-center">
          <div>
            <p className="section-kicker">empty cart</p>
            <h2 className="mt-2 font-serif text-4xl font-semibold">Your cart is empty</h2>
            <Link href="/shop" className="fine-button mt-6">Shop Collection</Link>
          </div>
        </div>
      )}
    </div>
  );
}
