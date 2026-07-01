"use server";

import { ProductStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as XLSX from "xlsx";
import { requireAdmin } from "@/lib/auth";
import { NAIL_SIZES } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { cleanText, parseJsonList, slugify, stringifyList } from "@/lib/format";
import {
  importCellText,
  importPriceToCents,
  importStatus,
  importStock,
  normalizeImportImagePath,
  PRODUCT_IMPORT_HEADERS,
  readImportCell,
  registerUploadedImage,
  splitImportGallery
} from "@/lib/product-import";
import { parseSizeStocks, stringifySizeStocks, type SizeStockMap } from "@/lib/stock";
import { formDataFile, formDataFiles, saveUploadedImage, saveUploadedImages } from "@/lib/upload";
import type { ActionState } from "@/lib/actions/types";

function parseProductForm(formData: FormData) {
  const name = cleanText(formData.get("name"), 120);
  const pricePhpInput = Number(cleanText(formData.get("pricePhp"), 20));
  const priceMyrInput = Number(cleanText(formData.get("priceMyr"), 20));
  const priceUsdInput = Number(cleanText(formData.get("priceUsd"), 20));
  const shortDescription = cleanText(formData.get("shortDescription"), 240);
  const description = cleanText(formData.get("description"), 3000);
  const status = cleanText(formData.get("status"), 20) as ProductStatus;
  const sizes = formData
    .getAll("sizes")
    .map((size) => cleanText(size, 20))
    .filter((size) => (NAIL_SIZES as readonly string[]).includes(size));
  const sizeStocks = NAIL_SIZES.reduce<SizeStockMap>((stocks, size) => {
    const stockInput = Number(cleanText(formData.get(`stock_${size}`), 20));
    stocks[size] = Number.isFinite(stockInput) ? Math.max(0, Math.floor(stockInput)) : 0;
    return stocks;
  }, {});

  if (!name) throw new Error("Product name is required.");
  if (!Number.isFinite(pricePhpInput) || pricePhpInput <= 0) throw new Error("Please enter a valid PHP price.");
  if (!Number.isFinite(priceMyrInput) || priceMyrInput <= 0) throw new Error("Please enter a valid MYR price.");
  if (!Number.isFinite(priceUsdInput) || priceUsdInput <= 0) throw new Error("Please enter a valid USD price.");
  if (!shortDescription) throw new Error("Short description is required.");
  if (!description) throw new Error("Description is required.");
  if (!Object.values(ProductStatus).includes(status)) throw new Error("Please choose a valid status.");
  if (sizes.length === 0) throw new Error("Please select at least one size.");

  return {
    name,
    price: Math.round(pricePhpInput * 100),
    pricePhp: Math.round(pricePhpInput * 100),
    priceMyr: Math.round(priceMyrInput * 100),
    priceUsd: Math.round(priceUsdInput * 100),
    shortDescription,
    description,
    status,
    sizes,
    sizeStocks
  };
}

async function createUniqueProductSlug(name: string, productId?: string) {
  const baseSlug = slugify(name) || "product";
  let slug = baseSlug;
  let suffix = 2;

  while (
    await prisma.product.findFirst({
      where: {
        slug,
        ...(productId ? { id: { not: productId } } : {})
      },
      select: { id: true }
    })
  ) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return slug;
}

async function nextTopSortOrder() {
  const firstProduct = await prisma.product.findFirst({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { sortOrder: true }
  });

  return (firstProduct?.sortOrder ?? 0) - 10;
}

async function nextBottomSortOrder() {
  const lastProduct = await prisma.product.findFirst({
    orderBy: [{ sortOrder: "desc" }, { createdAt: "asc" }],
    select: { sortOrder: true }
  });

  return (lastProduct?.sortOrder ?? 0) + 10;
}

async function orderedProducts() {
  return prisma.product.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true }
  });
}

