import Image from "next/image";
import { OrderStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import { PaymentUploadForm } from "@/components/PaymentUploadForm";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { PaymentBreakdown } from "@/components/PaymentBreakdown";
import { OrderPaymentCountdown } from "@/components/OrderPaymentCountdown";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculateCnyBreakdown, formatCny, formatMoney } from "@/lib/format";
import { cleanupExpiredPendingOrders, cleanupExpiredShippedOrders } from "@/lib/order-lock";
import { resolveQrImage } from "@/lib/qr";

export const dynamic = "force-dynamic";

type PaymentPageProps = {
  params: Promise<{ orderId: string }>;
};

export default async function PaymentPage({ params }: PaymentPageProps) {
  const { orderId } = await params;
  const user = await requireUser(`/payment/${orderId}`);
  await cleanupExpiredPendingOrders(user.id);
  await cleanupExpiredShippedOrders(user.id);

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      product: true,
      items: {
        include: { product: true }
      }
    }
  });
  if (!order) redirect("/orders");
  if (order.userId !== user.id) redirect("/forbidden");
  const canUpload =
    order.status === OrderStatus.PENDING_PAYMENT ||
    order.status === OrderStatus.REJECTED ||
    order.status === OrderStatus.PAYMENT_SUBMITTED;

  const alipayQr = await resolveQrImage("alipay");
  const currentSetting = await prisma.currencySetting.findUnique({
    where: { currency: order.productCurrencySnapshot }
  });
  const rate = order.cnyToLocalRateSnapshot || currentSetting?.cnyToLocalRate || 0;
  const shippingFee = order.cnyToLocalRateSnapshot ? order.shippingFeeCnySnapshot : currentSetting?.shippingFeeCny || 0;
  const fallbackBreakdown = calculateCnyBreakdown(order.productPriceSnapshot, rate, shippingFee);
  const cnyBreakdown = {
    productCny: order.productCnySnapshot || fallbackBreakdown.productCny,
    shippingFeeCny: order.shippingFeeCnySnapshot || fallbackBreakdown.shippingFeeCny,
    totalCny: order.totalCnySnapshot || fallbackBreakdown.totalCny
  };
  const address = [order.addressLine1, order.addressLine2, order.city, order.state, order.country, order.postalCode]
    .filter(Boolean)
    .join(", ");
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
          productPriceSnapshot: order.productPriceSnapshot,
          productCurrencySnapshot: order.productCurrencySnapshot
        }
      ];

  return (
    <div className="page-shell py-14">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_0.9fr]">
        <section className="ornate-panel p-6 md:p-8">
          <p className="section-kicker">payment</p>
          <h1 className="mt-2 font-serif text-5xl font-semibold">Alipay QR Payment</h1>
          <p className="mt-5 text-sm leading-7 text-muted">
            Please scan the Alipay QR code to complete payment. After payment, upload your payment screenshot below for confirmation.
          </p>

          <div className="mt-8 grid gap-5 border-y border-gold/30 py-6 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted">Order Number</span>
              <span className="font-medium">{order.orderNumber}</span>
            </div>
            <div className="grid gap-3">
              <span className="text-muted">Items</span>
              <div className="space-y-3">
                {orderItems.map((item) => (
                  <div key={item.id} className="border border-gold/20 bg-card/60 p-3">
                    <div className="flex justify-between gap-4">
                      <span className="font-medium">{item.productNameSnapshot}</span>
                      <span>{formatMoney(item.lineTotalSnapshot, item.productCurrencySnapshot)}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      Size {item.selectedSize} / Qty {item.quantity}
                    </p>
                    {item.customSizeNote ? (
                      <p className="mt-2 text-xs leading-5 text-muted">Custom: {item.customSizeNote}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted">Local Amount</span>
              <span className="font-serif text-2xl">{formatMoney(order.productPriceSnapshot, order.productCurrencySnapshot)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted">Alipay RMB Amount</span>
              <span className="font-serif text-2xl">{formatCny(cnyBreakdown.totalCny)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted">Recipient</span>
              <span>{order.fullName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted">Address</span>
              <span className="max-w-md text-right leading-6">{address}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted">Status</span>
              <OrderStatusBadge status={order.status} />
            </div>
            {order.status === OrderStatus.PENDING_PAYMENT && order.paymentExpiresAt ? (
              <div className="flex justify-between gap-4">
                <span className="text-muted">Payment Deadline</span>
                <OrderPaymentCountdown orderId={order.id} expiresAt={order.paymentExpiresAt.toISOString()} />
              </div>
            ) : null}
          </div>

          <div className="mt-8">
            <PaymentBreakdown
              localPriceCents={order.productPriceSnapshot}
              localCurrency={order.productCurrencySnapshot}
              cnyToLocalRate={rate}
              productCny={cnyBreakdown.productCny}
              shippingFeeCny={cnyBreakdown.shippingFeeCny}
              totalCny={cnyBreakdown.totalCny}
            />
          </div>

          <div className="mt-8">
            {order.paymentScreenshot ? (
              <p className="mb-5 border border-gold/35 bg-paper px-4 py-3 text-sm text-muted">
                Payment screenshot uploaded. Waiting for confirmation.
              </p>
            ) : null}
            {canUpload ? (
              <PaymentUploadForm orderId={order.id} />
            ) : (
              <p className="border border-gold/35 bg-paper px-4 py-3 text-sm text-muted">
                This order is no longer accepting payment screenshots.
              </p>
            )}
          </div>
        </section>

        <aside className="paper-card p-6">
          {alipayQr.uploaded ? (
            <div className="relative aspect-square overflow-hidden border border-gold/35 bg-card">
              <Image
                src={alipayQr.src}
                alt="Alipay payment QR code"
                fill
                unoptimized
                sizes="480px"
                className="object-contain p-4"
              />
            </div>
          ) : (
            <div className="grid aspect-square place-items-center border border-dashed border-gold/60 bg-paper p-8 text-center">
              <div>
                <p className="font-serif text-3xl">Alipay QR</p>
                <p className="mt-3 text-sm leading-6 text-muted">
                  Merchant QR code is not uploaded yet. Upload it from Admin Rates.
                </p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
