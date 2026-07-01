import Link from "next/link";
import { ProductBulkImportForm } from "@/components/ProductBulkImportForm";

export default function BulkProductUploadPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-kicker">bulk upload</p>
          <h2 className="font-serif text-5xl font-semibold">Bulk Product Upload</h2>
        </div>
        <Link href="/admin/products" className="fine-button px-4 py-2">
          Back to Products
        </Link>
      </div>

      <ProductBulkImportForm />
    </div>
  );
}
