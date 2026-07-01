import Image from "next/image";
import { isUploadedImage, productImageFallback } from "@/lib/format";

type ProductImageProps = {
  src?: string | null;
  alt: string;
  className?: string;
  priority?: boolean;
};

export function ProductImage({ src, alt, className = "", priority = false }: ProductImageProps) {
  const imageSrc = productImageFallback(src);

  return (
    <div className={`relative overflow-hidden bg-paper ${className}`}>
      <Image
        src={imageSrc}
        alt={alt}
        fill
        sizes="(max-width: 768px) 100vw, 420px"
        className="object-cover"
        priority={priority}
        unoptimized={isUploadedImage(imageSrc)}
      />
      <div className="absolute inset-3 border border-card/55" />
    </div>
  );
}
