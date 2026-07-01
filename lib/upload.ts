import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { publicRouteFilePath, uploadStorageRoot } from "@/lib/storage";

const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Map([
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/jepg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"]
]);

const ALLOWED_EXTENSIONS = new Map([
  ["jpg", "jpg"],
  ["jpeg", "jpg"],
  ["jepg", "jpg"],
  ["png", "png"],
  ["webp", "webp"]
]);

export async function saveUploadedImage(file: File | null, folder: "products" | "payments") {
  if (!file || file.size === 0) return null;

  const { extension, bytes } = await validateImageFile(file);
  const fileName = `${Date.now()}-${crypto.randomUUID()}.${extension}`;
  const uploadDir = path.join(uploadStorageRoot(), folder);
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, fileName), bytes);

  return `/uploads/${folder}/${fileName}`;
}

async function validateImageFile(file: File) {
  const originalExtension = file.name.split(".").pop()?.toLowerCase() || "";
  const extension = ALLOWED_TYPES.get(file.type) || ALLOWED_EXTENSIONS.get(originalExtension);
  if (!extension) {
    throw new Error("Only jpg, jpeg, png, and webp files are allowed.");
  }

  if (file.size > MAX_UPLOAD_SIZE) {
    throw new Error("Image must be smaller than 5MB.");
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  return { extension, bytes };
}

export async function saveFixedImage(file: File | null, relativePath: string) {
  if (!file || file.size === 0) return false;

  const { bytes } = await validateImageFile(file);
  const normalized = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (normalized.startsWith("../") || normalized.includes("/../")) {
    throw new Error("Invalid upload path.");
  }

  const outputPath = publicRouteFilePath(normalized);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, bytes);
  return true;
}

export async function saveFixedImageSet(file: File | null, relativeBasePath: string) {
  if (!file || file.size === 0) return null;

  const { extension, bytes } = await validateImageFile(file);
  const normalized = relativeBasePath.replace(/\\/g, "/").replace(/^\/+/, "").replace(/\.[a-z0-9]+$/i, "");
  if (normalized.startsWith("../") || normalized.includes("/../")) {
    throw new Error("Invalid upload path.");
  }

  const baseName = path.basename(normalized);

  for (const oldExtension of ["jpg", "jpeg", "jepg", "png", "webp"]) {
    await fs.rm(publicRouteFilePath(`${path.dirname(normalized)}/${baseName}.${oldExtension}`), { force: true });
  }

  const relativePath = `${normalized}.${extension}`;
  const outputPath = publicRouteFilePath(relativePath);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, bytes);
  return `/${relativePath}`;
}

export async function saveUploadedImages(files: File[], folder: "products" | "payments") {
  const saved: string[] = [];
  for (const file of files) {
    const pathName = await saveUploadedImage(file, folder);
    if (pathName) saved.push(pathName);
  }
  return saved;
}

export function formDataFile(formData: FormData, name: string) {
  const value = formData.get(name);
  return value instanceof File ? value : null;
}

export function formDataFiles(formData: FormData, name: string) {
  return formData.getAll(name).filter((value): value is File => value instanceof File && value.size > 0);
}
