import Image from "next/image";
import type { CmsImage } from "@/lib/cms/schemas";

export function CmsPicture({
  image,
  sizes,
  className = "",
  priority = false,
}: {
  image: CmsImage;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  const largest = image.sizes.at(-1);
  const src = largest?.url ?? image.url;
  const width = largest?.width ?? image.width;
  const height = largest ? Math.round((largest.width * image.height) / image.width) : image.height;

  return (
    <Image
      src={src}
      alt={image.alt}
      width={width}
      height={height}
      sizes={sizes}
      preload={priority}
      className={`object-cover ${className}`}
      style={{ objectPosition: `${image.focalX}% ${image.focalY}%` }}
    />
  );
}
