import { NAIL_SIZES } from "@/lib/constants";

export type SizeStockMap = Record<string, number>;

export function parseSizeStocks(value: string | null | undefined): SizeStockMap {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

    return Object.fromEntries(
      Object.entries(parsed).map(([size, stock]) => [
        size,
        Math.max(0, Math.floor(Number(stock) || 0))
      ])
    );
  } catch {
    return {};
  }
}

export function stringifySizeStocks(stocks: SizeStockMap) {
  const normalized: SizeStockMap = {};

  for (const size of NAIL_SIZES) {
    normalized[size] = Math.max(0, Math.floor(Number(stocks[size]) || 0));
  }

  return JSON.stringify(normalized);
}

export function stockForSize(stocks: SizeStockMap, size: string) {
  return Math.max(0, Math.floor(Number(stocks[size]) || 0));
}

export function totalStock(stocks: SizeStockMap, sizes: string[]) {
  return sizes.reduce((total, size) => total + stockForSize(stocks, size), 0);
}

export function defaultSizeStocks(stock = 6) {
  return Object.fromEntries(NAIL_SIZES.map((size) => [size, stock])) as SizeStockMap;
}
