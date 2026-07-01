"use client";

import Image from "next/image";
import { useState } from "react";
import { isUploadedImage, productImageFallback } from "@/lib/format";

type ProductGalleryProps = {
  images: string[];
  productName: string;
};

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const normalizedImages = images.length ? images : ["/brand/paper-front.png"];
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = productImageFallback(normalizedImages[activeIndex]);

  return (
    <div className="space-y-4">
      <div className="relative aspect-[4/5] overflow-hidden bg-paper">
        <Image
          src={activeImage}
          alt={`${productName} image ${activeIndex + 1}`}
          fill
          sizes="(max-width: 1024px) 100vw, 560px"
          className="object-cover"
          priority
          unoptimized={isUploadedImage(activeImage)}
        />
        <div className="absolute inset-3 border border-card/55" />
      </div>

      {normalizedImages.length > 1 ? (
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
          {normalizedImages.map((image, index) => {
            const imageSrc = productImageFallback(image);
            const isActive = index === activeIndex;

            return (
              <button
                key={`${imageSrc}-${index}`}
                type="button"
                className={`relative aspect-square overflow-hidden border bg-paper transition ${
                  isActive ? "border-gold shadow-card" : "border-gold/25 hover:border-gold/70"
                }`}
                onClick={() => setActiveIndex(index)}
                aria-label={`View ${productName} image ${index + 1}`}
                aria-current={isActive ? "true" : undefined}
              >
                <Image
                  src={imageSrc}
                  alt=""
                  fill
                  sizes="120px"
                  className="object-cover"
                  unoptimized={isUploadedImage(imageSrc)}
                />
                <span className={`absolute inset-2 border ${isActive ? "border-card/80" : "border-card/45"}`} />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
