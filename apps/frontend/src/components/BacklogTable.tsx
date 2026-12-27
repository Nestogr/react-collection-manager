import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import type { Attribute, Item } from "shared";
import { displayValue } from "../utils/attributeValues";
import { itemPath } from "../utils/routes";
import { BacklogToggle, type BacklogToggleProps } from "./BacklogToggle";
import { linkClass } from "./formStyles";
import { ItemImage } from "./ItemImage";

interface BacklogTableProps {
  items: Item[];
  attributeName: string;
  columns: Attribute[];
  toggleProps: (item: Item) => BacklogToggleProps;
}

export function BacklogTable({ items, attributeName, columns, toggleProps }: BacklogTableProps) {
  const { t, i18n } = useTranslation();
  return (
    <div className="overflow-x-auto rounded-lg border border-rule">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-slate-50 text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">
              {t("common.name")}
            </th>
            {columns.map((attribute) => (
              <th key={attribute.id} scope="col" className="px-3 py-2 font-medium">
                {attribute.name}
              </th>
            ))}
            <th scope="col" className="w-px px-3 py-2 font-medium">
              {attributeName}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule bg-white">
          {items.map((item) => {
            const toggle = toggleProps(item);
            return (
              <tr key={item.id}>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-3">
                    <ItemImage image={item.images[0]} thumbnail dimmed={!toggle.done} />
                    <Link to={itemPath(item.id)} className={`${linkClass} min-w-0 break-words`}>
                      {item.name}
                    </Link>
                  </div>
                </td>
                {columns.map((attribute) => (
                  <td key={attribute.id} className="px-3 py-2 text-ink">
                    {displayValue(item, attribute, i18n.language)}
                  </td>
                ))}
                <td className="px-3 py-2">
                  <BacklogToggle
                    {...toggle}
                    className="w-full rounded-md border whitespace-nowrap"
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
