import Image from "next/image";
import Link from "next/link";
import { OrderStatus } from "@prisma/client";
import { Trash2 } from "lucide-react";
import { CustomerReceivedButton } from "@/components/CustomerReceivedButton";
import { PaymentUploadForm } from "@/components/PaymentUploadForm";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { OrderPaymentCountdown } from "@/components/OrderPaymentCountdown";
import { OrderDeliveryCountdown } from "@/components/OrderDeliveryCountdown";
import { deleteCustomerOrderAction } from "@/lib/actions/orders";
import { requireCustomer } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCny, formatDate, formatMoney, isUploadedImage, productImageFallback } from "@/lib/format";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders } from "@/lib/order-lock";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await requireCustomer("/orders");
  await cleanupExpiredPendingOrders(user.id);
  await cleanupExpiredShippedOrders(user.id);

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: { product: true, items: { include: { product: true } } },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="page-shell py-14">
      <div className="mb-10">
        <p className="section-kicker">my orders</p>
        <h1 className="font-serif text-5xl font-semibold">Order Center</h1>
      </div>

      {orders.length ? (
        <div className="space-y-6">
          {orders.map((order) => {
            const canUpload = order.status === OrderStatus.PENDING_PAYMENT || order.status === OrderStatus.REJECTED;
            const canDelete =
              order.status === OrderStatus.PENDING_PAYMENT ||
              order.status === OrderStatus.PAYMENT_SUBMITTED ||
              order.status === OrderStatus.REJECTED;
            const firstItem = order.items[0];
            const imageSrc = productImageFallback(firstItem?.productImageSnapshot || order.product?.mainImage);
            const orderItems = order.items.length
              ? order.items
              : [
                  {
                    id: order.id,
                    productNameSnapshot: order.productNameSnapshot,
                    selectedSize: order.selectedSize,
                    customSizeNote: order.customSizeNote,
                    quantity: 1,
                    lineTotalSnapshot: order.productPriceSnapshot,
                    productCurrencySnapshot: order.productCurrencySnapshot
                  }
                ];
            return (
              <article key={order.id} className="paper-card grid gap-6 p-5 md:grid-cols-[160px_1fr]">
                <div className="relative aspect-square overflow-hidden border border-gold/30 bg-paper">
                  <Image
                    src={imageSrc}
                    alt={order.productNameSnapshot}
                    fill
                    sizes="160px"
                    className="object-cover"
                    unoptimized={isUploadedImage(imageSrc)}
                  />
                </div>
                <div>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-gold">{order.orderNumber}</p>
                      <h2 className="mt-1 font-serif text-3xl font-semibold">{order.productNameSnapshot}</h2>
                      <p className="mt-2 text-sm text-muted">
                        {orderItems.reduce((total, item) => total + item.quantity, 0)} set(s)
                      </p>
                    </div>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <div className="mt-5 space-y-2">
                    {orderItems.map((item) => (
                      <div key={item.id} className="border border-gold/20 bg-card/60 p-3 text-sm">
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                          <span className="font-medium text-ink">{item.productNameSnapshot}</span>
                          <span className="text-muted">
                            {item.selectedSize} / Qty {item.quantity} / {formatMoney(item.lineTotalSnapshot, item.productCurrencySnapshot)}
                          </span>
                        </div>
                        {item.customSizeNote ? (
                          <p className="mt-2 text-xs leading-5 text-muted">Custom: {item.customSizeNote}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 grid gap-3 text-sm text-muted sm:grid-cols-2 lg:grid-cols-4">
                    <p>Local amount: <span className="text-ink">{formatMoney(order.productPriceSnapshot, order.productCurrencySnapshot)}</span></p>
                    <p>RMB amount: <span className="text-ink">{formatCny(order.totalCnySnapshot)}</span></p>
                    <p>Created: <span className="text-ink">{formatDate(order.createdAt)}</span></p>
                    <p>Screenshot: <span className="text-ink">{order.paymentScreenshot ? "Uploaded" : "Not uploaded"}</span></p>
                  </div>
                  {order.status === OrderStatus.PENDING_PAYMENT && order.paymentExpiresAt ? (
                    <div className="mt-4 border border-gold/25 bg-card/60 px-4 py-3">
                      <OrderPaymentCountdown orderId={order.id} expiresAt={order.paymentExpiresAt.toISOString()} />
                    </div>
                  ) : null}
                  {order.rejectReason ? <p className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{order.rejectReason}</p> : null}
                  {order.status === OrderStatus.SHIPPED ? (
                    <div className="mt-5 space-y-3 border border-gold/35 bg-paper px-4 py-3 text-sm text-muted">
                      <p>
                        Your order is in transit.{order.trackingNumber ? ` Tracking: ${order.trackingNumber}` : ""}
                      </p>
                      {order.deliveryExpiresAt ? (
                        <OrderDeliveryCountdown orderId={order.id} expiresAt={order.deliveryExpiresAt.toISOString()} />
                      ) : null}
                      <CustomerReceivedButton orderId={order.id} />
                    </div>
                  ) : null}
                  {order.status === OrderStatus.COMPLETED ? (
                    <p className="mt-5 border border-gold/35 bg-paper px-4 py-3 text-sm text-muted">
                      Order completed.
                    </p>
                  ) : null}
                  {canUpload ? (
                    <div className="mt-5">
                      <PaymentUploadForm orderId={order.id} />
                      <Link href={`/payment/${order.id}`} className="mt-3 inline-block text-sm font-semibold text-ink underline decoration-gold underline-offset-4">
                        Open payment page
                      </Link>
                    </div>
                  ) : null}
                  <div className="mt-5">
                    <Link href={`/orders/${order.id}`} className="fine-button px-4 py-2">
                      View Details
                    </Link>
                  </div>
                  {canDelete ? (
                    <form action={deleteCustomerOrderAction.bind(null, order.id)} className="mt-5">
                      <button type="submit" className="fine-button px-4 py-2">
                        <Trash2 size={15} /> Delete Order
                      </button>
                    </form>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="ornate-panel grid min-h-72 place-items-center p-10 text-center">
          <div>
            <p className="section-kicker">no orders</p>
            <h2 className="mt-2 font-serif text-4xl font-semibold">No orders yet</h2>
            <Link href="/shop" className="fine-button mt-6">Shop Collection</Link>
          </div>
        </div>
      )}
    </div>
  );
}
