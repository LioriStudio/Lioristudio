import path from "node:path";

const PUBLIC_ROOT = path.join(process.cwd(), "public");

function configuredStorageRoot() {
  const value = process.env.APP_STORAGE_DIR?.trim();
  return value ? path.resolve(value) : PUBLIC_ROOT;
}

export function uploadStorageRoot() {
  return path.join(configuredStorageRoot(), "uploads");
}

export function qrStorageRoot() {
  return path.join(configuredStorageRoot(), "qr");
}

export function publicRouteFilePath(relativePath: string) {
  const normalized = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");

  if (normalized.startsWith("../") || normalized.includes("/../")) {
    throw new Error("Invalid file path.");
  }

  if (normalized.startsWith("uploads/")) {
    return path.join(uploadStorageRoot(), normalized.slice("uploads/".length));
  }

  if (normalized.startsWith("qr/")) {
    return path.join(qrStorageRoot(), normalized.slice("qr/".length));
  }

  return path.join(PUBLIC_ROOT, normalized);
}
