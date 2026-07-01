import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { uploadStorageRoot } from "@/lib/storage";

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".jepg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp"
};

type UploadRouteProps = {
  params: Promise<{ path: string[] }>;
};

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: UploadRouteProps) {
  const { path: segments } = await params;
  const [folder, ...fileParts] = segments || [];

  if (!["products", "payments"].includes(folder) || fileParts.length !== 1) {
    return new NextResponse("Not found", { status: 404 });
  }

  const fileName = fileParts[0];
  const extension = path.extname(fileName).toLowerCase();
  const contentType = CONTENT_TYPES[extension];
  if (!contentType) return new NextResponse("Not found", { status: 404 });

  const uploadRoot = uploadStorageRoot();
  const filePath = path.join(uploadRoot, folder, fileName);
  const relative = path.relative(uploadRoot, filePath);

  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const file = await fs.readFile(filePath);
    return new NextResponse(file, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=0, must-revalidate"
      }
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
