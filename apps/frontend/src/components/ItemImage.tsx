import { Package } from "lucide-react";
import { resolveImageUrl } from "../utils/images";

interface ItemImageProps {
  image: string | undefined;
  /** A small square for table rows; otherwise it fills its container. */
  thumbnail?: boolean;
  dimmed?: boolean;
}

export function ItemImage({ image, thumbnail = false, dimmed = false }: ItemImageProps) {
  const size = thumbnail ? "size-10 shrink-0 rounded border border-rule" : "size-full";
  if (!image) {
    return (
      <span className={`flex items-center justify-center bg-slate-50 text-slate-300 ${size}`}>
        <Package size={thumbnail ? 18 : 40} strokeWidth={thumbnail ? 2 : 1.5} aria-hidden="true" />
      </span>
    );
  }
  return (
    <img
      src={resolveImageUrl(image)}
      alt=""
      loading="lazy"
      decoding="async"
      className={`object-cover ${size} ${dimmed ? "opacity-50 grayscale" : ""}`}
    />
  );
}
