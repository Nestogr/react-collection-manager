import { useState } from "react";
import { useTranslation } from "react-i18next";
import { resolveImageUrl } from "../utils/images";

export function ItemGallery({ images, name }: { images: string[]; name: string }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(0);
  const current = images[Math.min(selected, images.length - 1)];
  if (!current) return null;

  return (
    <div className="flex w-full shrink-0 flex-col gap-2 sm:w-56">
      <img
        src={resolveImageUrl(current)}
        alt=""
        className="aspect-square w-full rounded-lg border border-rule bg-slate-50 object-cover"
      />
      {images.length > 1 && (
        <ul className="flex flex-wrap gap-1.5">
          {images.map((image, index) => (
            <li key={image}>
              <button
                type="button"
                aria-label={t("gallery.show", { number: index + 1, name })}
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
                className={`block rounded-md border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  index === selected ? "border-accent ring-1 ring-accent" : "border-rule"
                }`}
              >
                <img
                  src={resolveImageUrl(image)}
                  alt=""
                  loading="lazy"
                  className="size-11 rounded-md object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
