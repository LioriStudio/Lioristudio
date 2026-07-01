import { COUNTRY_OPTIONS, DEFAULT_COUNTRY, type SupportedCountry, type SupportedCurrency } from "@/lib/constants";

export function isSupportedCountry(value: string | null | undefined): value is SupportedCountry {
  return COUNTRY_OPTIONS.some((country) => country.value === value);
}

export function countryLabel(country: string | null | undefined) {
  return COUNTRY_OPTIONS.find((option) => option.value === country)?.label || "Other";
}

export function currencyForCountry(country: string | null | undefined): SupportedCurrency {
  return COUNTRY_OPTIONS.find((option) => option.value === country)?.currency || "USD";
}

export function localeForCurrency(currency: string | null | undefined) {
  return COUNTRY_OPTIONS.find((option) => option.currency === currency)?.locale || "en-US";
}

export function priceForCountry(
  product: { pricePhp: number; priceMyr: number; priceUsd: number },
  country: string | null | undefined
) {
  if (country === "PHILIPPINES") return product.pricePhp;
  if (country === "MALAYSIA") return product.priceMyr;
  return product.priceUsd;
}

export function formatMoney(cents: number, currency: string = currencyForCountry(DEFAULT_COUNTRY)) {
  return new Intl.NumberFormat(localeForCurrency(currency), {
    style: "currency",
    currency
  }).format(cents / 100);
}

export function formatCny(cents: number) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY"
  }).format(cents / 100);
}

export function formatRate(cnyToLocalRate: number) {
  return (cnyToLocalRate / 10000).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4
  });
}

export function parseRateToScaled(value: FormDataEntryValue | null) {
  const input = Number(cleanText(value, 20));
  if (!Number.isFinite(input) || input <= 0) return null;
  return Math.round(input * 10000);
}

export function calculateCnyBreakdown(localPriceCents: number, cnyToLocalRate: number, shippingFeeCny: number) {
  if (!Number.isFinite(cnyToLocalRate) || cnyToLocalRate <= 0) {
    return {
      productCny: 0,
      shippingFeeCny,
      totalCny: shippingFeeCny
    };
  }

  const productCny = Math.ceil((localPriceCents * 10000) / cnyToLocalRate);
  return {
    productCny,
    shippingFeeCny,
    totalCny: productCny + shippingFeeCny
  };
}

export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(date));
}

export function parseJsonList(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function stringifyList(values: string[]) {
  return JSON.stringify(values.filter(Boolean));
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function cleanText(value: FormDataEntryValue | null, maxLength = 300) {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

export function cleanEmail(value: FormDataEntryValue | null) {
  return cleanText(value, 254).toLowerCase();
}

export function getSafeNext(value: FormDataEntryValue | string | null | undefined) {
  const next = String(value ?? "").trim();
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("://")) return "";
  return next;
}

export function productImageFallback(path?: string | null) {
  return path || "/brand/paper-front.png";
}

export function isUploadedImage(path?: string | null) {
  return Boolean(path?.startsWith("/uploads/"));
}
