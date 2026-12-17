import { Link } from "react-router";
import { Folder, Package } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Attribute, Item } from "shared";
import { displayValue } from "../utils/attributeValues";
import { resolveImageUrl } from "../utils/images";
import { itemPath } from "../utils/routes";
import { focusRing } from "./buttonStyles";
import { FavoriteButton } from "./FavoriteButton";
import { MissingRequiredWarning } from "./MissingRequiredWarning";

interface ItemCardProps {
  item: Item;
  categoryName: string;
  featuredAttributes: Attribute[];
  selecting: boolean;
  selected: boolean;
  onSelect: () => void;
  onToggleFavorite: () => void;
}

export function ItemCard({
  item,
  categoryName,
  featuredAttributes,
  selecting,
  selected,
  onSelect,
  onToggleFavorite,
}: ItemCardProps) {
  const { t, i18n } = useTranslation();
  const cover = item.images[0];
  const details = featuredAttributes.flatMap((attribute) => {
    const text = displayValue(item, attribute, i18n.language);
    return text === undefined ? [] : [{ id: attribute.id, name: attribute.name, text }];
  });

  return (
    <div
      className={`group relative flex h-full flex-col overflow-hidden rounded-lg border bg-white transition-colors hover:border-slate-400 ${
        selected ? "border-accent ring-2 ring-accent" : "border-rule"
      }`}
    >
      <Link
        to={itemPath(item.id)}
        onClick={(event) => {
          if (selecting) {
            event.preventDefault();
            onSelect();
          }
        }}
        className={`flex flex-1 flex-col ${focusRing}`}
      >
        <div className="aspect-square border-b border-rule bg-slate-50">
          {cover ? (
            <img
              src={resolveImageUrl(cover)}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-slate-300">
              <Package size={40} strokeWidth={1.5} aria-hidden="true" />
            </div>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3">
          <span className="line-clamp-2 font-medium break-words text-ink group-hover:text-accent">
            {item.name}
          </span>
          <span className="flex items-center gap-1.5 text-sm text-muted">
            <Folder size={14} aria-hidden="true" className="shrink-0 text-accent" />
            <span className="truncate">{categoryName}</span>
          </span>
          {details.length > 0 && (
            <dl className="mt-1 flex flex-col gap-0.5 text-sm">
              {details.map((detail) => (
                <div key={detail.id} className="flex gap-1.5">
                  <dt className="shrink-0 text-muted">{detail.name}:</dt>
                  <dd className="truncate text-ink">{detail.text}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-auto pt-1">
            <MissingRequiredWarning names={item.missingRequired} short />
          </div>
        </div>
      </Link>

      {selecting ? (
        <label className="absolute top-2 left-2 flex size-8 cursor-pointer items-center justify-center rounded-md bg-white/90 shadow-xs has-focus-visible:outline-2 has-focus-visible:outline-accent">
          <input
            type="checkbox"
            checked={selected}
            onChange={onSelect}
            aria-label={t("bulk.selectItem", { name: item.name })}
            className="size-4 accent-accent"
          />
        </label>
      ) : (
        <FavoriteButton
          name={item.name}
          favorite={item.favorite}
          onToggle={onToggleFavorite}
          className="absolute top-2 right-2 bg-white/90 shadow-xs"
        />
      )}
    </div>
  );
}
