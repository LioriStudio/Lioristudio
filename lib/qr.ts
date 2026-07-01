import { promises as fs } from "node:fs";
import { publicRouteFilePath } from "@/lib/storage";

export type QrImageKey = "alipay" | "wechat" | "whatsapp";

const QR_BASE_PATHS: Record<QrImageKey, string> = {
  alipay: "qr/payment/alipay-qr",
  wechat: "qr/contact/wechat-qr",
  whatsapp: "qr/contact/whatsapp-qr"
};

const QR_EXTENSIONS = ["png", "jpg", "jpeg", "webp"] as const;

export function qrUploadBase(key: QrImageKey) {
  return QR_BASE_PATHS[key];
}

export async function resolveQrImage(key: QrImageKey) {
  for (const extension of QR_EXTENSIONS) {
    const relativePath = `${QR_BASE_PATHS[key]}.${extension}`;
    const fullPath = publicRouteFilePath(relativePath);

    try {
      const stat = await fs.stat(fullPath);
      return {
        src: `/${relativePath}?v=${Math.floor(stat.mtimeMs)}`,
        uploaded: true
      };
    } catch {
      // Keep checking the other supported image extensions.
    }
  }

  return {
    src: "",
    uploaded: false
  };
}
