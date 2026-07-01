import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { OrderStatus } from "@prisma/client";
import { Trash2 } from "lucide-react";
import { CustomerReceivedButton } from "@/components/CustomerReceivedButton";
import { OrderDeliveryCountdown } from "@/components/OrderDeliveryCountdown";
import { OrderPaymentCountdown } from "@/components/OrderPaymentCountdown";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { PaymentUploadForm } from "@/components/PaymentUploadForm";
import { TrackingDetailsPanel } from "@/components/TrackingDetailsPanel";
import { deleteCustomerOrderAction } from "@/lib/actions/orders";
import { requireCustomer } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCny, formatDate, formatMoney, isUploadedImage, productImageFallback } from "@/lib/format";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders } from "@/lib/order-lock";

type CustomerOrderDetailPageProps = {
  params: Promise<{ id: string }>;
};

export const dynamic = "force-dynamic";

export default async function CustomerOrderDetailPage({ params }: CustomerOrderDetailPageProps) {
  const { id } = await params;
  const user = await requireCustomer(`/orders/${id}`);
  await cleanupExpiredPendingOrders(user.id);
  await cleanupExpiredShippedOrders(user.id);

  const order = await prisma.order.findUnique({
    where: { id },
    include: { product: true, items: { include: { product: true } } }
  });
  if (!order) notFound();
  if (order.userId !== user.id) redirect("/forbidden");

  const firstItem = order.items[0];
  const productImageSrc = productImageFallback(firstItem?.productImageSnapshot || order.product?.mainImage);
  const orderItems = order.items.length
    ? order.items
    : [
        {
          id: order.id,
          productNameSnapshot: order.productNameSnapshot,
          productImageSnapshot: order.product?.mainImage || null,
          productPriceSnapshot: order.productPriceSnapshot,
          productCurrencySnapshot: order.productCurrencySnapshot,
          selectedSize: order.selectedSize,
          customSizeNote: order.customSizeNote,
          quantity: 1,
          lineTotalSnapshot: order.productPriceSnapshot
        }
      ];
  const canUpload = order.status === OrderStatus.PENDING_PAYMENT || order.status === OrderStatus.REJECTED;
  const canDelete =
    order.status === OrderStatus.PENDING_PAYMENT ||
    order.status === OrderStatus.PAYMENT_SUBMITTED ||
    order.status === OrderStatus.REJECTED;
  const address = [order.addressLine1, order.addressLine2, order.city, order.state, order.country, order.postalCode]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="page-shell py-14">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-kicker">order detail</p>
          <h1 className="font-serif text-5xl font-semibold">{order.orderNumber}</h1>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_0.78fr]">
        <section className="ornate-panel p-6 md:p-8">
          <div className="grid gap-6 md:grid-cols-[180px_1fr]">
            <div className="relative aspect-square overflow-hidden border border-gold/30 bg-paper">
              <Image
                src={productImageSrc}
                alt={order.productNameSnapshot}
                fill
                sizes="180px"
                className="object-cover"
                unoptimized={isUploadedImage(productImageSrc)}
              />
            </div>
            <div>
              <h2 className="font-serif text-4xl font-semibold">{order.productNameSnapshot}</h2>
              <p className="mt-3 text-sm text-muted">
                Created {formatDate(order.createdAt)}
              </p>
              <div className="mt-5 grid gap-3 text-sm text-muted sm:grid-cols-2">
                <p>Local amount: <span className="text-ink">{formatMoney(order.productPriceSnapshot, order.productCurrencySnapshot)}</span></p>
                <p>RMB amount: <span className="text-ink">{formatCny(order.totalCnySnapshot)}</span></p>
                <p>Payment screenshot: <span className="text-ink">{order.paymentScreenshot ? "Uploaded" : "Not uploaded"}</span></p>
                <p>Tracking: <span className="text-ink">{order.trackingNumber || "-"}</span></p>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <p className="field-label">Items</p>
            <div className="mt-3 grid gap-3">
              {orderItems.map((item) => (
                <div key={item.id} className="border border-gold/25 bg-card/60 p-4 text-sm">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-serif text-2xl font-semibold">{item.productNameSnapshot}</p>
                      <p className="mt-1 text-muted">Size {item.selectedSize} / Qty {item.quantity}</p>
                    </div>
                    <p className="font-medium">{formatMoney(item.lineTotalSnapshot, item.productCurrencySnapshot)}</p>
                  </div>
                  {item.customSizeNote ? (
                    <p className="mt-3 text-muted">Custom Size Details: {item.customSizeNote}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {[
              ["Full Name", order.fullName],
              ["Phone", order.phone],
              ["Email", order.email],
              ["Address", address],
              ["Order Note", order.orderNote || "-"],
              ["Completed", order.completedAt ? formatDate(order.completedAt) : "-"]
            ].map(([label, value]) => (
              <div key={label} className="border border-gold/25 bg-card/60 p-4">
                <p className="field-label">{label}</p>
                <p className="mt-2 break-words text-sm leading-6 text-ink">{value}</p>
              </div>
            ))}
          </div>
        </section>

        <aside className="space-y-6">
          {order.status === OrderStatus.PENDING_PAYMENT && order.paymentExpiresAt ? (
            <div className="paper-card p-5">
              <p className="field-label">Payment Deadline</p>
              <div className="mt-3">
                <OrderPaymentCountdown orderId={order.id} expiresAt={order.paymentExpiresAt.toISOString()} />
              </div>
            </div>
          ) : null}

          {order.rejectReason ? (
            <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{order.rejectReason}</p>
          ) : null}

          {canUpload ? (
            <div className="paper-card p-5">
              <p className="font-serif text-3xl font-semibold">Payment</p>
              <div className="mt-4">
                <PaymentUploadForm orderId={order.id} />
                <Link href={`/payment/${order.id}`} className="mt-3 inline-block text-sm font-semibold text-ink underline decoration-gold underline-offset-4">
                  Open payment page
                </Link>
              </div>
            </div>
          ) : null}

          {order.trackingNumber && (order.status === OrderStatus.SHIPPED || order.status === OrderStatus.COMPLETED) ? (
            <div className="paper-card p-5">
              <p className="font-serif text-3xl font-semibold">Tracking</p>
              <div className="mt-4">
                <TrackingDetailsPanel
                  orderId={order.id}
                  trackingNumber={order.trackingNumber}
                  trackingDetails={order.trackingDetails}
                  trackingUpdatedAt={order.trackingUpdatedAt?.toISOString() || null}
                  trackingLastError={order.trackingLastError}
                />
              </div>
            </div>
          ) : null}

          {order.status === OrderStatus.SHIPPED ? (
            <div className="paper-card space-y-3 p-5 text-sm text-muted">
              <p>Your order is in transit.</p>
              {order.deliveryExpiresAt ? (
                <OrderDeliveryCountdown orderId={order.id} expiresAt={order.deliveryExpiresAt.toISOString()} />
              ) : null}
              <CustomerReceivedButton orderId={order.id} />
            </div>
          ) : null}

          {order.status === OrderStatus.COMPLETED ? (
            <p className="paper-card p-5 text-sm text-muted">Order completed.</p>
          ) : null}

          {canDelete ? (
            <form action={deleteCustomerOrderAction.bind(null, order.id)} className="paper-card p-5">
              <button type="submit" className="fine-button px-4 py-2">
                <Trash2 size={15} /> Delete Order
              </button>
            </form>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
