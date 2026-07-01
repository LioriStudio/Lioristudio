import * as XLSX from "xlsx";
import { requireAdmin } from "@/lib/auth";
import {
  PRODUCT_IMPORT_HEADERS,
  PRODUCT_IMPORT_NOTES,
  PRODUCT_IMPORT_SAMPLE
} from "@/lib/product-import";

export const dynamic = "force-dynamic";

export async function GET() {
  await requireAdmin();

  const workbook = XLSX.utils.book_new();
  const productSheet = XLSX.utils.aoa_to_sheet([
    [...PRODUCT_IMPORT_HEADERS],
    PRODUCT_IMPORT_SAMPLE
  ]);
  productSheet["!cols"] = PRODUCT_IMPORT_HEADERS.map((header) => ({
    wch: Math.max(14, header.length + 4)
  }));

  const notesSheet = XLSX.utils.aoa_to_sheet(PRODUCT_IMPORT_NOTES);
  notesSheet["!cols"] = [{ wch: 24 }, { wch: 110 }];

  XLSX.utils.book_append_sheet(workbook, productSheet, "Products");
  XLSX.utils.book_append_sheet(workbook, notesSheet, "Notes");

  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="liori-product-import-template.xlsx"'
    }
  });
}
