"use client";

import { ProductStatus } from "@prisma/client";
import { useActionState } from "react";
import { createProductAction, updateProductAction } from "@/lib/actions/admin-products";
import { NAIL_SIZES } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import type { SizeStockMap } from "@/lib/stock";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

type EditableProduct = {
  id: string;
  name: string;
  price: number;
  pricePhp: number;
  priceMyr: number;
  priceUsd: number;
  shortDescription: string;
  description: string;
  sizes: string[];
  sizeStocks: SizeStockMap;
  mainImage: string | null;
  galleryImages: string[];
  status: ProductStatus;
};

const initialState = { error: "", success: "" };

export function ProductForm({ product }: { product?: EditableProduct }) {
  const action = product ? updateProductAction.bind(null, product.id) : createProductAction;
  const [state, formAction] = useActionState(action, initialState);

  return (
    <form action={formAction} className="ornate-panel space-y-6 p-6 md:p-8">
      <StatusMessage error={state.error} success={state.success} />

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="field-label">Product Name</span>
          <input className="field-input" name="name" defaultValue={product?.name} required />
        </label>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="field-label">Philippines Price ({product ? formatMoney(product.pricePhp, "PHP") : "PHP"})</span>
          <input
            className="field-input"
            name="pricePhp"
            type="number"
            min="0.01"
            step="0.01"
            defaultValue={product ? (product.pricePhp / 100).toFixed(2) : ""}
            required
          />
        </label>
        <label className="block">
          <span className="field-label">Malaysia Price ({product ? formatMoney(product.priceMyr, "MYR") : "MYR"})</span>
          <input
            className="field-input"
            name="priceMyr"
            type="number"
            min="0.01"
            step="0.01"
            defaultValue={product ? (product.priceMyr / 100).toFixed(2) : ""}
            required
          />
        </label>
        <label className="block">
          <span className="field-label">Other Price ({product ? formatMoney(product.priceUsd, "USD") : "USD"})</span>
          <input
            className="field-input"
            name="priceUsd"
            type="number"
            min="0.01"
            step="0.01"
            defaultValue={product ? (product.priceUsd / 100).toFixed(2) : ""}
            required
          />
        </label>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="field-label">Status</span>
          <select className="field-input" name="status" defaultValue={product?.status || ProductStatus.DRAFT}>
            <option value={ProductStatus.DRAFT}>Draft</option>
            <option value={ProductStatus.ACTIVE}>Active</option>
            <option value={ProductStatus.ARCHIVED}>Archived</option>
          </select>
        </label>
      </div>

      <label className="block">
        <span className="field-label">Short Description</span>
        <input className="field-input" name="shortDescription" defaultValue={product?.shortDescription} required />
      </label>

      <label className="block">
        <span className="field-label">Description</span>
        <textarea className="field-input min-h-40" name="description" defaultValue={product?.description} required />
      </label>

      <div>
        <p className="field-label">Available Sizes & Stock</p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {NAIL_SIZES.map((size) => {
            const isChecked = product?.sizes.includes(size) ?? true;
            const stock = product ? product.sizeStocks[size] ?? 0 : 6;

            return (
              <div key={size} className="border border-gold/35 bg-card/80 p-3 text-sm text-ink">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="sizes"
                    value={size}
                    defaultChecked={isChecked}
                    className="accent-charcoal"
                  />
                  <span className="font-semibold uppercase tracking-[0.14em]">{size}</span>
                </label>
                <label className="mt-3 block">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-muted">Stock</span>
                  <input
                    className="field-input mt-1 px-3 py-2"
                    name={`stock_${size}`}
                    type="number"
                    min="0"
                    step="1"
                    defaultValue={stock}
                  />
                </label>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="field-label">Main Image</span>
          <input className="field-input file:mr-4 file:border-0 file:bg-charcoal file:px-4 file:py-2 file:text-sm file:font-semibold file:text-card" type="file" name="mainImage" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" />
          {product?.mainImage ? <span className="mt-2 block text-xs text-muted">Current: {product.mainImage}</span> : null}
        </label>
        <label className="block">
          <span className="field-label">Gallery Images</span>
          <input className="field-input file:mr-4 file:border-0 file:bg-charcoal file:px-4 file:py-2 file:text-sm file:font-semibold file:text-card" type="file" name="galleryImages" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple />
          {product?.galleryImages.length ? (
            <span className="mt-2 block text-xs text-muted">{product.galleryImages.length} gallery image(s)</span>
          ) : null}
        </label>
      </div>

      {product ? (
        <label className="flex items-center gap-3 text-sm text-muted">
          <input type="checkbox" name="clearGallery" className="accent-charcoal" />
          Clear existing gallery before adding new images
        </label>
      ) : null}

      <SubmitButton pendingLabel="Saving..." className="w-full sm:w-auto">
        {product ? "Save Product" : "Create Product"}
      </SubmitButton>
    </form>
  );
}
