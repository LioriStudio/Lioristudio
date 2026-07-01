import { ProductStatus } from "@prisma/client";

export const PRODUCT_IMPORT_HEADERS = [
  "Sort Order",
  "Product Name",
  "Status",
  "PHP Price",
  "MYR Price",
  "USD Price",
  "Short Description",
  "Description",
  "XS Stock",
  "S Stock",
  "M Stock",
  "L Stock",
  "Custom Stock",
  "Main Image Path",
  "Gallery Image Paths"
] as const;

export const PRODUCT_IMPORT_SAMPLE = [
  1,
  "Pearl Veil",
  "ACTIVE",
  1880,
  158,
  38,
  "Soft pearl press-on nail set.",
  "Handmade press-on nails with a refined pearlescent finish.",
  6,
  6,
  4,
  0,
  2,
  "pearl-veil-main.jpg",
  "pearl-veil-1.png; pearl-veil-2.jpeg"
];

export const PRODUCT_IMPORT_NOTES = [
  ["Column", "How to fill"],
  ["Sort Order", "Optional. 1 appears first in Shop. Leave blank to append new products."],
  ["Product Name", "Required. If the same product name exists, the row updates that product."],
  ["Status", "Use DRAFT, ACTIVE, or ARCHIVED. Leave blank on existing products to keep current status."],
  ["PHP/MYR/USD Price", "Enter plain numbers only, such as 1880 or 1880.50. Leave blank on existing products to keep current prices."],
  ["XS/S/M/L Stock", "Enter 0 to keep the size visible as sold out. Leave blank on existing products to keep current stock."],
  ["Custom Stock", "Enter 0 to remove Custom from available sizes. Enter a positive number to enable Custom."],
  ["Main Image Path", "Enter the original uploaded image file name, such as pearl-veil-main.jpg. JPG, JPEG, PNG, and WEBP are supported."],
  ["Gallery Image Paths", "Enter original uploaded image file names separated by semicolons, commas, or line breaks. Existing /uploads/products paths also work."]
];

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".jepg", ".png", ".webp"];

export type UploadedImageMap = Map<string, string>;

export function normalizeImportKey(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function readImportCell(row: Record<string, unknown>, header: string) {
  const exact = row[header];
  if (exact !== undefined) return exact;

  const normalizedHeader = normalizeImportKey(header);
  const foundKey = Object.keys(row).find((key) => normalizeImportKey(key) === normalizedHeader);
  return foundKey ? row[foundKey] : "";
}

export function importCellText(value: unknown, maxLength = 3000) {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

export function importOptionalNumber(value: unknown) {
  const text = importCellText(value, 60);
  if (!text) return null;

  const normalized = text.replace(/,/g, "").replace(/[^0-9.-]/g, "");
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

export function importPriceToCents(value: unknown) {
  const number = importOptionalNumber(value);
  if (number === null || number <= 0) return null;
  return Math.round(number * 100);
}

export function importStock(value: unknown) {
  const number = importOptionalNumber(value);
  if (number === null) return null;
  return Math.max(0, Math.floor(number));
}

export function importStatus(value: unknown) {
  const text = importCellText(value, 20).toUpperCase();
  if (!text) return null;
  return Object.values(ProductStatus).includes(text as ProductStatus) ? (text as ProductStatus) : null;
}

function imageLookupKeys(value: string) {
  const normalized = value.replace(/\\/g, "/").trim();
  const fileName = normalized.split("/").filter(Boolean).pop() || normalized;

  return [
    normalized.toLowerCase(),
    fileName.toLowerCase(),
    `/uploads/products/${fileName}`.toLowerCase()
  ];
}

export function registerUploadedImage(uploadedImages: UploadedImageMap, originalName: string, savedPath: string) {
  for (const key of imageLookupKeys(originalName)) {
    uploadedImages.set(key, savedPath);
  }
}

export function normalizeImportImagePath(value: unknown, uploadedImages?: UploadedImageMap) {
  const text = importCellText(value, 500);
  if (!text) return "";

  for (const key of imageLookupKeys(text)) {
    const uploadedPath = uploadedImages?.get(key);
    if (uploadedPath) return uploadedPath;
  }

  const normalized = text.replace(/\\/g, "/").trim();
  const fileName = normalized.split("/").filter(Boolean).pop() || normalized;
  const extension = fileName.match(/\.[a-z0-9]+$/i)?.[0].toLowerCase();
  if (extension && !IMAGE_EXTENSIONS.includes(extension)) return "";
  if (normalized.startsWith("/uploads/products/") || normalized.startsWith("/brand/")) return normalized;
  if (normalized.startsWith("/")) return normalized;
  return `/uploads/products/${fileName}`;
}

export function splitImportGallery(value: unknown, uploadedImages?: UploadedImageMap) {
  return importCellText(value, 3000)
    .split(/[;,\n]+/)
    .map((item) => normalizeImportImagePath(item, uploadedImages))
    .filter(Boolean);
}
