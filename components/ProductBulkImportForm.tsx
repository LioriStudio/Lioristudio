"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { useActionState } from "react";
import { bulkImportProductsAction } from "@/lib/actions/admin-products";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

const initialState = { error: "", success: "" };

export function ProductBulkImportForm() {
  const [state, formAction] = useActionState(bulkImportProductsAction, initialState);

  return (
    <form action={formAction} className="ornate-panel space-y-6 p-6 md:p-8">
      <StatusMessage error={state.error} success={state.success} />

      <div>
        <label className="block">
          <span className="field-label">Excel File</span>
          <input
            className="field-input file:mr-4 file:border-0 file:bg-charcoal file:px-4 file:py-2 file:text-sm file:font-semibold file:text-card"
            type="file"
            name="productImportFile"
            accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
            required
          />
        </label>
        <Link
          href="/admin/products/template"
          className="mt-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted underline decoration-gold underline-offset-4"
        >
          <Download size={14} /> Download template
        </Link>
      </div>

      <label className="block">
        <span className="field-label">Product Images</span>
        <input
          className="field-input file:mr-4 file:border-0 file:bg-charcoal file:px-4 file:py-2 file:text-sm file:font-semibold file:text-card"
          type="file"
          name="productImageFiles"
          accept=".jpg,.jpeg,.jepg,.png,.webp,image/jpeg,image/png,image/webp"
          multiple
        />
      </label>

      <div className="border border-gold/25 bg-card/70 p-4 text-sm leading-6 text-muted">
        <p>Use the template columns exactly. Products with the same name will be updated.</p>
        <p>Enter 0 for XS, S, M, or L stock to show that size as sold out. Enter 0 for Custom Stock to disable Custom.</p>
        <p>Upload product images here, then enter the original image file names in the Excel image columns, such as pearl-veil-main.jpg.</p>
        <p>JPG, JPEG, PNG, and WEBP files are supported. Existing /uploads/products paths still work.</p>
      </div>

      <SubmitButton pendingLabel="Importing..." className="w-full sm:w-auto">
        Import Products
      </SubmitButton>
    </form>
  );
}
