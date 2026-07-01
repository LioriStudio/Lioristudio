import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderStatus } from "@prisma/client";
import { approvePaymentAction, rejectPaymentAction } from "@/lib/actions/admin-orders";
import { AdminCompleteOrderButton } from "@/components/AdminCompleteOrderButton";
import { MarkAsShippedForm } from "@/components/MarkAsShippedForm";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { SubmitButton } from "@/components/SubmitButton";
import { TrackingDetailsPanel } from "@/components/TrackingDetailsPanel";
import { UpdateTrackingNumberForm } from "@/components/UpdateTrackingNumberForm";
import { prisma } from "@/lib/db";
import { formatCny, formatDate, formatMoney, formatRate, isUploadedImage, productImageFallback } from "@/lib/format";
import { memberEmail } from "@/lib/member-utils";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders } from "@/lib/order-lock";

type AdminOrderDetailProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminOrderDetailPage({ params }: AdminOrderDetailProps) {
  const { id } = await params;
  await cleanupExpiredPendingOrders();
  await cleanupExpiredShippedOrders();

  const order = await prisma.order.findUnique({
    where: { id },
    include: { user: true, product: true, items: { include: { product: true } } }
  });
  if (!order) notFound();

  const address = [
    order.addressLine1,
    order.addressLine2,
    order.city,
    order.state,
    order.country,
    order.postalCode
  ].filter(Boolean).join(", ");

  const details = [
    ["Order Number", order.orderNumber],
    ["Customer Account", memberEmail(order.user)],
    ["Product", order.productNameSnapshot],
    ["Selected Size", order.selectedSize],
    ["Custom Size Details", order.customSizeNote || "-"],
    ["Full Name", order.fullName],
    ["Phone", order.phone],
    ["Email", order.email],
    ["Country", order.country],
    ["State / Province", order.state],
    ["City", order.city],
    ["Address", address],
    ["Postal Code", order.postalCode],
    ["Order Note", order.orderNote || "-"],
    ["Local Amount", formatMoney(order.productPriceSnapshot, order.productCurrencySnapshot)],
    ["Exchange Rate", order.cnyToLocalRateSnapshot ? `1 CNY = ${formatRate(order.cnyToLocalRateSnapshot)} ${order.productCurrencySnapshot}` : "-"],
    ["Product RMB", formatCny(order.productCnySnapshot)],
    ["Shipping RMB", formatCny(order.shippingFeeCnySnapshot)],
    ["Alipay RMB Amount", formatCny(order.totalCnySnapshot)],
    ["Current Status", order.status],
    ["Reject Reason", order.rejectReason || "-"],
    ["Tracking Number", order.trackingNumber || "-"],
    ["Tracking Updated", order.trackingUpdatedAt ? formatDate(order.trackingUpdatedAt) : "-"],
    ["Delivery Deadline", order.deliveryExpiresAt ? formatDate(order.deliveryExpiresAt) : "-"],
    ["Completed", order.completedAt ? formatDate(order.completedAt) : "-"],
    ["Created", formatDate(order.createdAt)]
  ];
  const firstItem = order.items[0];
  const productImageSrc = productImageFallback(firstItem?.productImageSnapshot || order.product?.mainImage);
  const canReviewPayment = order.status === OrderStatus.PAYMENT_SUBMITTED && !order.stockReleased;
  const canShip = order.status === OrderStatus.PAYMENT_APPROVED;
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

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_0.75fr]">
      <section className="ornate-panel p-6 md:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="section-kicker">order detail</p>
            <h2 className="font-serif text-5xl font-semibold">{order.orderNumber}</h2>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="border border-gold/25 bg-card/60 p-4">
              <p className="field-label">{label}</p>
              <p className="mt-2 break-words text-sm leading-6 text-ink">{value}</p>
            </div>
          ))}
        </div>

        <div className="mt-8">
          <p className="field-label">Order Items</p>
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
      </section>

      <aside className="space-y-6">
        <div className="paper-card p-5">
          <p className="field-label">Product Image</p>
          <div className="relative mt-3 aspect-square overflow-hidden border border-gold/30 bg-paper">
            <Image
              src={productImageSrc}
              alt={order.productNameSnapshot}
              fill
              sizes="420px"
              className="object-cover"
              unoptimized={isUploadedImage(productImageSrc)}
            />
          </div>
        </div>

        <div className="paper-card p-5">
          <p className="field-label">Payment Screenshot</p>
          {order.paymentScreenshot ? (
            <Link href={order.paymentScreenshot} target="_blank" className="mt-3 block">
              <div className="relative aspect-[4/5] overflow-hidden border border-gold/30 bg-paper">
                <Image
                  src={order.paymentScreenshot}
                  alt="Payment screenshot"
                  fill
                  sizes="420px"
                  className="object-contain"
                  unoptimized={isUploadedImage(order.paymentScreenshot)}
                />
              </div>
              <span className="mt-3 inline-block text-sm font-semibold underline decoration-gold underline-offset-4">View large image</span>
            </Link>
          ) : (
            <p className="mt-3 border border-dashed border-gold/45 bg-paper p-6 text-sm text-muted">No screenshot uploaded yet.</p>
          )}
        </div>

        <div className="paper-card space-y-4 p-5">
          <p className="font-serif text-3xl font-semibold">Admin Actions</p>
          {canReviewPayment ? (
            <>
              <form action={approvePaymentAction.bind(null, order.id)}>
                <SubmitButton className="w-full">Approve Payment</SubmitButton>
              </form>

              <form action={rejectPaymentAction.bind(null, order.id)} className="space-y-3">
                <label className="block">
                  <span className="field-label">Reject Reason</span>
                  <textarea
                    className="field-input min-h-24"
                    name="rejectReason"
                    defaultValue="Payment screenshot unclear, please upload again."
                  />
                </label>
                <SubmitButton variant="fine" className="w-full">Reject Payment</SubmitButton>
              </form>
            </>
          ) : (
            <p className="border border-gold/25 bg-card/60 p-4 text-sm text-muted">
              Payment review actions appear after a screenshot is submitted.
            </p>
          )}

          {canShip ? (
            <MarkAsShippedForm orderId={order.id} defaultTrackingNumber={order.trackingNumber || ""} />
          ) : null}

          {order.status === OrderStatus.SHIPPED ? (
            <AdminCompleteOrderButton orderId={order.id} />
          ) : null}
        </div>

        {order.trackingNumber && (order.status === OrderStatus.SHIPPED || order.status === OrderStatus.COMPLETED) ? (
          <div className="paper-card space-y-4 p-5">
            <p className="font-serif text-3xl font-semibold">Tracking</p>
            <UpdateTrackingNumberForm orderId={order.id} trackingNumber={order.trackingNumber} />
            <TrackingDetailsPanel
              orderId={order.id}
              trackingNumber={order.trackingNumber}
              trackingDetails={order.trackingDetails}
              trackingUpdatedAt={order.trackingUpdatedAt?.toISOString() || null}
              trackingLastError={order.trackingLastError}
            />
          </div>
        ) : null}
      </aside>
    </div>
  );
}
