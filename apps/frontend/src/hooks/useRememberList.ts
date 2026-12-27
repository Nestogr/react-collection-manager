import { useEffect } from "react";
import type { Item } from "shared";
import { rememberCollectionView } from "../utils/collectionSession";

export function useRememberList(search: string, items: Item[], path?: string) {
  // A string, so the effect only runs when the order actually changes.
  const order = items.map((item) => item.id).join(",");

  useEffect(() => {
    rememberCollectionView(
      search ? `?${search}` : "",
      order === "" ? [] : order.split(",").map(Number),
      path
    );
  }, [search, order, path]);
}
