import { notFound } from "next/navigation";
import { ProductForm } from "@/components/ProductForm";
import { prisma } from "@/lib/db";
import { parseJsonList } from "@/lib/format";
import { parseSizeStocks } from "@/lib/stock";

type EditProductPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) notFound();

  return (
    <div>
      <div className="mb-6">
        <p className="section-kicker">edit set</p>
        <h2 className="font-serif text-5xl font-semibold">Edit Product</h2>
      </div>
      <ProductForm
        product={{
          id: product.id,
          name: product.name,
          price: product.price,
          pricePhp: product.pricePhp,
          priceMyr: product.priceMyr,
          priceUsd: product.priceUsd,
          shortDescription: product.shortDescription,
          description: product.description,
          sizes: parseJsonList(product.sizes),
          sizeStocks: parseSizeStocks(product.sizeStocks),
          mainImage: product.mainImage,
          galleryImages: parseJsonList(product.galleryImages),
          status: product.status
        }}
      />
    </div>
  );
}
