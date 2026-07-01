import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { currencyForCountry, formatMoney, parseJsonList, priceForCountry } from "@/lib/format";
import { parseSizeStocks, stockForSize, totalStock } from "@/lib/stock";

type ProductCardProps = {
  product: {
    id: string;
    name: string;
    pricePhp: number;
    priceMyr: number;
    priceUsd: number;
    shortDescription: string;
    sizes: string;
    sizeStocks: string;
    mainImage: string | null;
  };
  viewerCountry?: string | null;
};

export function ProductCard({ product, viewerCountry }: ProductCardProps) {
  const sizes = parseJsonList(product.sizes);
  const stocks = parseSizeStocks(product.sizeStocks);
  const availableSizes = sizes.filter((size) => stockForSize(stocks, size) > 0);
  const isSoldOut = totalStock(stocks, sizes) <= 0;
  const currency = currencyForCountry(viewerCountry);
  const price = priceForCountry(product, viewerCountry);
  const showPrice = Boolean(viewerCountry);

  return (
    <article className="paper-card group flex h-full flex-col">
      <ProductImage src={product.mainImage} alt={product.name} className="aspect-[4/5]" />
      <div className="flex flex-1 flex-col gap-5 p-6">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-gold">Press-on Nail Set</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-ink">{product.name}</h2>
          <p className="mt-3 min-h-14 text-sm leading-6 text-muted">{product.shortDescription}</p>
        </div>
        <div className="mt-auto flex items-end justify-between gap-4">
          <div>
            <p className="font-serif text-2xl text-ink">
              {showPrice ? formatMoney(price, currency) : "Login to view price"}
            </p>
            <p className="mt-1 text-xs uppercase tracking-[0.14em] text-muted">
              {isSoldOut ? "Sold out" : `Sizes ${availableSizes.join(" / ")}`}
            </p>
          </div>
          <Link href={`/product/${product.id}`} className="fine-button px-4 py-3">
            View <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}
