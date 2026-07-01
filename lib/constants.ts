export const NAIL_SIZES = ["XS", "S", "M", "L", "Custom"] as const;

export const COUNTRY_OPTIONS = [
  {
    value: "PHILIPPINES",
    label: "Philippines",
    currency: "PHP",
    locale: "en-PH"
  },
  {
    value: "MALAYSIA",
    label: "Malaysia",
    currency: "MYR",
    locale: "en-MY"
  },
  {
    value: "OTHER",
    label: "Other",
    currency: "USD",
    locale: "en-US"
  }
] as const;

export type SupportedCountry = (typeof COUNTRY_OPTIONS)[number]["value"];
export type SupportedCurrency = (typeof COUNTRY_OPTIONS)[number]["currency"];

export const CURRENCY_SETTING_OPTIONS = [
  {
    country: "PHILIPPINES",
    countryLabel: "Philippines",
    currency: "PHP",
    currencyLabel: "Philippine Peso"
  },
  {
    country: "MALAYSIA",
    countryLabel: "Malaysia",
    currency: "MYR",
    currencyLabel: "Malaysian Ringgit"
  },
  {
    country: "OTHER",
    countryLabel: "Other",
    currency: "USD",
    currencyLabel: "US Dollar"
  }
] as const;

export const ORDER_STATUS_COPY = {
  PENDING_PAYMENT: "Waiting for payment",
  PAYMENT_SUBMITTED: "Payment submitted, waiting for review",
  PAYMENT_APPROVED: "Payment confirmed, preparing your order",
  SHIPPED: "In transit",
  COMPLETED: "Completed",
  REJECTED: "Payment issue, stock released",
  CANCELLED: "Order cancelled"
} as const;

export const ADMIN_ORDER_FILTERS = [
  { label: "All", value: "ALL" },
  { label: "Pending Payment", value: "PENDING_PAYMENT" },
  { label: "Payment Submitted", value: "PAYMENT_SUBMITTED" },
  { label: "Approved", value: "PAYMENT_APPROVED" },
  { label: "In Transit", value: "SHIPPED" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Cancelled", value: "CANCELLED" }
] as const;

export const DEFAULT_COUNTRY: SupportedCountry = "PHILIPPINES";