async function applyProductOrder(productIds: string[]) {
  await prisma.$transaction(
    productIds.map((id, index) =>
      prisma.product.update({
        where: { id },
        data: { sortOrder: (index + 1) * 10 }
      })
    )
  );
}

function revalidateProductCatalog(productId?: string) {
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/admin/products");
  if (productId) revalidatePath(`/product/${productId}`);
}

export async function createProductAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();

  try {
    const data = parseProductForm(formData);
    const slug = await createUniqueProductSlug(data.name);
    const mainImage = await saveUploadedImage(formDataFile(formData, "mainImage"), "products");
    const galleryImages = await saveUploadedImages(formDataFiles(formData, "galleryImages"), "products");

    await prisma.product.create({
      data: {
        ...data,
        slug,
        sortOrder: await nextTopSortOrder(),
        sizes: stringifyList(data.sizes),
        sizeStocks: stringifySizeStocks(data.sizeStocks),
        mainImage: mainImage || "/brand/paper-front.png",
        galleryImages: stringifyList(galleryImages)
      }
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not create product." };
  }

  revalidateProductCatalog();
  redirect("/admin/products");
}

export async function updateProductAction(
  productId: string,
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  try {
    const existing = await prisma.product.findUnique({ where: { id: productId } });
    if (!existing) return { error: "Product not found." };

    const data = parseProductForm(formData);
    const slug = await createUniqueProductSlug(data.name, productId);
    const mainImage = await saveUploadedImage(formDataFile(formData, "mainImage"), "products");
    const newGallery = await saveUploadedImages(formDataFiles(formData, "galleryImages"), "products");
    const shouldClearGallery = formData.get("clearGallery") === "on";
    const existingGallery = shouldClearGallery ? [] : parseJsonList(existing.galleryImages);

    await prisma.product.update({
      where: { id: productId },
      data: {
        ...data,
        slug,
        sizes: stringifyList(data.sizes),
        sizeStocks: stringifySizeStocks(data.sizeStocks),
        mainImage: mainImage || existing.mainImage || "/brand/paper-front.png",
        galleryImages: stringifyList([...existingGallery, ...newGallery])
      }
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not update product." };
  }

  revalidateProductCatalog(productId);
  redirect("/admin/products");
}

function requireImportFile(formData: FormData) {
  const file = formData.get("productImportFile");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Please upload an Excel file.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("The Excel file must be 5MB or smaller.");
  }

  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!extension || !["xlsx", "xls", "csv"].includes(extension)) {
    throw new Error("Please upload an .xlsx, .xls, or .csv file.");
  }

  return file;
}

async function saveBulkProductImages(formData: FormData) {
  const imageFiles = formDataFiles(formData, "productImageFiles");
  const uploadedImages = new Map<string, string>();
  let savedCount = 0;

  for (const imageFile of imageFiles) {
    const savedPath = await saveUploadedImage(imageFile, "products");
    if (savedPath) {
      registerUploadedImage(uploadedImages, imageFile.name, savedPath);
      savedCount += 1;
    }
  }

  return {
    uploadedImages,
    savedCount
  };
}

function resolveImportedPrice(
  row: Record<string, unknown>,
  header: string,
  existingPrice: number | null,
  rowNumber: number
) {
  const rawValue = readImportCell(row, header);
  const text = importCellText(rawValue, 60);
  const price = importPriceToCents(rawValue);
  if (price !== null) return price;
  if (text) throw new Error(`Row ${rowNumber}: ${header} must be a valid number.`);
  if (existingPrice && existingPrice > 0) return existingPrice;
  throw new Error(`Row ${rowNumber}: ${header} is required.`);
}

function resolveImportedText(
  row: Record<string, unknown>,
  header: string,
  existingValue: string | null,
  rowNumber: number,
  maxLength: number
) {
  const text = importCellText(readImportCell(row, header), maxLength);
  if (text) return text;
  if (existingValue) return existingValue;
  throw new Error(`Row ${rowNumber}: ${header} is required.`);
}

function resolveImportedStatus(row: Record<string, unknown>, existingStatus: ProductStatus | null, rowNumber: number) {
  const rawValue = readImportCell(row, "Status");
  const text = importCellText(rawValue, 20);
  const status = importStatus(rawValue);
  if (status) return status;
  if (!text && existingStatus) return existingStatus;
  if (!text) return ProductStatus.DRAFT;
  throw new Error(`Row ${rowNumber}: Status must be DRAFT, ACTIVE, or ARCHIVED.`);
}

function resolveImportedStocks(row: Record<string, unknown>, existingSizes: string[], existingStocks: SizeStockMap) {
  const sizes = new Set<string>();
  const sizeStocks: SizeStockMap = {};
  const standardSizes = NAIL_SIZES.filter((size) => size !== "Custom");

  for (const size of standardSizes) {
    const stock = importStock(readImportCell(row, `${size} Stock`));
    if (stock === null && existingSizes.length) {
      if (existingSizes.includes(size)) sizes.add(size);
      sizeStocks[size] = existingStocks[size] ?? 0;
    } else {
      sizes.add(size);
      sizeStocks[size] = stock ?? 0;
    }
  }

  const customStock = importStock(readImportCell(row, "Custom Stock"));
  if (customStock === null && existingSizes.length) {
    if (existingSizes.includes("Custom")) sizes.add("Custom");
    sizeStocks.Custom = existingStocks.Custom ?? 0;
  } else if ((customStock ?? 0) > 0) {
    sizes.add("Custom");
    sizeStocks.Custom = customStock ?? 0;
  } else {
    sizeStocks.Custom = 0;
  }

  return {
    sizes: Array.from(sizes),
    sizeStocks
  };
}

export async function bulkImportProductsAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();

  try {
    const file = requireImportFile(formData);
    const { uploadedImages, savedCount } = await saveBulkProductImages(formData);
    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) throw new Error("The Excel file has no sheets.");

    const sheet = workbook.Sheets[sheetName];
    const headerRows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, blankrows: false });
    const firstRow = (headerRows[0] || []).map((cell) => importCellText(cell, 120));
    const normalizedHeaders = new Set(firstRow.map((header) => header.trim().toLowerCase()));
    const missingHeaders = PRODUCT_IMPORT_HEADERS.filter(
      (header) => !normalizedHeaders.has(header.toLowerCase())
    );
    if (missingHeaders.length) {
      throw new Error(`Missing template column(s): ${missingHeaders.join(", ")}.`);
    }

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
    if (!rows.length) throw new Error("The Excel file has no product rows.");

    let created = 0;
    let updated = 0;
    let skipped = 0;
    let nextSortOrder = await nextBottomSortOrder();

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const rowNumber = index + 2;
      const name = importCellText(readImportCell(row, "Product Name"), 120);
      if (!name) {
        skipped += 1;
        continue;
      }

      const existing = await prisma.product.findFirst({
        where: { name },
        orderBy: { createdAt: "asc" }
      });

      const sortOrderInput = importStock(readImportCell(row, "Sort Order"));
      const existingSizes = existing ? parseJsonList(existing.sizes) : [];
      const existingStocks = existing ? parseSizeStocks(existing.sizeStocks) : {};
      const importedStocks = resolveImportedStocks(row, existingSizes, existingStocks);
      const mainImage = normalizeImportImagePath(readImportCell(row, "Main Image Path"), uploadedImages);
      const galleryImages = splitImportGallery(readImportCell(row, "Gallery Image Paths"), uploadedImages);
      const sortOrder =
        sortOrderInput !== null
          ? Math.max(1, sortOrderInput) * 10
          : existing?.sortOrder ?? nextSortOrder;

      const data = {
        name,
        slug: await createUniqueProductSlug(name, existing?.id),
        pricePhp: resolveImportedPrice(row, "PHP Price", existing?.pricePhp ?? null, rowNumber),
        priceMyr: resolveImportedPrice(row, "MYR Price", existing?.priceMyr ?? null, rowNumber),
        priceUsd: resolveImportedPrice(row, "USD Price", existing?.priceUsd ?? null, rowNumber),
        shortDescription: resolveImportedText(
          row,
          "Short Description",
          existing?.shortDescription ?? null,
          rowNumber,
          240
        ),
        description: resolveImportedText(row, "Description", existing?.description ?? null, rowNumber, 3000),
        status: resolveImportedStatus(row, existing?.status ?? null, rowNumber),
        sortOrder,
        sizes: stringifyList(importedStocks.sizes),
        sizeStocks: stringifySizeStocks(importedStocks.sizeStocks),
        mainImage: mainImage || existing?.mainImage || "/brand/paper-front.png",
        galleryImages: galleryImages.length
          ? stringifyList(galleryImages)
          : existing?.galleryImages ?? stringifyList([])
      };

      if (existing) {
        await prisma.product.update({
          where: { id: existing.id },
          data: {
            ...data,
            price: data.pricePhp
          }
        });
        updated += 1;
      } else {
        await prisma.product.create({
          data: {
            ...data,
            price: data.pricePhp
          }
        });
        created += 1;
        if (sortOrderInput === null) nextSortOrder += 10;
      }
    }

    revalidateProductCatalog();
    return {
      success: `Bulk import complete. Created ${created}, updated ${updated}, skipped ${skipped}. Uploaded ${savedCount} image(s).`
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not import products." };
  }
}

