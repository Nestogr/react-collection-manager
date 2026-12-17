import { Link } from "react-router";
import { Package } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Attribute, Item } from "shared";
import { displayValue } from "../utils/attributeValues";
import { resolveImageUrl } from "../utils/images";
import { itemPath } from "../utils/routes";
import { linkClass } from "./formStyles";
import { FavoriteButton } from "./FavoriteButton";
import { MissingRequiredWarning } from "./MissingRequiredWarning";

interface ItemsTableProps {
  items: Item[];
  categoryNames: Map<number, string>;
  columns: Attribute[];
  selecting: boolean;
  selectedIds: Set<number>;
  onSelect: (id: number) => void;
  onToggleFavorite: (item: Item) => void;
}

export function ItemsTable({
  items,
  categoryNames,
  columns,
  selecting,
  selectedIds,
  onSelect,
  onToggleFavorite,
}: ItemsTableProps) {
  const { t, i18n } = useTranslation();
  return (
    <div className="overflow-x-auto rounded-lg border border-rule">
      <table className="w-full min-w-xl border-collapse text-left text-sm">
        <thead className="bg-slate-50 text-muted">
          <tr>
            {selecting && (
              <th scope="col" className="w-10 px-3 py-2">
                <span className="sr-only">{t("bulk.select")}</span>
              </th>
            )}
            <th scope="col" className="px-3 py-2 font-medium">
              {t("common.name")}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t("items.category")}
            </th>
            {columns.map((attribute) => (
              <th key={attribute.id} scope="col" className="px-3 py-2 font-medium">
                {attribute.name}
              </th>
            ))}
            <th scope="col" className="w-12 px-3 py-2">
              <span className="sr-only">{t("favorites.column")}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule bg-white">
          {items.map((item) => {
            const cover = item.images[0];
            return (
              <tr key={item.id} className={selectedIds.has(item.id) ? "bg-slate-50" : undefined}>
                {selecting && (
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(item.id)}
                      onChange={() => onSelect(item.id)}
                      aria-label={t("bulk.selectItem", { name: item.name })}
                      className="size-4 accent-accent"
                    />
                  </td>
                )}
                <td className="px-3 py-2">
                  <div className="flex items-center gap-3">
                    {cover ? (
                      <img
                        src={resolveImageUrl(cover)}
                        alt=""
                        loading="lazy"
                        className="size-10 shrink-0 rounded border border-rule object-cover"
                      />
                    ) : (
                      <span className="flex size-10 shrink-0 items-center justify-center rounded border border-rule bg-slate-50 text-slate-300">
                        <Package size={18} aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <Link to={itemPath(item.id)} className={`${linkClass} break-words`}>
                        {item.name}
                      </Link>
                      <MissingRequiredWarning names={item.missingRequired} short />
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2 text-muted">{categoryNames.get(item.categoryId)}</td>
                {columns.map((attribute) => (
                  <td key={attribute.id} className="px-3 py-2 text-ink">
                    {displayValue(item, attribute, i18n.language)}
                  </td>
                ))}
                <td className="px-3 py-2">
                  <FavoriteButton
                    name={item.name}
                    favorite={item.favorite}
                    onToggle={() => onToggleFavorite(item)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
