import { Link } from "react-router";
import { Check } from "lucide-react";
import type { Item } from "shared";
import { itemPath } from "../utils/routes";
import { BacklogToggle, type BacklogToggleProps } from "./BacklogToggle";
import { ItemImage } from "./ItemImage";

interface BacklogCardProps {
  item: Item;
  toggle: BacklogToggleProps;
}

export function BacklogCard({ item, toggle }: BacklogCardProps) {
  const { done } = toggle;

  return (
    <div
      className={`flex h-full flex-col overflow-hidden rounded-lg border bg-white transition-colors ${
        done ? "border-accent ring-1 ring-accent" : "border-dashed border-rule"
      }`}
    >
      <Link
        to={itemPath(item.id)}
        className="group flex flex-1 flex-col rounded-t-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
      >
        <div className="relative aspect-square border-b border-rule bg-slate-50">
          <ItemImage image={item.images[0]} dimmed={!done} />
          {done && (
            <span className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-accent text-white shadow-xs">
              <Check size={18} strokeWidth={3} aria-hidden="true" />
            </span>
          )}
        </div>
        <span className="line-clamp-2 p-3 font-medium break-words text-ink group-hover:text-accent">
          {item.name}
        </span>
      </Link>
      <BacklogToggle {...toggle} className="border-t" />
    </div>
  );
}
