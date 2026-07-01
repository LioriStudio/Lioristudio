import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { qrStorageRoot } from "@/lib/storage";

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp"
};

type QrRouteProps = {
  params: Promise<{ path: string[] }>;
};

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: QrRouteProps) {
  const { path: segments } = await params;
  const [folder, fileName] = segments || [];

  if (!["contact", "payment"].includes(folder) || !fileName || segments.length !== 2) {
    return new NextResponse("Not found", { status: 404 });
  }

  const extension = path.extname(fileName).toLowerCase();
  const contentType = CONTENT_TYPES[extension];
  if (!contentType) return new NextResponse("Not found", { status: 404 });

  const qrRoot = qrStorageRoot();
  const filePath = path.join(qrRoot, folder, fileName);
  const relative = path.relative(qrRoot, filePath);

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