export async function deleteProductAction(productId: string) {
  await requireAdmin();
  await prisma.product.delete({ where: { id: productId } });
  revalidateProductCatalog(productId);
}

export async function toggleProductStatusAction(productId: string) {
  await requireAdmin();
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) return;

  await prisma.product.update({
    where: { id: productId },
    data: {
      status: product.status === ProductStatus.ACTIVE ? ProductStatus.DRAFT : ProductStatus.ACTIVE
    }
  });

  revalidateProductCatalog(productId);
}

export async function reorderProductsAction(productIds: string[]) {
  await requireAdmin();
  const existingProducts = await orderedProducts();
  const existingIds = new Set(existingProducts.map((product) => product.id));
  const requestedIds = productIds.filter((id) => existingIds.has(id));
  const missingIds = existingProducts
    .map((product) => product.id)
    .filter((id) => !requestedIds.includes(id));

  await applyProductOrder([...requestedIds, ...missingIds]);
  revalidateProductCatalog();
}

export async function moveProductAction(productId: string, direction: "up" | "down") {
  await requireAdmin();
  const products = await orderedProducts();
  const ids = products.map((product) => product.id);
  const index = ids.indexOf(productId);
  if (index === -1) return;

  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= ids.length) return;

  [ids[index], ids[targetIndex]] = [ids[targetIndex], ids[index]];
  await applyProductOrder(ids);
  revalidateProductCatalog(productId);
}

export async function topProductAction(productId: string) {
  await requireAdmin();
  const products = await orderedProducts();
  const ids = products.map((product) => product.id);
  if (!ids.includes(productId)) return;

  await applyProductOrder([productId, ...ids.filter((id) => id !== productId)]);
  revalidateProductCatalog(productId);
}

export async function setProductRankAction(productId: string, formData: FormData) {
  await requireAdmin();
  const rankInput = Number(cleanText(formData.get("rank"), 20));
  if (!Number.isFinite(rankInput)) return;

  const products = await orderedProducts();
  const ids = products.map((product) => product.id);
  const currentIndex = ids.indexOf(productId);
  if (currentIndex === -1) return;

  const [id] = ids.splice(currentIndex, 1);
  const targetIndex = Math.min(ids.length, Math.max(0, Math.floor(rankInput) - 1));
  ids.splice(targetIndex, 0, id);
  await applyProductOrder(ids);
  revalidateProductCatalog(productId);
}
