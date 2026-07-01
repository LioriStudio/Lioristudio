import { formatCny, formatMoney, formatRate } from "@/lib/format";

type PaymentBreakdownProps = {
  localPriceCents: number;
  localCurrency: string;
  cnyToLocalRate: number;
  productCny: number;
  shippingFeeCny: number;
  totalCny: number;
};

export function PaymentBreakdown({
  localPriceCents,
  localCurrency,
  cnyToLocalRate,
  productCny,
  shippingFeeCny,
  totalCny
}: PaymentBreakdownProps) {
  return (
    <div className="border border-gold/35 bg-paper/75 p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="field-label">Alipay RMB Calculation</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-ink">{formatCny(totalCny)}</p>
        </div>
        <p className="text-xs uppercase tracking-[0.16em] text-muted">Alipay RMB Amount</p>
      </div>

      <div className="mt-5 grid gap-3 text-sm text-muted">
        <div className="flex justify-between gap-4 border-b border-gold/20 pb-3">
          <span>Product local subtotal</span>
          <span className="text-ink">{formatMoney(localPriceCents, localCurrency)}</span>
        </div>
        <div className="flex justify-between gap-4 border-b border-gold/20 pb-3">
          <span>Exchange rate</span>
          <span className="text-ink">1 CNY = {formatRate(cnyToLocalRate)} {localCurrency}</span>
        </div>
        <div className="flex justify-between gap-4 border-b border-gold/20 pb-3">
          <span>Converted product subtotal</span>
          <span className="text-ink">{formatCny(productCny)}</span>
        </div>
        <div className="flex justify-between gap-4 border-b border-gold/20 pb-3">
          <span>Shipping fee</span>
          <span className="text-ink">{formatCny(shippingFeeCny)}</span>
        </div>
        <div className="flex justify-between gap-4 text-base font-semibold text-ink">
          <span>Total RMB amount</span>
          <span>{formatCny(totalCny)}</span>
        </div>
      </div>
    </div>
  );
}
