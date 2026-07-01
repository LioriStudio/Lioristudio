import Image from "next/image";
import Link from "next/link";
import { Edit, Plus, Power, SlidersHorizontal, Trash2, Upload } from "lucide-react";
import { ProductReorderEditor } from "@/components/ProductReorderEditor";
import { SearchForm } from "@/components/SearchForm";
import { deleteProductAction, toggleProductStatusAction } from "@/lib/actions/admin-products";
import { prisma } from "@/lib/db";
import { cleanText, formatDate, formatMoney, isUploadedImage, parseJsonList, productImageFallback } from "@/lib/format";
import { parseSizeStocks, stockForSize } from "@/lib/stock";

export const dynamic = "force-dynamic";

type AdminProductsPageProps = {
  searchParams: Promise<{ edit?: string; q?: string }>;
};

export default async function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  const query = await searchParams;
  const isEditMode = query.edit === "1";
  const searchQuery = cleanText(query.q || "", 120);
  const effectiveSearchQuery = isEditMode ? "" : searchQuery;
  const editModeHref = isEditMode ? "/admin/products" : "/admin/products?edit=1";
  const products = await prisma.product.findMany({
    where: effectiveSearchQuery
      ? {
          OR: [
            { name: { contains: effectiveSearchQuery } },
            { slug: { contains: effectiveSearchQuery } },
            { shortDescription: { contains: effectiveSearchQuery } },
            { description: { contains: effectiveSearchQuery } }
          ]
        }
      : {},
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }]
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-kicker">catalog</p>
          <h2 className="font-serif text-5xl font-semibold">Product Management</h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/products/new" className="dark-button">
            <Plus size={16} /> New Product
          </Link>
          <Link href="/admin/products/bulk" className="fine-button px-4 py-2">
            <Upload size={16} /> Bulk Upload
          </Link>
          <Link href={editModeHref} className="fine-button px-4 py-2">
            <SlidersHorizontal size={16} /> {isEditMode ? "Done" : "Edit Mode"}
          </Link>
        </div>
      </div>

      {!isEditMode ? (
        <SearchForm
          action="/admin/products"
          query={searchQuery}
          placeholder="Search products by name, slug, description, or style"
          clearHref="/admin/products"
        />
      ) : null}

      {isEditMode ? (
        <ProductReorderEditor
          products={products.map((product) => {
            const sizes = parseJsonList(product.sizes);
            const stocks = parseSizeStocks(product.sizeStocks);
            const imageSrc = productImageFallback(product.mainImage);

            return {
              id: product.id,
              name: product.name,
              imageSrc,
              imageIsUploaded: isUploadedImage(imageSrc),
              status: product.status,
              prices: [
                formatMoney(product.pricePhp, "PHP"),
                formatMoney(product.priceMyr, "MYR"),
                formatMoney(product.priceUsd, "USD")
              ],
              sizes: sizes.map((size) => `${size}: ${stockForSize(stocks, size)}`)
            };
          })}
        />
      ) : (
      <section className="ornate-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-gold/30 text-xs uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="px-5 py-4">Product</th>
                <th className="px-5 py-4">Prices</th>
                <th className="px-5 py-4">Sizes</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Updated</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const sizes = parseJsonList(product.sizes);
                const stocks = parseSizeStocks(product.sizeStocks);
                const imageSrc = productImageFallback(product.mainImage);

                return (
                <tr key={product.id} className="border-b border-gold/20">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-4">
                      <div className="relative h-16 w-16 overflow-hidden border border-gold/30 bg-paper">
                        <Image
                          src={imageSrc}
                          alt={product.name}
                          fill
                          sizes="64px"
                          className="object-cover"
                          unoptimized={isUploadedImage(imageSrc)}
                        />
                      </div>
                      <div>
                        <p className="font-serif text-2xl">{product.name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="space-y-1">
                      <p>{formatMoney(product.pricePhp, "PHP")}</p>
                      <p className="text-muted">{formatMoney(product.priceMyr, "MYR")}</p>
                      <p className="text-muted">{formatMoney(product.priceUsd, "USD")}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-muted">
                    <div className="flex flex-wrap gap-2">
                      {sizes.map((size) => (
                        <span key={size} className="border border-gold/25 bg-card/70 px-2 py-1 text-xs">
                          {size}: {stockForSize(stocks, size)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-4"><span className="status-pill">{product.status}</span></td>
                  <td className="px-5 py-4 text-muted">{formatDate(product.updatedAt)}</td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <Link href={`/admin/products/${product.id}/edit`} className="fine-button px-3 py-2" title="Edit product">
                        <Edit size={15} />
                      </Link>
                      <form action={toggleProductStatusAction.bind(null, product.id)}>
                        <button type="submit" className="fine-button px-3 py-2" title="Publish or unpublish">
                          <Power size={15} />
                        </button>
                      </form>
                      <form action={deleteProductAction.bind(null, product.id)}>
                        <button type="submit" className="fine-button px-3 py-2" title="Delete product">
                          <Trash2 size={15} />
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              );
              })}
              {!products.length ? (
                <tr>
                  <td className="px-5 py-10 text-center text-muted" colSpan={6}>
                    {effectiveSearchQuery ? "No products match this search." : "No products yet."}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
      )}
    </div>
  );
}
